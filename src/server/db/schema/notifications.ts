import { index, integer, pgEnum, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { baseColumns, tstz } from "./_columns";
import { userSessions } from "./auth";
import { dossiers } from "./dossiers";
import { messages } from "./messages";
import { users } from "./users";

export const pushPlatform = pgEnum("push_platform", ["android", "ios"]);
export const notificationKind = pgEnum("notification_kind", [
  "advisor_message", "dossier_completed", "payment_due", "payment_received", "refund_completed", "cancellation_decided",
]);
export const notificationDeliveryState = pgEnum("notification_delivery_state", [
  "pending", "awaiting_receipt", "provider_accepted", "failed", "skipped",
]);

export const pushDevices = pgTable("push_devices", {
  ...baseColumns,
  userId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  sessionId: uuid().notNull().references(() => userSessions.id, { onDelete: "cascade" }),
  token: text().notNull(),
  platform: pushPlatform().notNull(),
  disabledAt: tstz(),
}, (t) => [
  uniqueIndex("push_devices_session_uq").on(t.sessionId),
  uniqueIndex("push_devices_token_uq").on(t.token),
  index("push_devices_user_idx").on(t.userId),
]);

export const notifications = pgTable("notifications", {
  ...baseColumns,
  recipientId: uuid().notNull().references(() => users.id, { onDelete: "cascade" }),
  kind: notificationKind().notNull(),
  dossierId: uuid().notNull().references(() => dossiers.id, { onDelete: "cascade" }),
  messageId: uuid().references(() => messages.id, { onDelete: "cascade" }),
  readAt: tstz(),
  /** When the worker may send the e-mail; null = no e-mail for this notification. */
  emailAvailableAt: tstz(),
  emailAttempts: integer().notNull().default(0),
  emailSentAt: tstz(),
}, (t) => [
  index("notifications_recipient_feed_idx").on(t.recipientId, t.createdAt.desc(), t.id.desc()),
  index("notifications_dossier_idx").on(t.dossierId),
  uniqueIndex("notifications_message_uq").on(t.messageId),
]);

export const notificationOutbox = pgTable("notification_outbox", {
  ...baseColumns,
  notificationId: uuid().notNull().references(() => notifications.id, { onDelete: "cascade" }),
  deviceId: uuid().notNull().references(() => pushDevices.id, { onDelete: "cascade" }),
  // Snapshot the target session; this token can later be assigned to another account.
  sessionId: uuid().notNull().references(() => userSessions.id, { onDelete: "cascade" }),
  state: notificationDeliveryState().notNull().default("pending"),
  availableAt: tstz().notNull().defaultNow(),
  sendAttempts: integer().notNull().default(0),
  ticketId: text(),
  ticketCreatedAt: tstz(),
  failureCode: text(),
}, (t) => [
  uniqueIndex("notification_outbox_event_device_uq").on(t.notificationId, t.deviceId),
  index("notification_outbox_due_idx").on(t.state, t.availableAt, t.id),
  index("notification_outbox_device_idx").on(t.deviceId),
  index("notification_outbox_session_idx").on(t.sessionId),
]);
