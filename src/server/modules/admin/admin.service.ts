import "server-only";
import { revokeAllSessions } from "@/server/auth/session";
import { withTransaction, type DbExecutor } from "@/server/db/client";
import { dossiers, SITUATION_CODES, type ChecklistCondition } from "@/server/db/schema";
import { fromCents, isPriceStep, sumLines, toCents } from "@/lib/money";
import { locksPrice } from "@/lib/payment-status";
import { COMPANY } from "@/lib/company";
import { dossierPrice } from "@/lib/pricing";
import { findPgError } from "@/server/lib/db-errors";
import { AppError, ConflictError, ForbiddenError, NotFoundError, ValidationError } from "@/server/lib/errors";
import type { FilesService } from "@/server/modules/files/files.service";
import { requiredItems } from "@/server/modules/me/checklist";
import { documentLabel, selectableTaxYears } from "@/server/modules/me/labels";
import type { MeService } from "@/server/modules/me/me.service";
import { enqueueNotification } from "@/server/modules/notifications/notifications.repository";
import { cancellationsService } from "@/server/modules/cancellations";
import { nextReceiptNumber, paymentsService, type RefundResult } from "@/server/modules/payments";
import { PAYMENT_RULES } from "@/server/modules/payments/payments.config";
import type { Storage } from "@/server/storage/storage";
import { AdminRepository, PAYMENT_HANDLED, type DossierFilters, type PaymentFilter, type Scope } from "./admin.repository";
import type { CancellationDecision, PriceItemInput, PricePlanInput } from "./admin.validation";
import { audit } from "./audit";
import { toCsv } from "./csv";

/** The signed-in staff member and what they may see. */
export type Viewer = { id: string; role: "advisor" | "admin"; ownOnly: boolean; ip: string };

type DossierStatus = (typeof dossiers.$inferSelect)["status"];
type Rule = { cantonCode: string | null; condition: ChecklistCondition };

const PAGE_SIZE = 50;

/** Discounts are stored as negative amounts, however staff typed them. */
const signedPrice = (kind: string, amount: string) => fromCents(kind === "discount" ? -Math.abs(toCents(amount)) : toCents(amount));

const scopeOf = (v: Viewer): Scope => ({ viewerId: v.id, ownOnly: v.ownOnly });
const fullName = (p: { firstName: string; lastName: string }) => `${p.firstName} ${p.lastName}`;

/** Download links handed to staff are short-lived. */
const STAFF_LINK_SECONDS = 60;
const BLOCKED_SCANS = ["infected", "failed"];
const SIGNABLE = new Set(["application/pdf"]);

/**
 * Business rules of the admin panel. Every method takes the Viewer: data is
 * scoped to the advisor's own dossiers when `ownOnly`, admin-only actions
 * check the role, and every view, download and change is written to the
 * append-only access log.
 */
export class AdminService {
  constructor(
    private readonly repo: AdminRepository,
    private readonly me: () => MeService,
    private readonly files: () => FilesService,
    private readonly storage: () => Storage,
  ) {}

  private requireAdmin(v: Viewer) {
    if (v.role !== "admin") throw new ForbiddenError();
  }

  private log(v: Viewer, action: string, dossierId?: string | null, detail?: string | null, db?: DbExecutor) {
    return audit({ actorId: v.id, action, dossierId, detail, ip: v.ip }, db);
  }

  private async requireDossier(v: Viewer, id: string) {
    const d = await this.repo.findDossier(id, scopeOf(v));
    if (!d) throw new NotFoundError("Dossier");
    return d;
  }

  // ── Dashboard ──────────────────────────────────────────────────────────────

  async dashboard(v: Viewer) {
    const s = scopeOf(v);
    const [counts, review, unread, signatures, workload] = await Promise.all([
      this.repo.statusCounts(s),
      this.repo.reviewQueue(s, 8),
      this.repo.unreadFromClients(s, 5),
      this.repo.waitingSignatures(s, 6),
      v.ownOnly ? Promise.resolve(null) : this.repo.workload(),
    ]);
    return {
      counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Partial<Record<DossierStatus, number>>,
      review: review.map((r) => ({ ...r, cantonCode: r.cantonCode.trim(), label: documentLabel(r, "en", r.personFirstName) })),
      unread,
      signatures,
      workload,
    };
  }

  async sidebarBadges(v: Viewer) {
    const [submitted, cancellations, payments] = await Promise.all([
      this.repo.submittedCount(scopeOf(v)),
      this.repo.openCancellationCount(scopeOf(v)),
      v.role === "admin" ? this.repo.attentionCount() : 0,
    ]);
    return { submitted, cancellations, payments };
  }

  /** Gives every unassigned open dossier to the advisor with the fewest open dossiers. */
  async assignUnassigned(v: Viewer) {
    this.requireAdmin(v);
    const open = await this.repo.unassignedOpenDossiers();
    let assigned = 0;
    for (const d of open) {
      const advisorId = await this.repo.leastBusyAdvisor();
      if (!advisorId) throw new ConflictError("Add an advisor first");
      await this.repo.updateDossier(d.id, { advisorId });
      await this.log(v, "dossier.advisor_changed", d.id, "Unassigned → automatic assignment");
      assigned++;
    }
    return { assigned };
  }

  // ── Dossier list ───────────────────────────────────────────────────────────

  async dossiers(v: Viewer, f: DossierFilters, page: number) {
    const s = scopeOf(v);
    const [rows, counts, years, staff, cantons] = await Promise.all([
      this.repo.listDossiers(f, s, PAGE_SIZE + 1, (page - 1) * PAGE_SIZE),
      this.repo.listStatusCounts(f, s),
      this.repo.dossierYears(),
      this.repo.staffOptions(),
      this.repo.cantons(),
    ]);
    return {
      rows: rows.slice(0, PAGE_SIZE).map((r) => ({ ...r, cantonCode: r.cantonCode.trim() })),
      hasMore: rows.length > PAGE_SIZE,
      counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Partial<Record<DossierStatus, number>>,
      years,
      staff,
      cantons: cantons.map((c) => c.code.trim()),
    };
  }

  async dossiersCsv(v: Viewer, f: DossierFilters) {
    const rows = await this.repo.listDossiers(f, scopeOf(v), 10_000, 0);
    await this.log(v, "dossiers.exported", null, `${rows.length} dossiers`);
    return toCsv(
      ["Client", "E-mail", "Phone", "Language", "Tax year", "Canton", "Type", "Status", "Documents received", "Documents total", "Advisor", "Price CHF", "Paid", "Updated"],
      rows.map((r) => [
        r.clientName, r.clientEmail, r.clientPhone, r.clientLanguage, r.taxYear, r.cantonCode.trim(), r.clientType, r.status,
        r.received, r.total, r.advisorName, r.agreedPriceChf ?? r.planPriceChf, r.paid ? "yes" : "no", r.updatedAt,
      ]),
    );
  }

  async newDossierOptions(v: Viewer) {
    this.requireAdmin(v);
    const [clients, staff, cantons] = await Promise.all([this.repo.clientOptions(undefined), this.repo.staffOptions(), this.repo.cantons()]);
    return { clients, staff, cantons: cantons.map((c) => ({ code: c.code.trim(), name: c.nameEn })), years: selectableTaxYears() };
  }

  async createDossier(v: Viewer, input: { clientEmail: string; taxYear: number; cantonCode: string; clientType: "new" | "returning"; advisorId?: string | null }) {
    this.requireAdmin(v);
    if (!selectableTaxYears().includes(input.taxYear)) throw new ValidationError("This tax year can't be opened", { fieldErrors: { taxYear: ["Not selectable"] } });
    const client = await this.repo.findUserByEmail(input.clientEmail);
    if (!client || client.role !== "client") throw new ValidationError("No client with this e-mail", { fieldErrors: { clientEmail: ["Unknown client"] } });
    const canton = (await this.repo.cantons()).find((c) => c.code.trim() === input.cantonCode);
    if (!canton) throw new ValidationError("Unknown canton", { fieldErrors: { cantonCode: ["Unknown canton"] } });
    if (input.advisorId) await this.requireStaffMember(input.advisorId);
    const advisorId = input.advisorId ?? (await this.repo.leastBusyAdvisor()) ?? null;
    const d = await this.repo.createDossier({
      clientId: client.id,
      taxYear: input.taxYear,
      cantonId: canton.id,
      clientType: input.clientType,
      advisorId,
    });
    await this.me().syncChecklist(client.id, input.taxYear);
    await this.log(v, "dossier.created", d.id, `${input.taxYear} · ${input.cantonCode}`);
    return { id: d.id };
  }

  private async requireStaffMember(id: string) {
    const u = await this.repo.findUser(id);
    if (!u || (u.role !== "advisor" && u.role !== "admin")) throw new ValidationError("Not a staff member", { fieldErrors: { advisorId: ["Not a staff member"] } });
    return u;
  }

  // ── One dossier ────────────────────────────────────────────────────────────

  async dossier(v: Viewer, id: string, tab: string) {
    const d = await this.requireDossier(v, id);
    const [persons, situations, items, pages, messages, signatures, payments, priceItems, plans, staff, types, cancellations] = await Promise.all([
      this.repo.listPersons(d.dossier.clientId),
      this.repo.listSituations(id),
      this.repo.checklist(id),
      this.repo.documentPages(id),
      this.repo.messages(id),
      this.repo.signatures(id),
      this.repo.dossierPayments(id),
      this.repo.priceItems(id),
      this.repo.pricePlans(),
      this.repo.staffOptions(),
      this.repo.documentTypes(),
      this.repo.dossierCancellations(id),
    ]);
    const refunds = await this.repo.refundsOf(payments.map((p) => p.id));
    if (tab === "messages") await this.repo.markClientMessagesRead(id, d.dossier.clientId);
    await this.log(v, "dossier.viewed", id, tab === "checklist" ? null : `Tab: ${tab}`);

    const names = new Map(persons.map((p) => [p.id, p]));
    type Doc = { id: string; createdAt: Date; scanStatus: string; pages: { fileId: string; name: string; mimeType: string; size: number }[] };
    const docs = new Map<string, Doc[]>();
    const byDoc = new Map<string, Doc>();
    for (const p of pages) {
      let doc = byDoc.get(p.documentId);
      if (!doc) {
        doc = { id: p.documentId, createdAt: p.createdAt, scanStatus: p.scanStatus, pages: [] };
        byDoc.set(p.documentId, doc);
        docs.set(p.checklistItemId, [...(docs.get(p.checklistItemId) ?? []), doc]);
      }
      doc.pages.push({ fileId: p.fileId, name: p.fileName, mimeType: p.mimeType, size: p.size });
    }
    const order: Record<string, number> = { self: 0, spouse: 1, registered_partner: 1, child: 2, other_dependent: 3 };
    const checklist = items
      .map((i) => {
        const person = i.personId ? names.get(i.personId) : undefined;
        return {
          ...i,
          label: documentLabel(i, "en", person?.firstName),
          person: person ? { id: person.id, firstName: person.firstName, relationship: person.relationship } : null,
          documents: docs.get(i.id) ?? [],
        };
      })
      .sort((a, b) => (a.person ? order[a.person.relationship] : 9) - (b.person ? order[b.person.relationship] : 9));
    const shown = checklist.filter((c) => c.status !== "not_needed");

    return {
      ...d,
      persons,
      situations,
      checklist,
      progress: { received: shown.filter((c) => c.status === "sent" || c.status === "validated").length, total: shown.length },
      messages,
      signatures,
      payments,
      refunds,
      cancellations,
      openCancellation: cancellations.find((c) => c.status === "requested") ?? null,
      priceItems,
      plans: plans.map((p) => p.plan),
      /** What the client sees before paying (same rules as the client app). */
      price: dossierPrice({
        agreedPriceChf: d.dossier.agreedPriceChf,
        planPriceChf: plans.find((p) => p.plan.id === d.dossier.pricePlanId)?.plan.priceChf ?? null,
        civilStatus: d.dossier.civilStatus,
        persons,
        situations,
      }),
      staff,
      documentTypes: types.map((t) => ({ id: t.id, label: t.labelEn, code: t.code })),
      activity: tab === "activity" ? await this.repo.auditLog({ dossierId: id }, 200) : [],
    };
  }

  async updateDossier(v: Viewer, id: string, patch: { status?: DossierStatus; advisorId?: string | null }) {
    return withTransaction(async tx => {
      const repo = new AdminRepository(tx);
      const d = await repo.findDossier(id, scopeOf(v), true);
      if (!d) throw new NotFoundError("Dossier");
      const data: Partial<typeof dossiers.$inferInsert> = {};
      const changes: [string, string][] = [];

      if (patch.status && patch.status !== d.dossier.status) {
        // The client may already have a new dossier for the same year.
        if (d.dossier.status === "cancelled") throw new ConflictError("A cancelled dossier can't be reopened. The client can start a new one.");
        if (patch.status === "cancelled") throw new ConflictError("Cancel the dossier from its Payments tab");
        if (patch.status === "completed" && (await repo.openCancellation(id))) {
          throw new ConflictError("The client asked to cancel this dossier. Approve or decline the request first.");
        }
        data.status = patch.status;
        if (patch.status === "submitted" && !d.dossier.submittedAt) data.submittedAt = new Date();
        changes.push(["dossier.status_changed", `${d.dossier.status} → ${patch.status}`]);
      }
      if (patch.advisorId !== undefined && patch.advisorId !== d.dossier.advisorId) {
        this.requireAdmin(v); // advisors can't hand dossiers around
        const to = patch.advisorId ? await this.requireStaffMember(patch.advisorId) : null;
        data.advisorId = patch.advisorId;
        changes.push(["dossier.advisor_changed", `${d.advisorName ?? "Unassigned"} → ${to ? (to.name ?? to.email) : "Unassigned"}`]);
      }
      if (changes.length === 0) return { changed: 0 };
      await repo.updateDossier(id, data);
      if (data.status === "completed") {
        await enqueueNotification(tx, { kind: "dossier_completed", recipientId: d.dossier.clientId, dossierId: id });
      }
      for (const [action, detail] of changes) await this.log(v, action, id, detail, tx);
      return { changed: changes.length };
    });
  }

  /** Replaces the price lines and the agreed total. No lines = the price is no longer agreed. */
  async savePrice(v: Viewer, id: string, input: PriceItemInput[]) {
    return withTransaction(async (tx) => {
      const repo = new AdminRepository(tx);
      // The dossier lock also keeps a payment from being created meanwhile.
      const d = await repo.findDossier(id, scopeOf(v), true);
      if (!d) throw new NotFoundError("Dossier");
      if (d.dossier.status === "cancelled") throw new ConflictError("This dossier is cancelled");
      const payments = await repo.dossierPayments(id);
      if (payments.some((p) => p.status === "pending")) throw new ConflictError("A payment is open. Cancel it before you change the price.");
      if (payments.some((p) => locksPrice(p.status))) throw new ConflictError("This dossier is already paid. The price can't change any more.");

      const items = input.map((i, position) => ({
        dossierId: id,
        pricePlanId: i.pricePlanId ?? null,
        kind: i.kind,
        label: i.label,
        quantity: i.quantity,
        unitPriceChf: signedPrice(i.kind, i.unitPriceChf),
        position,
      }));
      const total = items.length ? sumLines(items) : null;
      if (total !== null && total < 0) throw new ValidationError("The total can't be negative");
      const agreedPriceChf = total === null ? null : fromCents(total);

      await repo.replacePriceItems(id, items);
      await repo.updateDossier(id, { agreedPriceChf, pricePlanId: items.find((i) => i.kind === "base")?.pricePlanId ?? null });
      await this.log(v, "dossier.price_changed", id, `${d.dossier.agreedPriceChf ?? "—"} → ${agreedPriceChf ?? "—"} CHF · ${items.length} line${items.length === 1 ? "" : "s"}`, tx);
      return { agreedPriceChf };
    });
  }

  /** Validate / ask to redo / not needed this year / back to open. */
  async reviewItem(v: Viewer, itemId: string, input: { action: "validate" | "redo" | "not_needed" | "reopen"; note?: string }) {
    const row = await this.repo.findChecklistItem(itemId, scopeOf(v));
    if (!row) throw new NotFoundError("Checklist item");
    if (["completed", "cancelled"].includes(row.dossierStatus)) throw new ConflictError("This dossier is closed");
    const label = documentLabel({ labelEn: row.labelEn, labelFr: row.labelEn, labelDe: null, labelIt: null }, "en", row.personFirstName);
    const docs = await this.repo.documentPages(row.dossierId).then((p) => p.filter((x) => x.checklistItemId === itemId));

    switch (input.action) {
      case "validate":
        if (docs.length === 0) throw new ConflictError("Nothing was uploaded for this item yet");
        if (docs.some((d) => BLOCKED_SCANS.includes(d.scanStatus))) throw new ConflictError("A file of this document failed the virus scan");
        await this.repo.updateChecklistItem(itemId, { status: "validated", advisorNote: null });
        await this.log(v, "checklist_item.validated", row.dossierId, label);
        break;
      case "redo":
        await this.repo.updateChecklistItem(itemId, { status: "redo", advisorNote: input.note ?? null });
        await this.log(v, "checklist_item.redo", row.dossierId, `${label} · note sent`);
        break;
      case "not_needed":
        await this.repo.updateChecklistItem(itemId, { status: "not_needed", advisorNote: null });
        await this.log(v, "checklist_item.not_needed", row.dossierId, label);
        break;
      case "reopen":
        await this.repo.updateChecklistItem(itemId, { status: docs.length ? "sent" : "missing", advisorNote: null });
        await this.log(v, "checklist_item.reopened", row.dossierId, label);
        break;
    }
    return { ok: true };
  }

  async requestDocument(v: Viewer, dossierId: string, input: { documentTypeId: string; personId: string | null; note?: string }) {
    const d = await this.requireDossier(v, dossierId);
    if (["completed", "cancelled"].includes(d.dossier.status)) throw new ConflictError("This dossier is closed");
    const type = await this.repo.findDocumentType(input.documentTypeId);
    if (!type) throw new ValidationError("Unknown document type");
    if (input.personId) {
      const persons = await this.repo.listPersons(d.dossier.clientId);
      if (!persons.some((p) => p.id === input.personId)) throw new ValidationError("This person isn't part of the household");
    }
    const item = await this.repo.insertManualItem({ dossierId, documentTypeId: type.id, personId: input.personId, advisorNote: input.note || null });
    if (!item) throw new ConflictError("This document is already on the checklist");
    await this.log(v, "checklist_item.requested", dossierId, type.labelEn);
    return { id: item.id };
  }

  /** Short-lived link to a file of a dossier in scope; refuses files that failed the virus scan. */
  async fileUrl(v: Viewer, fileId: string, download: boolean) {
    const f = await this.repo.findFile(fileId, scopeOf(v));
    if (!f) throw new NotFoundError("File");
    if (BLOCKED_SCANS.includes(f.scanStatus)) throw new ConflictError("This file failed the virus scan and is quarantined");
    await this.log(v, download ? "document.downloaded" : "document.viewed", f.dossierId, f.labelEn);
    return this.storage().getDownloadUrl(f.file.key, { expiresIn: STAFF_LINK_SECONDS, ...(download ? { fileName: f.file.originalName } : {}) });
  }

  async sendMessage(v: Viewer, dossierId: string, body: string) {
    return withTransaction(async tx => {
      const repo = new AdminRepository(tx);
      const d = await repo.findDossier(dossierId, scopeOf(v), true);
      if (!d) throw new NotFoundError("Dossier");
      const m = await repo.createMessage(dossierId, v.id, body);
      await enqueueNotification(tx, {
        kind: "advisor_message", recipientId: d.dossier.clientId, dossierId, messageId: m.id,
      });
      await this.log(v, "message.sent", dossierId, null, tx);
      return { id: m.id };
    });
  }

  /** Uploads the return (or mandate) and creates a signature request for the client and spouse. */
  async sendForSignature(v: Viewer, dossierId: string, file: File, purpose: "tax_return" | "mandate" | "other") {
    const d = await this.requireDossier(v, dossierId);
    if (d.dossier.status === "cancelled") throw new ConflictError("This dossier is cancelled");
    if (!SIGNABLE.has(file.type)) throw new ValidationError("Upload a PDF");
    const persons = await this.repo.listPersons(d.dossier.clientId);
    const self = persons.find((p) => p.relationship === "self");
    if (!self) throw new ConflictError("The client hasn't entered their household yet");
    const spouse = d.dossier.civilStatus === "married" ? persons.find((p) => p.relationship === "spouse" || p.relationship === "registered_partner") : undefined;
    const signers = [self, ...(spouse ? [spouse] : [])];

    const stored = await this.files().upload(file);
    try {
      await this.repo.insertSignatureRequests(signers.map((p) => ({ dossierId, personId: p.id, purpose, unsignedFileId: stored.id, status: "sent" as const })));
    } catch (err) {
      await this.files().delete(stored.id).catch(() => {});
      throw err;
    }
    await this.log(v, "signature.sent", dossierId, `${purpose.replace("_", " ")} to ${signers.length} signer${signers.length > 1 ? "s" : ""}`);
    return { signers: signers.map(fullName) };
  }

  async recordPayment(v: Viewer, dossierId: string, input: { amountChf: string; method: "card" | "twint" | "invoice"; providerReference?: string }) {
    this.requireAdmin(v);
    return withTransaction(async (tx) => {
      const repo = new AdminRepository(tx);
      const d = await repo.findDossier(dossierId, scopeOf(v), true);
      if (!d) throw new NotFoundError("Dossier");
      if ((await repo.dossierPayments(dossierId)).some((x) => x.status === "pending")) {
        throw new ConflictError("An online payment is open. Cancel it before you record another payment.");
      }
      // The agreed lines, if this pays exactly that price; otherwise one line for the amount received.
      const lines = (await repo.priceItems(dossierId)).map(({ kind, label, quantity, unitPriceChf }) => ({ kind, label, quantity, unitPriceChf }));
      const itemsSnapshot = lines.length && sumLines(lines) === toCents(input.amountChf)
        ? lines
        : [{ kind: "base" as const, label: `Fiskalis ${d.dossier.taxYear}`, quantity: 1, unitPriceChf: fromCents(toCents(input.amountChf)) }];
      const p = await repo.insertPayment({ dossierId, itemsSnapshot, receiptNumber: await nextReceiptNumber(tx), amountChf: input.amountChf, method: input.method, providerReference: input.providerReference || null, provider: "manual", status: "paid", paidAt: new Date() });
      await this.log(v, "payment.paid", dossierId, `${input.amountChf} CHF · ${input.method.toUpperCase()} (recorded by staff)`, tx);
      return { id: p.id };
    });
  }

  /** Closes an open online payment, e.g. to change the price. The dossier isn't affected. */
  async cancelPayment(v: Viewer, paymentId: string) {
    if (!(await this.repo.findPayment(paymentId, scopeOf(v)))) throw new NotFoundError("Payment");
    const { status } = await paymentsService().cancelAttempt(paymentId, { id: v.id, ip: v.ip });
    if (status !== "cancelled") throw new ConflictError(`This payment is already closed (${status.replace("_", " ")})`);
    return { status };
  }

  private requireRefunds(v: Viewer) {
    if (!PAYMENT_RULES.refundRoles.includes(v.role)) throw new ForbiddenError("You can't refund payments");
  }

  async refundPayment(v: Viewer, paymentId: string, input: { amountChf: string; reason: string }) {
    this.requireRefunds(v);
    if (!(await this.repo.findPayment(paymentId, scopeOf(v)))) throw new NotFoundError("Payment");
    return paymentsService().refund(paymentId, input, { id: v.id, ip: v.ip });
  }

  /** Compares a payment and its refunds with Payrexx. */
  async checkPayment(v: Viewer, paymentId: string) {
    this.requireRefunds(v);
    if (!(await this.repo.findPayment(paymentId, scopeOf(v)))) throw new NotFoundError("Payment");
    await paymentsService().check(paymentId);
    return { ok: true };
  }

  /** Takes a payment off the "needs attention" list until something changes again. */
  async markPaymentHandled(v: Viewer, paymentId: string) {
    this.requireAdmin(v);
    const row = await this.repo.findPayment(paymentId, scopeOf(v));
    if (!row) throw new NotFoundError("Payment");
    await this.log(v, PAYMENT_HANDLED, row.dossierId, paymentId);
    return { ok: true };
  }

  // ── Cancellations ──────────────────────────────────────────────────────────

  cancellations(v: Viewer) {
    return this.repo.cancellations(scopeOf(v), 200);
  }

  /** Approving cancels the dossier. A refund that fails afterwards never brings it back. */
  async decideCancellation(v: Viewer, dossierId: string, input: CancellationDecision): Promise<{ refund: RefundResult | null }> {
    await this.requireDossier(v, dossierId);
    const actor = { id: v.id, ip: v.ip };
    if (input.decision === "decline") {
      await cancellationsService().decline(actor, dossierId, input.note);
      return { refund: null };
    }
    const { refund } = input;
    if (refund) {
      this.requireRefunds(v);
      const row = await this.repo.findPayment(refund.paymentId, scopeOf(v));
      if (row?.dossierId !== dossierId) throw new NotFoundError("Payment");
      const cents = toCents(refund.amountChf);
      const max = await paymentsService().refundableCents(refund.paymentId);
      if (cents <= 0 || cents > max) throw new ValidationError(`Enter a refund between 0.05 and ${fromCents(max)} CHF`);
      if (row.payment.provider === "payrexx" && !isPriceStep(cents)) throw new ValidationError("The refund must be a multiple of CHF 0.05");
      if ((await this.repo.refundsOf([refund.paymentId])).some((r) => r.status === "pending")) throw new ConflictError("A refund is already in progress for this payment");
    }
    await cancellationsService().approve(actor, dossierId, input.note);
    if (!refund) return { refund: null };
    try {
      return { refund: await paymentsService().refund(refund.paymentId, { amountChf: refund.amountChf, reason: `Cancellation: ${input.note}`.slice(0, 500) }, actor) };
    } catch (err) {
      const failure = err instanceof AppError ? err.message : "Unexpected error";
      await this.log(v, "payment.needs_attention", dossierId, `Dossier cancelled, but the refund of ${refund.amountChf} CHF didn't start: ${failure}`);
      return { refund: { status: "failed", failure } };
    }
  }

  // ── Clients & staff ────────────────────────────────────────────────────────

  async people(v: Viewer, role: "client" | "advisor" | "admin", q: string | undefined, selectedId: string | undefined) {
    this.requireAdmin(v);
    const [rows, counts] = await Promise.all([this.repo.listUsers(role, q, 100), this.repo.roleCounts()]);
    const selected = selectedId ? await this.person(v, selectedId) : null;
    return { rows, counts: Object.fromEntries(counts.map((c) => [c.role, c.n])) as Partial<Record<"client" | "advisor" | "admin", number>>, selected };
  }

  private async person(v: Viewer, id: string) {
    const user = await this.repo.findUser(id);
    if (!user) return null;
    const [consents, sessions, userDossiers] = await Promise.all([this.repo.userConsents(id), this.repo.activeSessions(id), this.repo.userDossiers(id)]);
    await this.log(v, "user.viewed", null, user.email ?? user.id);
    const latest = (type: string) => consents.find((c) => c.consentType === type) ?? null;
    return {
      user: { id: user.id, name: user.name, email: user.email, phone: user.phone, role: user.role, language: user.language, lastLoginAt: user.lastLoginAt, emailVerifiedAt: user.emailVerifiedAt, totpEnabledAt: user.totpEnabledAt, createdAt: user.createdAt },
      consents: { terms: latest("terms"), privacy: latest("privacy"), sms: latest("sms_reminders") },
      sessions,
      dossiers: userDossiers,
    };
  }

  async changeRole(v: Viewer, userId: string, role: "client" | "advisor" | "admin") {
    this.requireAdmin(v);
    if (userId === v.id) throw new ConflictError("You can't change your own role");
    const user = await this.repo.findUser(userId);
    if (!user) throw new NotFoundError("User");
    if (user.role === role) return { ok: true };
    await this.repo.updateUser(userId, { role });
    // Any change of power signs the person out of the admin panel.
    await revokeAllSessions(userId, "staff");
    await this.log(v, "user.role_changed", null, `${user.name ?? user.email}: ${user.role} → ${role}`);
    return { ok: true };
  }

  async revokeSession(v: Viewer, userId: string, sessionId: string) {
    this.requireAdmin(v);
    const user = await this.repo.findUser(userId);
    if (!user) throw new NotFoundError("User");
    await this.repo.revokeSession(userId, sessionId);
    await this.log(v, "user.session_revoked", null, user.email ?? user.id);
    return { ok: true };
  }

  async exportUser(v: Viewer, userId: string) {
    this.requireAdmin(v);
    const user = await this.repo.findUser(userId);
    if (!user) throw new NotFoundError("User");
    const data = await this.me().exportData(userId);
    await this.log(v, "user.exported", null, user.email ?? user.id);
    // Never export staff secrets.
    const { totpSecret, totpLastStep, ...safeUser } = user;
    void totpSecret;
    void totpLastStep;
    return { ...data, user: safeUser };
  }

  async deleteUser(v: Viewer, userId: string) {
    this.requireAdmin(v);
    if (userId === v.id) throw new ConflictError("You can't delete your own account");
    const user = await this.repo.findUser(userId);
    if (!user) throw new NotFoundError("User");
    const fileIds = await this.repo.userFileIds(userId);
    try {
      await this.repo.deleteUser(userId);
    } catch (err) {
      if (findPgError(err)?.code === "23503") {
        throw new ConflictError(`This account has payments or signature records, which must be kept, so it can't be deleted. Contact support: ${COMPANY.email}`);
      }
      throw err;
    }
    // Remove the stored documents from the bucket as well.
    const files = this.files();
    await Promise.all(fileIds.map((id) => files.delete(id).catch(() => {})));
    await this.log(v, "user.deleted", null, `${user.email ?? user.id} · ${fileIds.length} files removed`);
    return { ok: true };
  }

  async addStaff(v: Viewer, input: { email: string; name: string; role: "advisor" | "admin" }) {
    this.requireAdmin(v);
    const existing = await this.repo.findUserByEmail(input.email);
    if (existing) {
      if (existing.role !== "client") throw new ConflictError("This person is already staff");
      const dossierCount = (await this.repo.userDossiers(existing.id)).length;
      if (dossierCount > 0) throw new ConflictError("This e-mail belongs to a client with dossiers. Use another address for staff.");
      await this.repo.updateUser(existing.id, { role: input.role, name: existing.name ?? input.name });
      await revokeAllSessions(existing.id);
      await this.log(v, "staff.created", null, `${input.email} (${input.role}, existing account)`);
      return { id: existing.id };
    }
    const u = await this.repo.createUser({ email: input.email, name: input.name, role: input.role, language: "en" });
    await this.log(v, "staff.created", null, `${input.email} (${input.role})`);
    return { id: u.id };
  }

  /** Lost phone: the next sign-in sets up the authenticator app again. */
  async resetTwoFactor(v: Viewer, userId: string) {
    this.requireAdmin(v);
    const user = await this.repo.findUser(userId);
    if (!user || (user.role !== "advisor" && user.role !== "admin")) throw new NotFoundError("Staff member");
    await this.repo.updateUser(userId, { totpSecret: null, totpEnabledAt: null, totpLastStep: null });
    await revokeAllSessions(userId, "staff");
    await this.log(v, "staff.2fa_reset", null, user.email ?? user.id);
    return { ok: true };
  }

  // ── Checklist rules ────────────────────────────────────────────────────────

  async rules(v: Viewer, typeId: string | undefined) {
    this.requireAdmin(v);
    const [types, cantons, recent] = await Promise.all([this.repo.documentTypes(), this.repo.cantons(), this.repo.recentDossiers(30)]);
    const selectedId = typeId ?? types[0]?.id;
    const selected = selectedId ? await this.repo.findDocumentType(selectedId) : undefined;
    const rules = selected ? await this.repo.rulesFor(selected.id) : [];
    return {
      types,
      cantons: cantons.map((c) => ({ code: c.code.trim(), name: c.nameEn })),
      recent,
      selected: selected ? { ...selected, rules: rules.map((r) => ({ cantonCode: r.cantonCode?.trim() ?? null, condition: r.condition })) } : null,
      situationCodes: SITUATION_CODES,
    };
  }

  private async cantonIds(rules: Rule[]) {
    const cantons = await this.repo.cantons();
    return rules.map((r) => {
      if (!r.cantonCode) return { cantonId: null, condition: r.condition };
      const c = cantons.find((x) => x.code.trim() === r.cantonCode);
      if (!c) throw new ValidationError(`Unknown canton ${r.cantonCode}`);
      return { cantonId: c.id, condition: r.condition };
    });
  }

  async saveDocumentType(v: Viewer, id: string, input: { labelFr: string; labelEn: string; labelDe?: string | null; labelIt?: string | null; rules: Rule[] }) {
    this.requireAdmin(v);
    const type = await this.repo.findDocumentType(id);
    if (!type) throw new NotFoundError("Document type");
    const rules = await this.cantonIds(input.rules);
    await withTransaction(async (tx) => {
      const repo = new AdminRepository(tx);
      await repo.updateDocumentType(id, { labelFr: input.labelFr, labelEn: input.labelEn, labelDe: input.labelDe ?? null, labelIt: input.labelIt ?? null });
      await repo.replaceRules(id, rules);
    });
    await this.log(v, "rule.saved", null, `${type.code} · ${rules.length} rule${rules.length === 1 ? "" : "s"}`);
    return { ok: true };
  }

  async createDocumentType(v: Viewer, input: { code: string; labelFr: string; labelEn: string; labelDe?: string | null; labelIt?: string | null; rules: Rule[] }) {
    this.requireAdmin(v);
    const rules = await this.cantonIds(input.rules);
    const id = await withTransaction(async (tx) => {
      const repo = new AdminRepository(tx);
      const t = await repo.createDocumentType({ code: input.code, labelFr: input.labelFr, labelEn: input.labelEn, labelDe: input.labelDe ?? null, labelIt: input.labelIt ?? null });
      await repo.replaceRules(t.id, rules);
      return t.id;
    });
    await this.log(v, "rule.created", null, input.code);
    return { id };
  }

  /** Would these rules put the document on this dossier's checklist, and for whom? */
  async testRules(v: Viewer, dossierId: string, rules: Rule[]) {
    this.requireAdmin(v);
    const d = await this.requireDossier(v, dossierId);
    const [persons, situations] = await Promise.all([this.repo.listPersons(d.dossier.clientId), this.repo.listSituations(dossierId)]);
    const items = requiredItems(
      rules.map((r) => ({ documentTypeId: "test", cantonCode: r.cantonCode, condition: r.condition })),
      { dossier: d.dossier, cantonCode: d.cantonCode, persons, situations },
    );
    const names = new Map(persons.map((p) => [p.id, p.firstName]));
    return {
      dossier: `${d.client.name ?? d.client.email} ${d.dossier.taxYear}`,
      appears: items.length > 0,
      for: items.map((i) => (i.personId ? (names.get(i.personId) ?? "?") : "Household")),
    };
  }

  /** Re-runs the rules on every open dossier (adds new items, drops untouched ones that no longer apply). */
  async applyRules(v: Viewer) {
    this.requireAdmin(v);
    const open = await this.repo.openDossiers();
    for (const d of open) await this.me().syncChecklist(d.clientId, d.taxYear);
    await this.log(v, "rules.applied", null, `${open.length} open dossiers`);
    return { dossiers: open.length };
  }

  // ── Pricing & payments ─────────────────────────────────────────────────────

  async pricing(v: Viewer) {
    this.requireAdmin(v);
    return { plans: await this.repo.pricePlans() };
  }

  async paymentList(v: Viewer, filter: PaymentFilter | undefined) {
    this.requireAdmin(v);
    const rows = await this.repo.allPayments(200, filter);
    return { rows, refunds: await this.repo.refundsOf(rows.map((r) => r.payment.id)) };
  }

  /** Dossiers with an agreed price and no money received. */
  async unpaidDossiers(v: Viewer) {
    this.requireAdmin(v);
    return this.repo.unpaidDossiers(200);
  }

  async savePricePlan(v: Viewer, id: string, data: PricePlanInput) {
    this.requireAdmin(v);
    const plan = await this.repo.findPricePlan(id);
    if (!plan) throw new NotFoundError("Price plan");
    const input = { ...data, priceChf: signedPrice(data.kind, data.priceChf) };
    await this.repo.updatePricePlan(id, input);
    const what = [
      plan.priceChf !== input.priceChf ? `price ${plan.priceChf} → ${input.priceChf}` : null,
      plan.isActive !== input.isActive ? (input.isActive ? "activated" : "deactivated") : null,
      (["nameEn", "nameFr", "nameDe", "nameIt"] as const).some((k) => plan[k] !== (input[k] ?? null)) ? "renamed" : null,
      plan.kind !== input.kind ? `${plan.kind} → ${input.kind}` : null,
    ].filter(Boolean);
    await this.log(v, "price_plan.saved", null, `${plan.code}${what.length ? ` · ${what.join(", ")}` : ""}`);
    return { ok: true };
  }

  async createPricePlan(v: Viewer, data: PricePlanInput & { code: string }) {
    this.requireAdmin(v);
    const input = { ...data, priceChf: signedPrice(data.kind, data.priceChf) };
    const p = await this.repo.createPricePlan(input);
    await this.log(v, "price_plan.created", null, `${input.code} · ${input.priceChf} CHF`);
    return { id: p.id };
  }

  // ── Audit & security ───────────────────────────────────────────────────────

  async auditLog(v: Viewer, f: { who?: string; action?: string; from?: string }) {
    this.requireAdmin(v);
    const [rows, actions, actors] = await Promise.all([
      this.repo.auditLog({ actorId: f.who, action: f.action, from: f.from ? new Date(`${f.from}T00:00:00`) : undefined }, 200),
      this.repo.auditActions(),
      this.repo.auditActors(),
    ]);
    return { rows, actions, actors };
  }

  async auditCsv(v: Viewer, f: { who?: string; action?: string; from?: string }) {
    this.requireAdmin(v);
    const rows = await this.repo.auditLog({ actorId: f.who, action: f.action, from: f.from ? new Date(`${f.from}T00:00:00`) : undefined }, 50_000);
    await this.log(v, "audit.exported", null, `${rows.length} entries`);
    return toCsv(
      ["When", "Who", "Role", "Action", "Detail", "Dossier", "IP"],
      rows.map((r) => [r.createdAt, r.actorName, r.actorRole, r.action, r.detail, r.dossierClient ? `${r.dossierClient} ${r.dossierYear}` : "", r.ip]),
    );
  }

  async security(v: Viewer) {
    this.requireAdmin(v);
    const [staff, events] = await Promise.all([
      this.repo.staffAccounts(),
      this.repo.auditLog({ actions: ["staff.sign_in", "staff.sign_in_failed", "staff.sign_out", "staff.2fa_enabled", "staff.2fa_reset", "user.role_changed", "staff.created"] }, 50),
    ]);
    return { staff, events };
  }

  async staffSessions(v: Viewer, userId: string) {
    this.requireAdmin(v);
    return (await this.repo.activeSessions(userId)).filter((s) => s.scope === "staff");
  }
}

/** Status values in the order of the workflow (for tabs and selects). */
export const DOSSIER_STATUSES = ["draft", "submitted", "in_progress", "completed", "cancelled"] as const satisfies readonly DossierStatus[];
