import { index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { baseColumns, money, tstz } from "./_columns";
import { dossiers } from "./dossiers";
import { paymentMethod, paymentStatus } from "./enums";

/** A payment for a dossier. A dossier with payments can't be deleted (restrict). */
export const payments = pgTable(
  "payments",
  {
    ...baseColumns,
    dossierId: uuid()
      .notNull()
      .references(() => dossiers.id, { onDelete: "restrict" }),
    amountChf: money().notNull(),
    method: paymentMethod().notNull(),
    provider: text(),
    providerReference: text(),
    status: paymentStatus().notNull().default("pending"),
    paidAt: tstz(),
  },
  (t) => [index("payments_dossier_id_idx").on(t.dossierId)],
);

export type Payment = typeof payments.$inferSelect;
export type NewPayment = typeof payments.$inferInsert;
