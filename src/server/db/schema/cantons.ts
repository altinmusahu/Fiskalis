import { char, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { baseColumns } from "./_columns";

/** The 26 Swiss cantons (seeded by migration). */
export const cantons = pgTable(
  "cantons",
  {
    ...baseColumns,
    /** Official two-letter code, e.g. "VD". */
    code: char({ length: 2 }).notNull(),
    nameFr: text().notNull(),
    nameEn: text().notNull(),
  },
  (t) => [uniqueIndex("cantons_code_uq").on(t.code)],
);

export type Canton = typeof cantons.$inferSelect;
export type NewCanton = typeof cantons.$inferInsert;
