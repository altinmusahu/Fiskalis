import { boolean, index, jsonb, pgTable, text, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { baseColumns } from "./_columns";
import { cantons } from "./cantons";
import type { SituationCategory } from "./dossiers";
import { dossiers } from "./dossiers";
import { checklistItemStatus } from "./enums";
import { persons } from "./persons";

/**
 * A kind of document the advisor may need. Labels may contain `{firstName}`,
 * which the server replaces with the person's first name.
 */
export const documentTypes = pgTable(
  "document_types",
  {
    ...baseColumns,
    code: text().notNull(),
    labelFr: text().notNull(),
    labelEn: text().notNull(),
    /** German and Italian labels; null falls back to English. */
    labelDe: text(),
    labelIt: text(),
  },
  (t) => [uniqueIndex("document_types_code_uq").on(t.code)],
);

/**
 * When a document type is required. Evaluated server-side to build the
 * checklist (see `ChecklistCondition`).
 *
 * `scope` says who the checklist item is for:
 *  - "dossier": once per dossier, person_id = null
 *  - "client":  the client (relationship "self")
 *  - "spouse":  the spouse / registered partner
 *  - "child":   one item per matching child
 *
 * Every predicate in `all` must hold, and at least one in `any` (if present).
 * Predicates:
 *  - { dossier: "clientType" | "civilStatus" | "livesAlone", in: [...] }
 *  - { situation: "work" | "commute" | "housing" | "finance", in: [...] }
 *      → the scoped person has one of these answers ("dossier" scope → the client)
 *  - { person: "school" | "custody", in: [...] }  → the scoped person's column
 *  - { person: "ageBelow", value: 14, ifUnknown: true }
 *      → age on 31 December of the tax year is below `value`; `ifUnknown` when no birth date
 *  - { anyChild: [...predicates] }  → at least one child matches all predicates
 */
export type ChecklistPredicate =
  | { dossier: "clientType" | "civilStatus" | "livesAlone"; in: string[] }
  | { situation: SituationCategory; in: string[] }
  | { person: "school" | "custody"; in: string[] }
  | { person: "ageBelow"; value: number; ifUnknown: boolean }
  | { anyChild: ChecklistPredicate[] };

export type ChecklistCondition = {
  scope: "dossier" | "client" | "spouse" | "child";
  all?: ChecklistPredicate[];
  any?: ChecklistPredicate[];
};

export const documentRules = pgTable(
  "document_rules",
  {
    ...baseColumns,
    documentTypeId: uuid()
      .notNull()
      .references(() => documentTypes.id, { onDelete: "cascade" }),
    /** NULL = applies in every canton. */
    cantonId: uuid().references(() => cantons.id, { onDelete: "restrict" }),
    condition: jsonb().$type<ChecklistCondition>().notNull(),
  },
  (t) => [
    index("document_rules_document_type_id_idx").on(t.documentTypeId),
    index("document_rules_canton_id_idx").on(t.cantonId),
  ],
);

/** One document a dossier needs, and where it stands. */
export const checklistItems = pgTable(
  "checklist_items",
  {
    ...baseColumns,
    dossierId: uuid()
      .notNull()
      .references(() => dossiers.id, { onDelete: "cascade" }),
    documentTypeId: uuid()
      .notNull()
      .references(() => documentTypes.id, { onDelete: "restrict" }),
    personId: uuid().references(() => persons.id, { onDelete: "cascade" }),
    status: checklistItemStatus().notNull().default("missing"),
    advisorNote: text(),
    /** Added by hand by an advisor ("Request a document"): the rules never remove it. */
    isManual: boolean().notNull().default(false),
  },
  (t) => [
    // NULLS NOT DISTINCT: only one dossier-level item (person_id null) per type.
    // Also serves as the index on dossier_id (leading column). Requires Postgres 15+.
    unique("checklist_items_dossier_type_person_uq")
      .on(t.dossierId, t.documentTypeId, t.personId)
      .nullsNotDistinct(),
    index("checklist_items_document_type_id_idx").on(t.documentTypeId),
    index("checklist_items_person_id_idx").on(t.personId),
  ],
);

export type DocumentType = typeof documentTypes.$inferSelect;
export type NewDocumentType = typeof documentTypes.$inferInsert;
export type DocumentRule = typeof documentRules.$inferSelect;
export type NewDocumentRule = typeof documentRules.$inferInsert;
export type ChecklistItem = typeof checklistItems.$inferSelect;
export type NewChecklistItem = typeof checklistItems.$inferInsert;
