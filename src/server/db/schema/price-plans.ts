import { boolean, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { baseColumns, money } from "./_columns";

/**
 * Optional fixed-price plans a staff member can assign to a dossier. The
 * standard tariff lives in src/lib/pricing.ts; a plan overrides it.
 */
export const pricePlans = pgTable(
  "price_plans",
  {
    ...baseColumns,
    code: text().notNull(),
    nameFr: text().notNull(),
    nameEn: text().notNull(),
    priceChf: money().notNull(),
    isActive: boolean().notNull().default(true),
  },
  (t) => [uniqueIndex("price_plans_code_uq").on(t.code)],
);

export type PricePlan = typeof pricePlans.$inferSelect;
export type NewPricePlan = typeof pricePlans.$inferInsert;
