import "server-only";
import { and, asc, eq, gt, inArray, isNull, lte, sql } from "drizzle-orm";
import type { Database } from "@/server/db/client";
import { dossiers, notificationOutbox, notifications, pushDevices, userSessions, users } from "@/server/db/schema";
import { pushPayload, type PushProvider } from "./expo-push";

const MAX_SEND_ATTEMPTS = 5;
const RECEIPT_INTERVAL = 15 * 60_000;
const RECEIPT_DEADLINE = 23 * 60 * 60_000;
const RETRY_MINUTE = 60_000;

/** Run one due job. The provider call is bounded and only the outbox row is locked. */
export function processNextNotification(db: Database, provider: PushProvider) {
  return db.transaction(async tx => {
    const [job] = await tx.select().from(notificationOutbox)
      .where(and(inArray(notificationOutbox.state, ["pending", "awaiting_receipt"]),
        lte(notificationOutbox.availableAt, sql`now()`)))
      .orderBy(asc(notificationOutbox.availableAt), asc(notificationOutbox.id)).limit(1)
      .for("update", { skipLocked: true });
    if (!job) return false;

    const update = (values: Partial<typeof notificationOutbox.$inferInsert>) =>
      tx.update(notificationOutbox).set(values).where(eq(notificationOutbox.id, job.id));
    const [target] = await tx.select({
      token: pushDevices.token, language: users.language,
    }).from(notifications)
      .innerJoin(dossiers, eq(dossiers.id, notifications.dossierId))
      .innerJoin(users, eq(users.id, notifications.recipientId))
      .innerJoin(pushDevices, and(eq(pushDevices.id, job.deviceId), eq(pushDevices.userId, users.id),
        eq(pushDevices.sessionId, job.sessionId), isNull(pushDevices.disabledAt)))
      .innerJoin(userSessions, and(eq(userSessions.id, pushDevices.sessionId), eq(userSessions.userId, users.id),
        eq(userSessions.scope, "client"), isNull(userSessions.revokedAt), gt(userSessions.expiresAt, sql`now()`)))
      .where(and(eq(notifications.id, job.notificationId), eq(dossiers.clientId, users.id), eq(users.role, "client")));
    if (!target) {
      await update({ state: "skipped", failureCode: "DEVICE_NO_LONGER_ACTIVE" });
      return true;
    }

    const sentAt = new Date();
    const checkingReceipt = job.state === "awaiting_receipt" && !!job.ticketId;
    if (checkingReceipt && (!job.ticketCreatedAt || sentAt.getTime() - job.ticketCreatedAt.getTime() >= RECEIPT_DEADLINE)) {
      await update({ state: "failed", failureCode: "EXPO_RECEIPT_EXPIRED" });
      return true;
    }
    if (!checkingReceipt && sentAt.getTime() - job.createdAt.getTime() >= RECEIPT_DEADLINE) {
      await update({ state: "skipped", failureCode: "PUSH_TOO_OLD" });
      return true;
    }
    const attempts = job.sendAttempts + (checkingReceipt ? 0 : 1);
    const outcome = checkingReceipt
      ? await provider.receipt(job.ticketId!)
      : await provider.send(pushPayload(target.token, job.notificationId, target.language));

    if (outcome.status === "ok") {
      if (!checkingReceipt) {
        await update({
          state: "awaiting_receipt", ticketId: outcome.value, ticketCreatedAt: sentAt,
          sendAttempts: attempts, failureCode: null, availableAt: new Date(Date.now() + RECEIPT_INTERVAL),
        });
      } else if (outcome.value === "accepted") {
        await update({ state: "provider_accepted", failureCode: null });
      } else {
        await update({ availableAt: new Date(Date.now() + RECEIPT_INTERVAL) });
      }
      return true;
    }

    if (outcome.code === "DeviceNotRegistered") {
      await tx.update(pushDevices).set({ disabledAt: sentAt })
        .where(and(eq(pushDevices.id, job.deviceId), eq(pushDevices.sessionId, job.sessionId),
          // Do not let a delayed error disable a subsequent registration.
          lte(pushDevices.updatedAt, job.ticketCreatedAt ?? sentAt)));
    }
    if (checkingReceipt && outcome.retryable && outcome.code !== "MessageRateExceeded") {
      // Keep the existing ticket on temporary receipt lookup errors.
      await update({ failureCode: outcome.code, availableAt: new Date(Date.now() + RECEIPT_INTERVAL) });
    } else if (outcome.retryable && attempts < MAX_SEND_ATTEMPTS) {
      await update({
        state: "pending", sendAttempts: attempts, ticketId: null, ticketCreatedAt: null,
        failureCode: outcome.code, availableAt: new Date(Date.now() + RETRY_MINUTE * 2 ** Math.max(0, attempts - 1)),
      });
    } else {
      await update({ state: "failed", sendAttempts: attempts, failureCode: outcome.code });
    }
    return true;
  });
}
