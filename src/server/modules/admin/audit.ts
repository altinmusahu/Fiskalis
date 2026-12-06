import "server-only";
import { getDb, type DbExecutor } from "@/server/db/client";
import { accessLogs } from "@/server/db/schema";

export type AuditEntry = {
  actorId: string | null;
  action: string;
  dossierId?: string | null;
  detail?: string | null;
  ip?: string | null;
};

/**
 * Appends to the access log (nLPD). The table is append-only at the
 * database level, so entries can't be edited or deleted afterwards.
 */
export async function audit(entry: AuditEntry, db: DbExecutor = getDb()) {
  await db
    .insert(accessLogs)
    .values({
      actorId: entry.actorId,
      action: entry.action,
      dossierId: entry.dossierId ?? null,
      detail: entry.detail?.slice(0, 500) ?? null,
      ip: entry.ip ?? null,
    });
}
