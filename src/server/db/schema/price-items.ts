import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { baseColumns, money } from "./_columns";
import { dossiers } from "./dossiers";
import { priceItemKind } from "./enums";
import { pricePlans } from "./price-plans";

/** What a dossier's price covers. The sum of the lines is `dossiers.agreed_price_chf`. */
export const dossierPriceItems = pgTable(
  "dossier_price_items",
  {
    ...baseColumns,
    dossierId: uuid()
      .notNull()
      .references(() => dossiers.id, { onDelete: "cascade" }),
    pricePlanId: uuid().references(() => pricePlans.id, { onDelete: "set null" }),
    kind: priceItemKind().notNull(),
    label: text().notNull(),
    quantity: integer().notNull().default(1),
    /** Signed: discounts are negative. */
    unitPriceChf: money().notNull(),
    position: integer().notNull().default(0),
  },
  (t) => [
    index("dossier_price_items_dossier_id_idx").on(t.dossierId),
    index("dossier_price_items_price_plan_id_idx").on(t.pricePlanId),
    check("dossier_price_items_quantity_ck", sql`${t.quantity} >= 1`),
    // Payrexx rejects TWINT refunds that aren't rounded to 5 centimes.
    check("dossier_price_items_step_ck", sql`mod(${t.unitPriceChf}, 0.05) = 0`),
    check(
      "dossier_price_items_sign_ck",
      sql`(${t.kind} in ('base', 'addon') and ${t.unitPriceChf} >= 0) or (${t.kind} = 'discount' and ${t.unitPriceChf} <= 0) or ${t.kind} = 'adjustment'`,
    ),
  ],
);

export type DossierPriceItem = typeof dossierPriceItems.$inferSelect;
export type NewDossierPriceItem = typeof dossierPriceItems.$inferInsert;
