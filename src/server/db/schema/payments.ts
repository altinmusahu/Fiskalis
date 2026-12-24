import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgSequence, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { baseColumns, money, tstz } from "./_columns";
import { dossiers } from "./dossiers";
import { paymentMethod, paymentStatus, refundStatus } from "./enums";
import { users } from "./users";

/** The price lines as they were when the payment was created. */
export type PaymentItemSnapshot = {
  kind: "base" | "addon" | "discount" | "adjustment";
  label: string;
  quantity: number;
  unitPriceChf: string;
};

/** Numbers the receipts. Gaps are possible (a rolled back payment). */
export const paymentReceiptSeq = pgSequence("payment_receipt_seq");

/**
 * One payment attempt for a dossier. `id` is sent to Payrexx as referenceId.
 * A dossier with payments can't be deleted (restrict).
 */
export const payments = pgTable(
  "payments",
  {
    ...baseColumns,
    dossierId: uuid()
      .notNull()
      .references(() => dossiers.id, { onDelete: "restrict" }),
    amountChf: money().notNull(),
    /** Null until the client has chosen one on the payment page. */
    method: paymentMethod(),
    /** "payrexx", or "manual" for a payment recorded by staff. */
    provider: text(),
    /** Payrexx: the transaction uuid. Manual: a free reference. */
    providerReference: text(),
    providerGatewayId: text(),
    /** Payrexx: "test" or "live". */
    providerMode: text(),
    checkoutUrl: text(),
    expiresAt: tstz(),
    itemsSnapshot: jsonb().$type<PaymentItemSnapshot[]>(),
    receiptNumber: text(),
    failureCode: text(),
    status: paymentStatus().notNull().default("pending"),
    paidAt: tstz(),
  },
  (t) => [
    index("payments_dossier_id_idx").on(t.dossierId),
    // Payrexx only: references typed by staff may repeat.
    uniqueIndex("payments_provider_reference_uq")
      .on(t.providerReference)
      .where(sql`${t.provider} = 'payrexx'`),
    uniqueIndex("payments_provider_gateway_uq")
      .on(t.providerGatewayId)
      .where(sql`${t.provider} = 'payrexx'`),
    uniqueIndex("payments_receipt_number_uq").on(t.receiptNumber),
    uniqueIndex("payments_one_pending_per_dossier_uq")
      .on(t.dossierId)
      .where(sql`${t.status} = 'pending'`),
  ],
);

/** Money given back to the client, in full or in part. */
export const refunds = pgTable(
  "refunds",
  {
    ...baseColumns,
    paymentId: uuid()
      .notNull()
      .references(() => payments.id, { onDelete: "restrict" }),
    amountChf: money().notNull(),
    status: refundStatus().notNull().default("pending"),
    reason: text().notNull(),
    initiatedBy: uuid().references(() => users.id, { onDelete: "set null" }),
    providerReference: text(),
    failureCode: text(),
    completedAt: tstz(),
  },
  (t) => [
    index("refunds_payment_id_idx").on(t.paymentId),
    index("refunds_initiated_by_idx").on(t.initiatedBy),
    uniqueIndex("refunds_one_pending_per_payment_uq")
      .on(t.paymentId)
      .where(sql`${t.status} = 'pending'`),
    check("refunds_amount_ck", sql`${t.amountChf} > 0`),
  ],
);

/** Webhook inbox. Holds selected fields only, never the raw body. */
export const paymentEvents = pgTable(
  "payment_events",
  {
    ...baseColumns,
    paymentId: uuid().references(() => payments.id, { onDelete: "set null" }),
    bodySha256: text().notNull(),
    providerTransactionUuid: text(),
    providerStatus: text(),
    amountCents: integer(),
    mode: text(),
    /** Null = not handled yet; the same event is then processed again. */
    processedAt: tstz(),
    error: text(),
  },
  (t) => [
    uniqueIndex("payment_events_body_sha256_uq").on(t.bodySha256),
    index("payment_events_payment_id_idx").on(t.paymentId),
  ],
);

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
export type Refund = typeof refunds.$inferSelect;
export type NewRefund = typeof refunds.$inferInsert;
export type PaymentEvent = typeof paymentEvents.$inferSelect;
