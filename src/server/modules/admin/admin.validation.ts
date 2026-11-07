import { z } from "zod";
import { SITUATION_CODES, type ChecklistCondition, type ChecklistPredicate } from "@/server/db/schema";

const values = z.array(z.string().trim().min(1).max(60)).min(1).max(30);

/** Same format as ChecklistCondition (src/server/db/schema/checklist.ts), validated strictly. */
export const predicateSchema: z.ZodType<ChecklistPredicate> = z.lazy(() =>
  z.union([
    z.object({ dossier: z.enum(["clientType", "civilStatus", "livesAlone"]), in: values }).strict(),
    z
      .object({ situation: z.enum(["work", "commute", "housing", "finance"]), in: values })
      .strict()
      .refine((p) => p.in.every((c) => (SITUATION_CODES[p.situation] as readonly string[]).includes(c)), {
        message: "Unknown situation code",
      }),
    z.object({ person: z.enum(["school", "custody"]), in: values }).strict(),
    z.object({ person: z.literal("ageBelow"), value: z.number().int().min(0).max(120), ifUnknown: z.boolean() }).strict(),
    z.object({ anyChild: z.array(predicateSchema).min(1).max(10) }).strict(),
  ]),
);

export const conditionSchema: z.ZodType<ChecklistCondition> = z
  .object({
    scope: z.enum(["dossier", "client", "spouse", "child"]),
    all: z.array(predicateSchema).max(20).optional(),
    any: z.array(predicateSchema).max(20).optional(),
  })
  .strict();

export const ruleSchema = z.object({
  cantonCode: z.string().trim().length(2).toUpperCase().nullable(),
  condition: conditionSchema,
});

const label = z.string().trim().min(1).max(200);
const optionalLabel = z.string().trim().max(200).transform((v) => v || null).nullable().optional();

export const documentTypeSchema = z.object({
  labelFr: label,
  labelEn: label,
  labelDe: optionalLabel,
  labelIt: optionalLabel,
  rules: z.array(ruleSchema).max(20),
});

export const newDocumentTypeSchema = documentTypeSchema.extend({
  code: z.string().trim().regex(/^[a-z][a-z0-9_]{2,59}$/, "lower_snake_case, 3–60 characters"),
});

export const testRulesSchema = z.object({ dossierId: z.uuid(), rules: z.array(ruleSchema).max(20) });

const money = z
  .string()
  .trim()
  .regex(/^\d{1,9}(\.\d{1,2})?$/, "Amount in CHF, e.g. 49.90");

export const dossierPatchSchema = z
  .object({
    status: z.enum(["draft", "submitted", "in_progress", "completed", "cancelled"]).optional(),
    advisorId: z.uuid().nullable().optional(),
    pricePlanId: z.uuid().nullable().optional(),
    agreedPriceChf: money.nullable().optional(),
  })
  .strict();

export const newDossierSchema = z.object({
  clientEmail: z.email().trim().toLowerCase(),
  taxYear: z.number().int(),
  cantonCode: z.string().trim().length(2).toUpperCase(),
  clientType: z.enum(["new", "returning"]),
  advisorId: z.uuid().nullable().optional(),
});

export const reviewSchema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("validate") }),
  z.object({ action: z.literal("redo"), note: z.string().trim().min(3).max(1000) }),
  z.object({ action: z.literal("not_needed") }),
  z.object({ action: z.literal("reopen") }),
]);

export const requestDocumentSchema = z.object({
  documentTypeId: z.uuid(),
  personId: z.uuid().nullable(),
  note: z.string().trim().max(1000).optional(),
});

export const staffMessageSchema = z.object({ body: z.string().trim().min(1).max(4000) });

export const paymentSchema = z.object({
  amountChf: money,
  method: z.enum(["card", "twint", "invoice"]),
  providerReference: z.string().trim().max(200).optional(),
});

export const userPatchSchema = z.object({ role: z.enum(["client", "advisor", "admin"]) });

export const newStaffSchema = z.object({
  email: z.email().trim().toLowerCase(),
  name: z.string().trim().min(2).max(120),
  role: z.enum(["advisor", "admin"]),
});

export const pricePlanSchema = z.object({
  nameFr: label,
  nameEn: label,
  priceChf: money,
  isActive: z.boolean(),
});

export const newPricePlanSchema = pricePlanSchema.extend({
  code: z.string().trim().regex(/^[a-z][a-z0-9_]{1,39}$/, "lower_snake_case"),
});

export const staffEmailSchema = z.object({ email: z.email().trim().toLowerCase() });
export const staffCodeSchema = z.object({ email: z.email().trim().toLowerCase(), code: z.string().trim().regex(/^\d{6}$/) });
export const totpSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/) });
export const viewSchema = z.object({ view: z.enum(["admin", "advisor"]) });

export const auditQuerySchema = z.object({
  who: z.uuid().optional().catch(undefined),
  action: z.string().max(80).optional().catch(undefined),
  from: z.iso.date().optional().catch(undefined),
});
