import "server-only";
import { and, desc, eq, gt, isNull, sql } from "drizzle-orm";
import type { DbExecutor, Transaction } from "@/server/db/client";
import { dossiers, notificationOutbox, notifications, pushDevices, userSessions } from "@/server/db/schema";

export type PushPlatform = (typeof pushDevices.$inferSelect)["platform"];
type NotificationEvent =
  | { kind: "advisor_message"; recipientId: string; dossierId: string; messageId: string }
  | { kind: "dossier_completed"; recipientId: string; dossierId: string };

const activeClientSession = (userId: string) => and(
  eq(userSessions.userId, userId),
  eq(userSessions.scope, "client"),
  isNull(userSessions.revokedAt),
  gt(userSessions.expiresAt, sql`now()`),
);

/** Also locks against concurrent registration or revocation of this session. */
export async function registerDevice(
  tx: Transaction, userId: string, sessionId: string, token: string, platform: PushPlatform,
) {
  const [session] = await tx.select({ id: userSessions.id }).from(userSessions)
    .where(and(eq(userSessions.id, sessionId), activeClientSession(userId))).for("update");
  if (!session) return false;
  await tx.delete(pushDevices).where(and(eq(pushDevices.sessionId, sessionId), sql`${pushDevices.token} <> ${token}`));
  await tx.insert(pushDevices).values({ token, platform, userId, sessionId })
    .onConflictDoUpdate({
      target: pushDevices.token,
      set: { platform, userId, sessionId, disabledAt: null, updatedAt: new Date() },
    });
  return true;
}

export async function removeDevice(db: DbExecutor, userId: string, sessionId: string) {
  await db.delete(pushDevices).where(and(eq(pushDevices.userId, userId), eq(pushDevices.sessionId, sessionId)));
}

/** Called inside the same transaction as the advisor's action. */
export async function enqueueNotification(tx: Transaction, event: NotificationEvent) {
  const [notice] = await tx.insert(notifications).values(event).onConflictDoNothing().returning({ id: notifications.id });
  if (!notice) return;
  const devices = await tx.select({ deviceId: pushDevices.id, sessionId: pushDevices.sessionId })
    .from(pushDevices)
    .innerJoin(userSessions, eq(userSessions.id, pushDevices.sessionId))
    .where(and(eq(pushDevices.userId, event.recipientId), isNull(pushDevices.disabledAt), activeClientSession(event.recipientId)));
  if (devices.length) {
    await tx.insert(notificationOutbox).values(devices.map(device => ({ ...device, notificationId: notice.id })))
      .onConflictDoNothing();
  }
}

export const NOTIFICATION_PAGE_SIZE = 30;

export function listNotifications(db: DbExecutor, userId: string, before?: string) {
  return db.select({
    id: notifications.id,
    kind: notifications.kind,
    dossierId: notifications.dossierId,
    taxYear: dossiers.taxYear,
    messageId: notifications.messageId,
    createdAt: notifications.createdAt,
    readAt: notifications.readAt,
  }).from(notifications)
    .innerJoin(dossiers, eq(dossiers.id, notifications.dossierId))
    .where(and(
      eq(notifications.recipientId, userId), eq(dossiers.clientId, userId),
      before ? sql`(${notifications.createdAt}, ${notifications.id}) < (
        select n.created_at, n.id from notifications n where n.id = ${before} and n.recipient_id = ${userId}
      )` : undefined,
    ))
    .orderBy(desc(notifications.createdAt), desc(notifications.id)).limit(NOTIFICATION_PAGE_SIZE + 1);
}

export async function markNotificationRead(db: DbExecutor, userId: string, id: string) {
  const [row] = await db.update(notifications)
    .set({ readAt: sql`coalesce(${notifications.readAt}, now())` })
    .where(and(eq(notifications.id, id), eq(notifications.recipientId, userId),
      sql`exists (select 1 from dossiers d where d.id = ${notifications.dossierId} and d.client_id = ${userId})`))
    .returning({ id: notifications.id, readAt: notifications.readAt });
  return row;
}
