import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { baseColumns, tstz } from "./_columns";
import { otpChannel, sessionScope } from "./enums";
import { users } from "./users";

/**
 * One-time login codes sent by e-mail. Only a hash of the code is stored.
 * No FK to users: the code is sent before the account exists.
 */
export const otpCodes = pgTable(
  "otp_codes",
  {
    ...baseColumns,
    /** Lower-cased e-mail address the code was sent to. */
    email: text().notNull(),
    codeHash: text().notNull(),
    channel: otpChannel().notNull(),
    expiresAt: tstz().notNull(),
    attempts: integer().notNull().default(0),
    lockedUntil: tstz(),
    usedAt: tstz(),
  },
  (t) => [
    index("otp_codes_email_created_at_idx").on(t.email, t.createdAt),
    check("otp_codes_attempts_ck", sql`${t.attempts} >= 0`),
  ],
);

/** A logged-in device. Only a hash of the refresh token is stored. */
export const userSessions = pgTable(
  "user_sessions",
  {
    ...baseColumns,
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    refreshTokenHash: text().notNull(),
    /** "client" (website / app) or "staff" (admin panel). A token only works where it was issued. */
    scope: sessionScope().notNull().default("client"),
    /** Human-readable device, e.g. "Chrome · Windows" or "iPhone · Fiskalis app". */
    deviceLabel: text(),
    lastUsedAt: tstz(),
    expiresAt: tstz().notNull(),
    revokedAt: tstz(),
  },
  (t) => [
    uniqueIndex("user_sessions_refresh_token_hash_uq").on(t.refreshTokenHash),
    index("user_sessions_user_id_idx").on(t.userId),
  ],
);

/** nLPD consents (privacy policy, terms, …), versioned. */
export const consents = pgTable(
  "consents",
  {
    ...baseColumns,
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    consentType: text().notNull(),
    policyVersion: text().notNull(),
    grantedAt: tstz().notNull(),
    withdrawnAt: tstz(),
  },
  (t) => [index("consents_user_id_idx").on(t.userId)],
);

export type OtpCode = typeof otpCodes.$inferSelect;
export type NewOtpCode = typeof otpCodes.$inferInsert;
export type UserSession = typeof userSessions.$inferSelect;
export type NewUserSession = typeof userSessions.$inferInsert;
export type Consent = typeof consents.$inferSelect;
export type NewConsent = typeof consents.$inferInsert;
