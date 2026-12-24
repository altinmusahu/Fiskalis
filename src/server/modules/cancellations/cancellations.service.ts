import "server-only";
import { and, desc, eq, ne } from "drizzle-orm";
import { isPaidStatus } from "@/lib/payment-status";
import type { Database, Transaction } from "@/server/db/client";
import { cancellationRequests, dossiers, payments, situations } from "@/server/db/schema";
import { ConflictError, NotFoundError } from "@/server/lib/errors";
import { audit } from "@/server/modules/admin/audit";
import { selectableTaxYears } from "@/server/modules/me/labels";
import type { Actor, PaymentsService } from "@/server/modules/payments/payments.service";
import { cancellationPolicy } from "./policy";

/** Cancelling a dossier (not a payment): by the client, or decided by staff. */
export class CancellationsService {
  constructor(
    private readonly db: Database,
    private readonly payments: Pick<PaymentsService, "cancelAttempt">,
  ) {}

  // ── Client ─────────────────────────────────────────────────────────────────

  /** What this client can do now, and their latest request. */
  async overview(clientId: string, dossierId: string) {
    const dossier = await this.own(clientId, dossierId);
    const [[request], paid, active] = await Promise.all([
      this.db.select().from(cancellationRequests).where(eq(cancellationRequests.dossierId, dossierId)).orderBy(desc(cancellationRequests.createdAt)).limit(1),
      this.hasPaid(this.db, dossierId),
      this.db
        .select({ id: dossiers.id })
        .from(dossiers)
        .where(and(eq(dossiers.clientId, clientId), eq(dossiers.taxYear, dossier.taxYear), ne(dossiers.status, "cancelled"))),
    ]);
    return {
      dossierId,
      taxYear: dossier.taxYear,
      dossierStatus: dossier.status,
      ...cancellationPolicy(dossier.status, paid),
      request: request
        ? { id: request.id, status: request.status, createdAt: request.createdAt.toISOString(), decidedAt: request.decidedAt?.toISOString() ?? null, decisionNote: request.decisionNote }
        : null,
      canStartNewDossier: dossier.status === "cancelled" && active.length === 0 && selectableTaxYears().includes(dossier.taxYear),
    };
  }

  /** Cancels an unpaid draft at once; otherwise sends a request to staff. */
  async request(client: Actor, dossierId: string, reason: string | null) {
    const dossier = await this.own(client.id, dossierId);
    if (dossier.status === "draft" && !(await this.hasPaid(this.db, dossierId))) await this.closeOpenPayments(dossierId, client);

    await this.db.transaction(async (tx) => {
      const [d] = await tx.select().from(dossiers).where(eq(dossiers.id, dossierId)).for("update");
      const { action } = cancellationPolicy(d.status, await this.hasPaid(tx, dossierId));
      if (action === "none") throw new ConflictError("This dossier is already cancelled");
      if (action === "contact_advisor") throw new ConflictError("This dossier is completed. Contact your advisor.");
      if (await this.openRequest(tx, dossierId)) throw new ConflictError("You already sent a cancellation request");
      if (action === "request") {
        await tx.insert(cancellationRequests).values({ dossierId, requestedBy: client.id, reason });
        await audit({ actorId: client.id, dossierId, action: "cancellation.requested", ip: client.ip }, tx);
        return;
      }
      await this.assertNoOpenPayment(tx, dossierId);
      await tx.insert(cancellationRequests).values({ dossierId, requestedBy: client.id, reason, status: "approved", decidedAt: new Date() });
      await tx.update(dossiers).set({ status: "cancelled" }).where(eq(dossiers.id, dossierId));
      await audit({ actorId: client.id, dossierId, action: "dossier.cancelled", detail: `${d.status} → cancelled (by the client)`, ip: client.ip }, tx);
    });
    return this.overview(client.id, dossierId);
  }

  async withdraw(client: Actor, dossierId: string) {
    await this.own(client.id, dossierId);
    await this.db.transaction(async (tx) => {
      await tx.select({ id: dossiers.id }).from(dossiers).where(eq(dossiers.id, dossierId)).for("update");
      const open = await this.openRequest(tx, dossierId);
      if (!open) throw new ConflictError("This request was already decided");
      await tx.update(cancellationRequests).set({ status: "withdrawn" }).where(eq(cancellationRequests.id, open.id));
      await audit({ actorId: client.id, dossierId, action: "cancellation.withdrawn", ip: client.ip }, tx);
    });
    return this.overview(client.id, dossierId);
  }

  /** New draft for the same year with the answers of the cancelled one; no price, documents or messages. */
  async startAgain(client: Actor, dossierId: string): Promise<{ id: string; taxYear: number }> {
    const { canStartNewDossier } = await this.overview(client.id, dossierId);
    if (!canStartNewDossier) throw new ConflictError("A new dossier can't be started for this year");
    return this.db.transaction(async (tx) => {
      const [old] = await tx.select().from(dossiers).where(eq(dossiers.id, dossierId));
      // Two clicks: the unique index on client and year refuses the second one.
      const [created] = await tx
        .insert(dossiers)
        .values({
          clientId: old.clientId, advisorId: old.advisorId, taxYear: old.taxYear, cantonId: old.cantonId, clientType: old.clientType, civilStatus: old.civilStatus,
          livesAlone: old.livesAlone, street: old.street, zip: old.zip, town: old.town, movedDuringYear: old.movedDuringYear,
        })
        .returning();
      const answers = await tx.select().from(situations).where(eq(situations.dossierId, dossierId));
      if (answers.length) await tx.insert(situations).values(answers.map(({ personId, category, code }) => ({ dossierId: created.id, personId, category, code })));
      await audit({ actorId: client.id, dossierId: created.id, action: "dossier.create", detail: "After a cancellation", ip: client.ip }, tx);
      return { id: created.id, taxYear: created.taxYear };
    });
  }

  // ── Staff (the caller checked access to the dossier) ───────────────────────

  /** Cancels the dossier: answers the client's request, or records staff's own decision. */
  async approve(staff: Actor, dossierId: string, note: string) {
    const [now] = await this.db.select({ status: dossiers.status }).from(dossiers).where(eq(dossiers.id, dossierId));
    if (now && now.status !== "completed" && now.status !== "cancelled") await this.closeOpenPayments(dossierId, staff);
    await this.db.transaction(async (tx) => {
      const [d] = await tx.select().from(dossiers).where(eq(dossiers.id, dossierId)).for("update");
      if (d.status === "cancelled") throw new ConflictError("This dossier is already cancelled");
      if (d.status === "completed") throw new ConflictError("A completed dossier can't be cancelled");
      await this.assertNoOpenPayment(tx, dossierId);
      const decision = { status: "approved" as const, decidedBy: staff.id, decidedAt: new Date(), decisionNote: note };
      const open = await this.openRequest(tx, dossierId);
      if (open) await tx.update(cancellationRequests).set(decision).where(eq(cancellationRequests.id, open.id));
      else await tx.insert(cancellationRequests).values({ dossierId, ...decision });
      await tx.update(dossiers).set({ status: "cancelled" }).where(eq(dossiers.id, dossierId));
      await audit({ actorId: staff.id, dossierId, action: "cancellation.approved", detail: `${d.status} → cancelled${open ? "" : " (without a client request)"}`, ip: staff.ip }, tx);
    });
  }

  async decline(staff: Actor, dossierId: string, note: string) {
    await this.db.transaction(async (tx) => {
      await tx.select({ id: dossiers.id }).from(dossiers).where(eq(dossiers.id, dossierId)).for("update");
      const open = await this.openRequest(tx, dossierId);
      if (!open) throw new ConflictError("There is no open request. The client may have withdrawn it.");
      await tx.update(cancellationRequests).set({ status: "declined", decidedBy: staff.id, decidedAt: new Date(), decisionNote: note }).where(eq(cancellationRequests.id, open.id));
      await audit({ actorId: staff.id, dossierId, action: "cancellation.declined", ip: staff.ip }, tx);
    });
  }

  // ── Helpers ────────────────────────────────────────────────────────────────

  private async own(clientId: string, dossierId: string) {
    const [d] = await this.db.select().from(dossiers).where(and(eq(dossiers.id, dossierId), eq(dossiers.clientId, clientId)));
    if (!d) throw new NotFoundError("Dossier");
    return d;
  }

  private async openRequest(tx: Transaction, dossierId: string) {
    const [r] = await tx.select().from(cancellationRequests).where(and(eq(cancellationRequests.dossierId, dossierId), eq(cancellationRequests.status, "requested")));
    return r;
  }

  private async hasPaid(db: Database | Transaction, dossierId: string) {
    const rows = await db.select({ status: payments.status }).from(payments).where(eq(payments.dossierId, dossierId));
    return rows.some((p) => isPaidStatus(p.status) || p.status === "charged_back");
  }

  /** Before the dossier lock: closing a payment link calls Payrexx. */
  private async closeOpenPayments(dossierId: string, actor: Actor) {
    const open = await this.db.select({ id: payments.id }).from(payments).where(and(eq(payments.dossierId, dossierId), eq(payments.status, "pending")));
    for (const p of open) {
      const { status } = await this.payments.cancelAttempt(p.id, actor);
      if (isPaidStatus(status)) throw new ConflictError("A payment has just arrived for this dossier. Reload the page and check it first.");
    }
  }

  private async assertNoOpenPayment(tx: Transaction, dossierId: string) {
    const open = await tx.select({ id: payments.id }).from(payments).where(and(eq(payments.dossierId, dossierId), eq(payments.status, "pending")));
    if (open.length) throw new ConflictError("A payment was just started. Please try again.");
  }
}

export type CancellationOverview = Awaited<ReturnType<CancellationsService["overview"]>>;
