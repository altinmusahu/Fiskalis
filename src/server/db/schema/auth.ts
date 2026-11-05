import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, text, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { baseColumns, E164_REGEX, tstz } from "./_columns";
import { otpChannel } from "./enums";
import { users } from "./users";

/**
 * One-time login codes sent by SMS or voice call. Only a hash of the code is
 * stored. No FK to users: the code is sent before the account exists.
 */
export const otpCodes = pgTable(
  "otp_codes",
  {
    ...baseColumns,
    phone: text().notNull(),
    codeHash: text().notNull(),
    channel: otpChannel().notNull(),
    expiresAt: tstz().notNull(),
    attempts: integer().notNull().default(0),
    lockedUntil: tstz(),
    usedAt: tstz(),
  },
  (t) => [
    index("otp_codes_phone_created_at_idx").on(t.phone, t.createdAt),
    check("otp_codes_phone_e164_ck", sql`${t.phone} ~ ${sql.raw(`'${E164_REGEX}'`)}`),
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
