import { index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { baseColumns, tstz } from "./_columns";
import { dossiers } from "./dossiers";
import { users } from "./users";

/** Chat between the client and their advisor, per dossier. */
export const messages = pgTable(
  "messages",
  {
    ...baseColumns,
    dossierId: uuid()
      .notNull()
      .references(() => dossiers.id, { onDelete: "cascade" }),
    /** Null once the sender's account is deleted. */
    senderId: uuid().references(() => users.id, { onDelete: "set null" }),
    body: text().notNull(),
    readAt: tstz(),
  },
  (t) => [
    index("messages_dossier_id_idx").on(t.dossierId),
    index("messages_sender_id_idx").on(t.senderId),
  ],
);

/**
 * Who accessed which dossier (nLPD). Rows are kept when the user or dossier
 * is deleted (FKs set null). Append-only: a database trigger rejects every
 * UPDATE and DELETE except those FK set-nulls (migration 0008).
 */
export const accessLogs = pgTable(
  "access_logs",
  {
    ...baseColumns,
    actorId: uuid().references(() => users.id, { onDelete: "set null" }),
    dossierId: uuid().references(() => dossiers.id, { onDelete: "set null" }),
    action: text().notNull(),
    /** Human-readable detail, e.g. the document name or "Unassigned → Luca Rossi". */
    detail: text(),
    /** IP address of the request (staff actions and sign-ins). */
    ip: text(),
  },
  (t) => [
    index("access_logs_created_at_idx").on(t.createdAt),
    index("access_logs_actor_id_idx").on(t.actorId),
    index("access_logs_dossier_id_idx").on(t.dossierId),
  ],
);

export type Message = typeof messages.$inferSelect;
export type NewMessage = typeof messages.$inferInsert;
export type AccessLog = typeof accessLogs.$inferSelect;
export type NewAccessLog = typeof accessLogs.$inferInsert;
