import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { LANGUAGES, users } from "@/server/db/schema";
import { pageQuery, systemColumns, zPhoneE164 } from "@/server/lib/validation";

// `meta` documents the input as an email in OpenAPI (the pipe validates it).
const email = z.string().trim().toLowerCase().meta({ format: "email" }).pipe(z.email());

// Verification and login timestamps are managed by auth, never set via CRUD.
const base = createInsertSchema(users, {
  phone: zPhoneE164,
  email: email.nullish(),
  name: z.string().trim().min(1).max(200).nullish(),
  language: z.enum(LANGUAGES).optional(),
}).omit({ ...systemColumns, emailVerifiedAt: true, lastLoginAt: true });

export const createUserSchema = base;
export const updateUserSchema = base.partial();
export const listUsersQuery = pageQuery.extend({
  phone: zPhoneE164.optional(),
  email: email.optional(),
  role: base.shape.role.unwrap().optional(),
});

/** Response shape (a full row), used for the OpenAPI docs. */
export const userResponseSchema = createSelectSchema(users);
