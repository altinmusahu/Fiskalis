import "server-only";
import { and, asc, desc, eq, inArray, isNotNull, ne, sql } from "drizzle-orm";
import { localizedPath, type Locale } from "@/i18n/config";
import { fromCents, isPriceStep, sumLines, toCents } from "@/lib/money";
import { isPaidStatus } from "@/lib/payment-status";
import type { Database, Transaction } from "@/server/db/client";
import { dossierPriceItems, dossiers, paymentEvents, payments, refunds, users, type DossierPriceItem, type Payment, type Refund } from "@/server/db/schema";
import { ConflictError, NotFoundError, ServiceUnavailableError, ValidationError } from "@/server/lib/errors";
import { audit } from "@/server/modules/admin/audit";
import { billingState, isExpired } from "./billing-state";
import { isKnownStatus, nextStatus, wasPaid } from "./payment-status";
import { PAYMENT_RULES } from "./payments.config";
import { PayrexxError, type PayrexxApi, type PayrexxTransaction } from "./payrexx.client";
import type { WebhookEvent } from "./payrexx.webhook";
import type { ReceiptData } from "./receipt";

const PROVIDER = "payrexx";
/** Longer than creating a gateway can take: after this, a payment without a link is dead. */
const PREPARING_MS = 60_000;
/** Don't hand out a link that is about to expire. */
const MIN_VALIDITY_MS = 2 * 60_000;

const CONFIRMING = "Your payment is being confirmed. Please wait a moment.";

export type Actor = { id: string; ip: string | null };
export type Checkout = { paymentId: string; checkoutUrl: string; expiresAt: string };
type Options = { mode: "test" | "live"; siteUrl: string; sleep?: (ms: number) => Promise<unknown> };

/**
 * Online payments. Lock order is always dossier, then payment, and no
 * database lock is held during a call to Payrexx.
 */
export class PaymentsService {
  constructor(
    private readonly db: Database,
    /** Null = online payment isn't configured. */
    private readonly api: PayrexxApi | null,
    private readonly opts: Options,
  ) {}

  private provider(): PayrexxApi {
    if (!this.api) throw new ServiceUnavailableError("Online payment isn't available yet");
    return this.api;
  }

  // ── Client ─────────────────────────────────────────────────────────────────

  /** Creates a payment, or returns the open one. The amount always comes from the database. */
  async start(client: Actor, dossierId: string, locale: Locale): Promise<Checkout> {
    const api = this.provider();
    await this.closeStaleAttempt(client, dossierId);

    const prepared = await this.db.transaction((tx) => this.prepare(tx, client, dossierId));
    if (!prepared.isNew) return this.checkoutOf(prepared.payment);
    const { payment, taxYear } = prepared;

    const back = (result: string) => `${this.opts.siteUrl}${localizedPath(locale, "/sign")}?payment=${payment.id}&result=${result}`;
    let gateway: { id: string; link: string };
    try {
      gateway = await api.createGateway({
        amountCents: toCents(payment.amountChf),
        referenceId: payment.id,
        purpose: `Fiskalis ${taxYear}`,
        methods: PAYMENT_RULES.methods,
        language: locale,
        validityMinutes: PAYMENT_RULES.validityMinutes,
        successUrl: back("success"),
        failedUrl: back("failed"),
        cancelUrl: back("cancel"),
      });
    } catch (err) {
      await this.db
        .update(payments)
        .set({ status: "failed", failureCode: err instanceof PayrexxError ? err.reason : "unexpected" })
        .where(and(eq(payments.id, payment.id), eq(payments.status, "pending")));
      throw err;
    }

    const [saved] = await this.db
      .update(payments)
      .set({ providerGatewayId: gateway.id, checkoutUrl: gateway.link })
      .where(and(eq(payments.id, payment.id), eq(payments.status, "pending")))
      .returning();
    if (!saved) {
      // Closed while Payrexx was answering: this link must not stay usable.
      await this.closeGateways([gateway.id]);
      throw new ConflictError("This payment was cancelled");
    }
    return this.checkoutOf(saved);
  }

  /** Checks that the dossier can be paid and reserves the payment row, under the dossier lock. */
  private async prepare(tx: Transaction, client: Actor, dossierId: string) {
    const [dossier] = await tx
      .select()
      .from(dossiers)
      .where(and(eq(dossiers.id, dossierId), eq(dossiers.clientId, client.id)))
      .for("update");
    if (!dossier) throw new NotFoundError("Dossier");
    if (!PAYMENT_RULES.payableStatuses.includes(dossier.status)) throw new ConflictError("This dossier can't be paid");

    const attempts = await tx.select().from(payments).where(eq(payments.dossierId, dossierId));
    const open = attempts.find((p) => p.status === "pending");
    if (open) return { isNew: false as const, payment: open };
    if (attempts.some((p) => isPaidStatus(p.status) || p.status === "charged_back")) throw new ConflictError("This dossier is already paid");

    if (dossier.agreedPriceChf === null) throw new ConflictError("Your advisor hasn't confirmed the price yet");
    const items = await tx.select().from(dossierPriceItems).where(eq(dossierPriceItems.dossierId, dossierId)).orderBy(asc(dossierPriceItems.position));
    const cents = agreedCents(dossier.agreedPriceChf, items);
    if (cents === null) throw new ConflictError("Your advisor needs to correct the price first");
    if (cents === 0) throw new ConflictError("No payment needed");

    // After a full refund, staff must save the price again before anything is due.
    if (attempts.some((p) => p.status === "refunded")) {
      const returned = await tx.select().from(refunds).where(inArray(refunds.paymentId, attempts.map((p) => p.id)));
      if (!savedAfterRefund(items, returned)) throw new ConflictError("This payment was refunded. Contact your advisor.");
    }

    const [payment] = await tx
      .insert(payments)
      .values({
        dossierId,
        amountChf: fromCents(cents),
        provider: PROVIDER,
        providerMode: this.opts.mode,
        expiresAt: new Date(Date.now() + PAYMENT_RULES.validityMinutes * 60_000),
        itemsSnapshot: items.map(({ kind, label, quantity, unitPriceChf }) => ({ kind, label, quantity, unitPriceChf })),
      })
      .returning();
    await audit({ actorId: client.id, dossierId, action: "payment.created", detail: `${payment.amountChf} CHF`, ip: client.ip }, tx);
    return { isNew: true as const, payment, taxYear: dossier.taxYear };
  }

  /** The link of an open payment; waits briefly if a parallel request is still creating it. */
  private async checkoutOf(payment: Payment): Promise<Checkout> {
    const sleep = this.opts.sleep ?? ((ms: number) => new Promise((r) => setTimeout(r, ms)));
    let current: Payment | undefined = payment;
    for (let i = 0; i < 12 && current?.status === "pending" && !current.checkoutUrl; i++) {
      await sleep(500);
      [current] = await this.db.select().from(payments).where(eq(payments.id, payment.id));
    }
    if (current?.status !== "pending" || !current.checkoutUrl || !current.expiresAt) {
      throw new ConflictError("Your payment is being prepared. Please try again.");
    }
    return { paymentId: current.id, checkoutUrl: current.checkoutUrl, expiresAt: current.expiresAt.toISOString() };
  }

  /** Payrexx doesn't report expired links, so an old open payment is closed here before a new one. */
  private async closeStaleAttempt(client: Actor, dossierId: string) {
    const [row] = await this.db
      .select({ payment: payments })
      .from(payments)
      .innerJoin(dossiers, eq(dossiers.id, payments.dossierId))
      .where(and(eq(payments.dossierId, dossierId), eq(dossiers.clientId, client.id), eq(payments.status, "pending")));
    const open = row?.payment;
    if (!open) return;
    if (!open.providerGatewayId) {
      if (Date.now() - open.createdAt.getTime() > PREPARING_MS) await this.close(open.id, "failed", "never_created");
      return;
    }
    if (open.expiresAt && open.expiresAt.getTime() - Date.now() > MIN_VALIDITY_MS) return;
    if (await this.releaseGateway(open)) await this.close(open.id, "expired");
  }

  /**
   * Cancels an open payment; never touches the dossier. Returns the final
   * status, which is "paid" if the client paid in the meantime.
   */
  async cancelAttempt(paymentId: string, actor: Actor): Promise<{ status: Payment["status"] }> {
    const [payment] = await this.db.select().from(payments).where(eq(payments.id, paymentId));
    if (!payment) throw new NotFoundError("Payment");
    if (payment.status !== "pending") return { status: payment.status };
    if (payment.providerGatewayId) {
      if (await this.releaseGateway(payment)) await this.close(paymentId, "cancelled", undefined, actor);
    } else if (Date.now() - payment.createdAt.getTime() > PREPARING_MS) {
      await this.close(paymentId, "cancelled", undefined, actor);
    } else {
      throw new ConflictError("This payment is being prepared. Please try again in a minute.");
    }
    const [after] = await this.db.select({ status: payments.status }).from(payments).where(eq(payments.id, paymentId));
    return after;
  }

  async cancelOwn(client: Actor, paymentId: string) {
    await this.own(client.id, paymentId);
    await this.cancelAttempt(paymentId, client);
    return this.view(client.id, paymentId);
  }

  /** Makes the link unusable. False if the payment turned out to be settled already. */
  private async releaseGateway(payment: Payment): Promise<boolean> {
    const api = this.provider();
    const gatewayId = payment.providerGatewayId!;
    // An earlier webhook may have told us the transaction: use its current state.
    const [event] = await this.db
      .select({ uuid: paymentEvents.providerTransactionUuid })
      .from(paymentEvents)
      .where(and(eq(paymentEvents.paymentId, payment.id), isNotNull(paymentEvents.providerTransactionUuid)))
      .orderBy(desc(paymentEvents.createdAt))
      .limit(1);
    if (event?.uuid) {
      const { closeGateways } = await this.apply(await this.originalTransaction(event.uuid));
      await this.closeGateways(closeGateways);
      const [now] = await this.db.select({ status: payments.status }).from(payments).where(eq(payments.id, payment.id));
      if (now.status !== "pending") return false;
    }
    if ((await api.gatewayStatus(gatewayId)) === "confirmed") {
      // Paid, but its webhook hasn't arrived. Never close it, and never guess.
      await this.attention(payment.dossierId, `Payment ${payment.id} is confirmed at Payrexx but its webhook hasn't arrived`);
      throw new ConflictError(CONFIRMING);
    }
    await api.deleteGateway(gatewayId);
    return true;
  }

  private async close(paymentId: string, status: "failed" | "expired" | "cancelled", failureCode?: string, actor?: Actor) {
    await this.db.transaction(async (tx) => {
      const [row] = await tx
        .update(payments)
        .set({ status, ...(failureCode ? { failureCode } : {}) })
        .where(and(eq(payments.id, paymentId), eq(payments.status, "pending")))
        .returning();
      if (row) await audit({ actorId: actor?.id ?? null, dossierId: row.dossierId, action: `payment.${status}`, detail: `${row.amountChf} CHF`, ip: actor?.ip }, tx);
    });
  }

  /** Best effort, after the answer was sent: old links must not take a second payment. */
  async closeGateways(ids: string[]) {
    for (const id of ids) {
      try {
        await this.api?.deleteGateway(id);
      } catch (err) {
        console.error("[payments] could not delete gateway", id, err instanceof PayrexxError ? err.reason : "unexpected");
      }
    }
  }

  private async own(clientId: string, paymentId: string) {
    const [row] = await this.db
      .select({ payment: payments, taxYear: dossiers.taxYear })
      .from(payments)
      .innerJoin(dossiers, eq(dossiers.id, payments.dossierId))
      .where(and(eq(payments.id, paymentId), eq(dossiers.clientId, clientId)));
    if (!row) throw new NotFoundError("Payment");
    return row;
  }

  /** What the client may see of a payment. */
  async view(clientId: string, paymentId: string) {
    const { payment, taxYear } = await this.own(clientId, paymentId);
    return toView(payment, taxYear, await this.refundsOf([payment.id]));
  }

  private refundsOf(paymentIds: string[]) {
    if (!paymentIds.length) return Promise.resolve([]);
    return this.db.select().from(refunds).where(inArray(refunds.paymentId, paymentIds)).orderBy(asc(refunds.createdAt));
  }

  /** The client's payments for every year, newest first. Abandoned attempts aren't listed. */
  async list(clientId: string) {
    const rows = await this.db
      .select({ payment: payments, taxYear: dossiers.taxYear })
      .from(payments)
      .innerJoin(dossiers, eq(dossiers.id, payments.dossierId))
      .where(eq(dossiers.clientId, clientId))
      .orderBy(desc(payments.createdAt));
    const shown = rows.filter((r) => r.payment.status !== "cancelled" && r.payment.status !== "expired" && !isExpired(r.payment));
    const returned = await this.refundsOf(shown.map((r) => r.payment.id));
    return shown.map((r) => toView(r.payment, r.taxYear, returned));
  }

  /** Everything the payment card needs for one dossier. */
  async billing(clientId: string, dossierId: string) {
    const [dossier] = await this.db.select().from(dossiers).where(and(eq(dossiers.id, dossierId), eq(dossiers.clientId, clientId)));
    if (!dossier) throw new NotFoundError("Dossier");
    const [items, attempts] = await Promise.all([
      this.db.select().from(dossierPriceItems).where(eq(dossierPriceItems.dossierId, dossierId)).orderBy(asc(dossierPriceItems.position)),
      this.db.select().from(payments).where(eq(payments.dossierId, dossierId)).orderBy(desc(payments.createdAt)),
    ]);
    const returned = await this.refundsOf(attempts.map((p) => p.id));
    const { state, payment } = billingState({
      dossierCancelled: dossier.status === "cancelled",
      configured: this.api !== null,
      priceCents: agreedCents(dossier.agreedPriceChf, items),
      priceSavedAfterRefund: savedAfterRefund(items, returned),
      attempts,
    });
    const lines = items.map(({ kind, label, quantity, unitPriceChf }) => ({ kind, label, quantity, unitPriceChf }));
    return { dossierId, state, lines, totalChf: dossier.agreedPriceChf, payment: payment ? toView(payment, dossier.taxYear, returned) : null };
  }

  /** Data for the PDF receipt; only for money that was received. */
  async receipt(clientId: string, paymentId: string): Promise<ReceiptData> {
    const { payment: p, taxYear } = await this.own(clientId, paymentId);
    if (!wasPaid(p.status) || !p.receiptNumber || !p.paidAt) throw new NotFoundError("Receipt");
    const [user] = await this.db.select({ name: users.name, email: users.email }).from(users).where(eq(users.id, clientId));
    return {
      number: p.receiptNumber,
      paidAt: p.paidAt,
      clientName: user.name ?? user.email ?? "",
      taxYear,
      lines: p.itemsSnapshot ?? [],
      amountChf: p.amountChf,
      method: p.method,
      refunds: (await this.refundsOf([p.id])).filter((r) => r.status === "succeeded"),
    };
  }

  // ── Webhook ────────────────────────────────────────────────────────────────

  /**
   * Handles a webhook whose signature was checked. Throws if it must be sent
   * again. Returns the gateways to close after answering.
   */
  async handleEvent(event: WebhookEvent): Promise<{ closeGateways: string[] }> {
    await this.db
      .insert(paymentEvents)
      .values({ bodySha256: event.bodySha256, providerTransactionUuid: event.uuid, providerStatus: event.status, amountCents: event.amountCents, mode: event.mode })
      .onConflictDoNothing({ target: paymentEvents.bodySha256 });
    const [stored] = await this.db.select().from(paymentEvents).where(eq(paymentEvents.bodySha256, event.bodySha256));
    if (stored.processedAt) return { closeGateways: [] };

    try {
      const result = await this.apply(await this.originalTransaction(event.uuid));
      await this.db
        .update(paymentEvents)
        .set({ paymentId: result.paymentId, processedAt: new Date(), error: result.error })
        .where(eq(paymentEvents.id, stored.id));
      return { closeGateways: result.closeGateways };
    } catch (err) {
      // Not processed: the next delivery of the same event tries again.
      await this.db
        .update(paymentEvents)
        .set({ error: err instanceof PayrexxError ? `payrexx_${err.reason}` : "unexpected" })
        .where(eq(paymentEvents.id, stored.id));
      throw err;
    }
  }

  /** The payment transaction as Payrexx has it now; for a refund event, the payment it belongs to. */
  private async originalTransaction(uuid: string): Promise<PayrexxTransaction> {
    const t = await this.provider().transaction(uuid);
    return t.originalUuid && t.originalUuid !== t.uuid ? this.provider().transaction(t.originalUuid) : t;
  }

  /** Brings our payment in line with a transaction, if everything about it matches. */
  private async apply(t: PayrexxTransaction): Promise<{ paymentId: string | null; error: string | null; closeGateways: string[] }> {
    const none = { closeGateways: [] };
    const isUuid = t.referenceId !== null && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(t.referenceId);
    const [found] = isUuid ? await this.db.select().from(payments).where(and(eq(payments.id, t.referenceId!), eq(payments.provider, PROVIDER))) : [];
    if (!found) {
      await this.attention(null, `Payrexx transaction ${t.uuid} doesn't belong to any payment`);
      return { paymentId: null, error: "unknown_reference", ...none };
    }

    return this.db.transaction(async (tx) => {
      const [dossier] = await tx.select({ id: dossiers.id, status: dossiers.status }).from(dossiers).where(eq(dossiers.id, found.dossierId)).for("update");
      const [payment] = await tx.select().from(payments).where(eq(payments.id, found.id)).for("update");

      const error = mismatch(payment, t);
      if (error) {
        await this.attention(dossier.id, `Payment ${payment.id} not updated: ${error} (Payrexx transaction ${t.uuid})`, tx);
        return { paymentId: payment.id, error, ...none };
      }
      if (!isKnownStatus(t.status)) {
        await this.attention(dossier.id, `Payment ${payment.id}: unknown Payrexx status "${t.status.slice(0, 40)}"`, tx);
        return { paymentId: payment.id, error: "unknown_status", ...none };
      }
      const status = nextStatus(payment.status, t.status);
      if (!status) return { paymentId: payment.id, error: null, ...none };

      const firstPaid = wasPaid(status) && !payment.paidAt;
      await tx
        .update(payments)
        .set({
          status,
          ...(firstPaid
            ? {
                paidAt: validDate(t.time) ?? new Date(),
                method: t.brand === "twint" ? ("twint" as const) : ("card" as const),
                providerReference: t.uuid,
                receiptNumber: await nextReceiptNumber(tx),
                failureCode: null,
              }
            : {}),
        })
        .where(eq(payments.id, payment.id));
      await audit({ actorId: null, dossierId: dossier.id, action: `payment.${firstPaid ? "paid" : status}`, detail: `${payment.amountChf} CHF · Payrexx` }, tx);

      const closeGateways: string[] = [];
      if (firstPaid) {
        const others = await tx.select().from(payments).where(and(eq(payments.dossierId, dossier.id), ne(payments.id, payment.id)));
        if (others.some((p) => isPaidStatus(p.status))) {
          await this.attention(dossier.id, "This dossier was paid twice. Refund one of the payments.", tx);
        }
        if (dossier.status === "cancelled") await this.attention(dossier.id, "A payment arrived for a cancelled dossier. Refund it if nothing is due.", tx);
        // Another open link could take the money a second time.
        for (const p of others.filter((o) => o.status === "pending")) {
          await tx.update(payments).set({ status: "cancelled", failureCode: "paid_by_other_attempt" }).where(eq(payments.id, p.id));
          if (p.providerGatewayId) closeGateways.push(p.providerGatewayId);
        }
      } else if (!wasPaid(status) && payment.providerGatewayId) {
        closeGateways.push(payment.providerGatewayId);
      }
      if (status === "disputed" || status === "charged_back") {
        await this.attention(dossier.id, `Payment ${payment.id} is ${status === "disputed" ? "disputed" : "charged back"}`, tx);
      }
      return { paymentId: payment.id, error: null, closeGateways };
    });
  }

  /** Something staff must look at: shown in the audit log and the server log. */
  private async attention(dossierId: string | null, detail: string, tx?: Transaction) {
    console.error(`[payments] needs attention: ${detail}`);
    await audit({ actorId: null, dossierId, action: "payment.needs_attention", detail }, tx ?? this.db);
  }
}

/** The agreed price in centimes, if its lines add up to it; otherwise null (staff must save it again). */
function agreedCents(agreedPriceChf: string | null, items: DossierPriceItem[]): number | null {
  if (agreedPriceChf === null || !items.length) return null;
  const cents = sumLines(items);
  return cents === toCents(agreedPriceChf) && cents >= 0 && isPriceStep(cents) ? cents : null;
}

function savedAfterRefund(items: DossierPriceItem[], returned: Refund[]): boolean {
  if (!returned.length) return false;
  const last = Math.max(...returned.map((r) => r.createdAt.getTime()));
  return items.some((i) => i.createdAt.getTime() > last);
}

function toView(p: Payment, taxYear: number, returned: Refund[]) {
  const expired = isExpired(p);
  return {
    id: p.id,
    dossierId: p.dossierId,
    taxYear,
    amountChf: p.amountChf,
    status: expired ? ("expired" as const) : p.status,
    method: p.method,
    createdAt: p.createdAt,
    paidAt: p.paidAt,
    checkoutUrl: p.status === "pending" && !expired ? p.checkoutUrl : null,
    expiresAt: p.expiresAt,
    receiptNumber: p.receiptNumber,
    lines: p.itemsSnapshot ?? [],
    refunds: returned
      .filter((r) => r.paymentId === p.id)
      .map(({ amountChf, status, createdAt, completedAt }) => ({ amountChf, status, createdAt, completedAt })),
  };
}
export type PaymentView = ReturnType<typeof toView>;
export type Billing = Awaited<ReturnType<PaymentsService["billing"]>>;

/** Why a transaction can't be this payment, or null if everything matches. */
export function mismatch(payment: Pick<Payment, "amountChf" | "providerMode" | "providerReference">, t: PayrexxTransaction): string | null {
  if (t.amountCents !== toCents(payment.amountChf)) return "wrong_amount";
  if (t.currency !== "CHF") return "wrong_currency";
  if (t.mode?.toLowerCase() !== payment.providerMode) return "wrong_mode";
  if (payment.providerReference && payment.providerReference !== t.uuid) return "other_transaction";
  return null;
}

const validDate = (value: string | null) => {
  const d = value ? new Date(value) : null;
  return d && !Number.isNaN(d.getTime()) ? d : null;
};

export async function nextReceiptNumber(tx: Transaction) {
  const { rows } = await tx.execute<{ n: string }>(sql`select nextval('payment_receipt_seq') as n`);
  const year = new Intl.DateTimeFormat("en", { timeZone: "Europe/Zurich", year: "numeric" }).format(new Date());
  return `F-${year}-${String(rows[0].n).padStart(6, "0")}`;
}

/** Turns an unreadable but signed body into a clear answer. */
export const unreadableEvent = () => new ValidationError("Set the Payrexx webhook content type to JSON");
