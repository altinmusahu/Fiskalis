import { sql } from "drizzle-orm";
import { index, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { baseColumns, tstz } from "./_columns";
import { dossiers } from "./dossiers";
import { cancellationStatus } from "./enums";
import { users } from "./users";

/** A client's request to cancel a dossier, decided by staff. */
export const cancellationRequests = pgTable(
  "cancellation_requests",
  {
    ...baseColumns,
    dossierId: uuid()
      .notNull()
      .references(() => dossiers.id, { onDelete: "cascade" }),
    requestedBy: uuid().references(() => users.id, { onDelete: "set null" }),
    reason: text(),
    status: cancellationStatus().notNull().default("requested"),
    decidedBy: uuid().references(() => users.id, { onDelete: "set null" }),
    decidedAt: tstz(),
    decisionNote: text(),
  },
  (t) => [
    index("cancellation_requests_dossier_id_idx").on(t.dossierId),
    index("cancellation_requests_requested_by_idx").on(t.requestedBy),
    index("cancellation_requests_decided_by_idx").on(t.decidedBy),
    uniqueIndex("cancellation_requests_one_open_uq")
      .on(t.dossierId)
      .where(sql`${t.status} = 'requested'`),
  ],
);

export type CancellationRequest = typeof cancellationRequests.$inferSelect;
export type NewCancellationRequest = typeof cancellationRequests.$inferInsert;
