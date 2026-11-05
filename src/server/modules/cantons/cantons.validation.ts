import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { cantons } from "@/server/db/schema";
import { pageQuery, systemColumns } from "@/server/lib/validation";

const code = z.string().trim().toUpperCase().regex(/^[A-Z]{2}$/, "Must be a two-letter code");
const name = z.string().trim().min(1).max(100);

const base = createInsertSchema(cantons, {
  code,
  nameFr: name,
  nameEn: name,
}).omit(systemColumns);

export const createCantonSchema = base;
export const updateCantonSchema = base.partial();
export const listCantonsQuery = pageQuery.extend({
  code: code.optional(),
});

/** Response shape (a full row), used for the OpenAPI docs. */
export const cantonResponseSchema = createSelectSchema(cantons);
