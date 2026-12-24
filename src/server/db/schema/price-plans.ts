import { boolean, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { baseColumns, money } from "./_columns";
import { priceItemKind } from "./enums";

/**
 * Optional price lines staff can pick when they build a dossier's price
 * (fixed prices, add-ons, discounts). The standard tariff lives in
 * src/lib/pricing.ts. Discounts are stored as negative amounts.
 */
export const pricePlans = pgTable(
  "price_plans",
  {
    ...baseColumns,
    code: text().notNull(),
    nameFr: text().notNull(),
    nameEn: text().notNull(),
    /** Null = the English name is used. */
    nameDe: text(),
    nameIt: text(),
    kind: priceItemKind().notNull().default("base"),
    priceChf: money().notNull(),
    isActive: boolean().notNull().default(true),
  },
  (t) => [uniqueIndex("price_plans_code_uq").on(t.code)],
);

export type PricePlan = typeof pricePlans.$inferSelect;
export type NewPricePlan = typeof pricePlans.$inferInsert;
