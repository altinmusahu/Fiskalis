import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { persons } from "@/server/db/schema";
import { pageQuery, systemColumns, zDate } from "@/server/lib/validation";

const name = z.string().trim().min(1).max(60);

const base = createInsertSchema(persons, {
  userId: z.uuid(),
  firstName: name,
  lastName: name,
  dateOfBirth: zDate.nullish(),
}).omit(systemColumns);

export const createPersonSchema = base;
export const updatePersonSchema = base.partial();
export const listPersonsQuery = pageQuery.extend({
  userId: z.uuid().optional(),
  relationship: base.shape.relationship.unwrap().optional(),
});

/** Response shape (a full row), used for the OpenAPI docs. */
export const personResponseSchema = createSelectSchema(persons);
