import "server-only";
import type { SessionUser } from "@/server/auth/session";
import { getDb, withTransaction } from "@/server/db/client";
import { ForbiddenError, NotFoundError, ServiceUnavailableError, UnauthorizedError } from "@/server/lib/errors";
import {
  listNotifications, markNotificationRead, NOTIFICATION_PAGE_SIZE, registerDevice, removeDevice, type PushPlatform,
} from "./notifications.repository";

export function requireNotificationClient(user: SessionUser) {
  if (user.role !== "client") throw new ForbiddenError();
}

export async function registerPushDevice(user: SessionUser, token: string, platform: PushPlatform) {
  const registered = await withTransaction(tx => registerDevice(tx, user.id, user.sessionId, token, platform))
    .catch(() => {
      // A Drizzle error may contain bound parameters, including the device token.
      console.error("[notifications] Push device registration failed");
      throw new ServiceUnavailableError("Could not register this device");
    });
  if (!registered) throw new UnauthorizedError("Please sign in again");
}

export async function unregisterPushDevice(user: SessionUser) {
  await removeDevice(getDb(), user.id, user.sessionId);
}

export async function notificationFeed(user: SessionUser, before?: string) {
  const rows = await listNotifications(getDb(), user.id, before);
  const items = rows.slice(0, NOTIFICATION_PAGE_SIZE);
  return { items, nextCursor: rows.length > items.length ? items.at(-1)?.id ?? null : null };
}

export async function readNotification(user: SessionUser, id: string) {
  const row = await markNotificationRead(getDb(), user.id, id);
  if (!row) throw new NotFoundError("Notification");
  return row;
}
