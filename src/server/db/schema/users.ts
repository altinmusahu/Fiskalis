import { sql } from "drizzle-orm";
import { check, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { baseColumns, E164_REGEX, tstz } from "./_columns";
import { userRole } from "./enums";

export const LANGUAGES = ["fr", "en", "de"] as const;
export type Language = (typeof LANGUAGES)[number];

/**
 * Login account (client, advisor or admin). Login is by SMS code to `phone`;
 * there is no password. `email` is contact data only and is collected after
 * the phone is verified, so it is nullable.
 */
export const users = pgTable(
  "users",
  {
    ...baseColumns,
    /** E.164, e.g. +41791234567. The login identifier. */
    phone: text().notNull(),
    email: text(),
    name: text(),
    role: userRole().notNull().default("client"),
    language: text().$type<Language>().notNull().default("fr"),
    emailVerifiedAt: tstz(),
    lastLoginAt: tstz(),
  },
  (t) => [
    uniqueIndex("users_phone_uq").on(t.phone),
    uniqueIndex("users_email_uq").on(sql`lower(${t.email})`),
    check("users_phone_e164_ck", sql`${t.phone} ~ ${sql.raw(`'${E164_REGEX}'`)}`),
    check("users_language_ck", sql`${t.language} in ('fr', 'en', 'de')`),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
