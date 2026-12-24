import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  pgTable,
  text,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { baseColumns, money, tstz } from "./_columns";
import { cantons } from "./cantons";
import {
  civilStatus,
  clientType,
  dossierStatus,
  livesAlone,
  situationCategory,
} from "./enums";
import { persons } from "./persons";
import { pricePlans } from "./price-plans";
import { users } from "./users";

/** A client's file for one tax year: their registration answers + the advisor handling it. */
export const dossiers = pgTable(
  "dossiers",
  {
    ...baseColumns,
    clientId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    advisorId: uuid().references(() => users.id, { onDelete: "set null" }),
    taxYear: integer().notNull(),
    cantonId: uuid()
      .notNull()
      .references(() => cantons.id, { onDelete: "restrict" }),
    clientType: clientType().notNull(),
    /** Null until the household step is saved. */
    civilStatus: civilStatus(),
    /** Unmarried parents only: raising the children alone or as a couple. */
    livesAlone: livesAlone(),
    /** Address on 31 December. */
    street: text(),
    zip: text(),
    town: text(),
    movedDuringYear: boolean().notNull().default(false),
    status: dossierStatus().notNull().default("draft"),
    submittedAt: tstz(),
    pricePlanId: uuid().references(() => pricePlans.id, { onDelete: "set null" }),
    /** Total of dossier_price_items; null until staff agree on a price. Never set directly. */
    agreedPriceChf: money(),
  },
  (t) => [
    // A cancelled dossier doesn't block a new one for the same year.
    uniqueIndex("dossiers_client_tax_year_uq")
      .on(t.clientId, t.taxYear)
      .where(sql`${t.status} <> 'cancelled'`),
    index("dossiers_advisor_id_idx").on(t.advisorId),
    index("dossiers_canton_id_idx").on(t.cantonId),
    index("dossiers_price_plan_id_idx").on(t.pricePlanId),
    check("dossiers_zip_ck", sql`${t.zip} is null or ${t.zip} ~ '^[0-9]{4}$'`),
  ],
);

/** Allowed answer codes per category (also enforced by CHECK constraints). */
export const SITUATION_CODES = {
  work: ["employed", "self_employed", "retired", "benefits", "none"],
  commute: ["public_transport", "car", "walk_bike"],
  housing: ["tenant", "owner", "rents_out", "renovation", "bought_sold"],
  finance: [
    "securities",
    "pillar3a",
    "lpp_buyin",
    "life_insurance",
    "lump_sum",
    "debts",
    "alimony",
    "medical",
    "donations",
    "training",
    "inheritance",
    "lottery",
    "vehicle",
    "abroad",
  ],
} as const satisfies Record<(typeof situationCategory.enumValues)[number], readonly string[]>;

export type SituationCategory = keyof typeof SITUATION_CODES;
export type SituationCode<C extends SituationCategory = SituationCategory> =
  (typeof SITUATION_CODES)[C][number];

const codeList = (codes: readonly string[]) => sql.raw(codes.map((c) => `'${c}'`).join(", "));

/**
 * One answer per row, so a person can have several activities. Housing and
 * finance answers are stored on the client's own person row.
 */
export const situations = pgTable(
  "situations",
  {
    ...baseColumns,
    dossierId: uuid()
      .notNull()
      .references(() => dossiers.id, { onDelete: "cascade" }),
    personId: uuid()
      .notNull()
      .references(() => persons.id, { onDelete: "cascade" }),
    category: situationCategory().notNull(),
    code: text().notNull(),
  },
  (t) => [
    // Also serves as the index on dossier_id (leading column).
    uniqueIndex("situations_dossier_person_category_code_uq").on(
      t.dossierId,
      t.personId,
      t.category,
      t.code,
    ),
    index("situations_person_id_idx").on(t.personId),
    ...(Object.keys(SITUATION_CODES) as SituationCategory[]).map((category) =>
      check(
        `situations_${category}_code_ck`,
        sql`${t.category} <> ${sql.raw(`'${category}'`)} or ${t.code} in (${codeList(SITUATION_CODES[category])})`,
      ),
    ),
  ],
);

export type Dossier = typeof dossiers.$inferSelect;
export type NewDossier = typeof dossiers.$inferInsert;
export type Situation = typeof situations.$inferSelect;
export type NewSituation = typeof situations.$inferInsert;
