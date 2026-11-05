import { z } from "zod";

/** Shared Zod building blocks for request validation. */

export const pageQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
export type PageQuery = z.infer<typeof pageQuery>;

/** Money as number or string → stored as numeric(14,2) string. */
export const zMoney = z
  .union([z.number(), z.string().trim()])
  .transform(String)
  .pipe(z.string().regex(/^-?\d{1,12}(\.\d{1,2})?$/, "Must be an amount with at most 2 decimals"));

/** ISO date "YYYY-MM-DD". */
export const zDate = z.iso.date();

/** Boolean in a query string: "true" / "false". */
export const zQueryBool = z.enum(["true", "false"]).transform((v) => v === "true");

/**
 * Phone number already in E.164 form, e.g. +41791234567 (same rule as the DB
 * CHECK). Turning user input like "079 123 45 67" into E.164 belongs to the
 * SMS login flow.
 */
export const zPhoneE164 = z
  .string()
  .trim()
  .regex(/^\+[1-9][0-9]{7,14}$/, "Must be in E.164 format, e.g. +41791234567");

/** Fields every insert schema must drop: they're set by the database. */
export const systemColumns = { id: true, createdAt: true, updatedAt: true } as const;
