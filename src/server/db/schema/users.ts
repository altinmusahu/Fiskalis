import { sql } from "drizzle-orm";
import { check, pgTable, text, uniqueIndex } from "drizzle-orm/pg-core";
import { baseColumns, E164_REGEX, tstz } from "./_columns";
import { userRole } from "./enums";

export const LANGUAGES = ["fr", "en", "de", "it"] as const;
export type Language = (typeof LANGUAGES)[number];

/**
 * Login account (client, advisor or admin). Login is by a one-time code sent
 * to `email` — there is no password. `phone` is optional contact data.
 * (`email` stays nullable in the database for accounts created before e-mail login.)
 */
export const users = pgTable(
  "users",
  {
    ...baseColumns,
    /** E.164, e.g. +41791234567. The login identifier. */
    /** Optional contact number, E.164 (e.g. +41791234567). */
    phone: text(),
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
    check("users_language_ck", sql`${t.language} in ('fr', 'en', 'de', 'it')`),
  ],
);

export type User = typeof users.$inferSelect;
export type NewUser = typeof users.$inferInsert;
