import { z } from "zod";
import { isPriceStep, toCents } from "@/lib/money";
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

const PRICE_STEP = "Prices must be a multiple of CHF 0.05";
const onPriceStep = (v: string) => !signedMoneyRegex.test(v) || isPriceStep(toCents(v));
const signedMoneyRegex = /^-?\d{1,9}(\.\d{1,2})?$/;

const priceKind = z.enum(["base", "addon", "discount", "adjustment"]);

/** Discounts may be typed with or without a minus sign: the service stores them as negative. */
export const priceItemsSchema = z.object({
  items: z
    .array(
      z
        .object({
          pricePlanId: z.uuid().nullable().optional(),
          kind: priceKind,
          label,
          quantity: z.number().int().min(1).max(99),
          unitPriceChf: z.string().trim().regex(signedMoneyRegex, "Amount in CHF, e.g. 49.90").refine(onPriceStep, PRICE_STEP),
        })
        .refine((i) => (i.kind !== "base" && i.kind !== "addon") || !i.unitPriceChf.startsWith("-"), {
          message: "Use a discount or an adjustment for a negative amount",
          path: ["unitPriceChf"],
        }),
    )
    .max(20),
});
export type PriceItemInput = z.infer<typeof priceItemsSchema>["items"][number];

export const dossierPatchSchema = z
  .object({
    /** Cancelling has its own endpoint: it closes payments and answers the client. */
    status: z.enum(["draft", "submitted", "in_progress", "completed"]).optional(),
    advisorId: z.uuid().nullable().optional(),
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

export const refundSchema = z.object({ amountChf: money, reason: z.string().trim().min(3).max(500) }).strict();

/** The client reads the note. */
const note = z.string().trim().min(3).max(1000);
export const cancellationDecisionSchema = z.discriminatedUnion("decision", [
  z.object({ decision: z.literal("approve"), note, refund: z.object({ paymentId: z.uuid(), amountChf: money }).optional() }).strict(),
  z.object({ decision: z.literal("decline"), note }).strict(),
]);
export type CancellationDecision = z.infer<typeof cancellationDecisionSchema>;

export const userPatchSchema = z.object({ role: z.enum(["client", "advisor", "admin"]) });

export const newStaffSchema = z.object({
  email: z.email().trim().toLowerCase(),
  name: z.string().trim().min(2).max(120),
  role: z.enum(["advisor", "admin"]),
});

const pricePlanFields = z.object({
  nameFr: label,
  nameEn: label,
  nameDe: optionalLabel,
  nameIt: optionalLabel,
  kind: priceKind,
  /** Discounts may be typed with or without a minus sign. */
  priceChf: z.string().trim().regex(signedMoneyRegex, "Amount in CHF, e.g. 49.90").refine(onPriceStep, PRICE_STEP),
  isActive: z.boolean(),
});

const planSign = (p: { kind: string; priceChf: string }) => (p.kind !== "base" && p.kind !== "addon") || !p.priceChf.startsWith("-");
const PLAN_SIGN = { message: "Only discounts and adjustments can be negative", path: ["priceChf"] };

export const newPricePlanSchema = pricePlanFields.extend({
  code: z.string().trim().regex(/^[a-z][a-z0-9_]{1,39}$/, "lower_snake_case"),
}).refine(planSign, PLAN_SIGN);

export const pricePlanSchema = pricePlanFields.refine(planSign, PLAN_SIGN);
export type PricePlanInput = z.infer<typeof pricePlanSchema>;

export const staffEmailSchema = z.object({ email: z.email().trim().toLowerCase() });
export const staffCodeSchema = z.object({ email: z.email().trim().toLowerCase(), code: z.string().trim().regex(/^\d{6}$/) });
export const totpSchema = z.object({ code: z.string().trim().regex(/^\d{6}$/) });
export const viewSchema = z.object({ view: z.enum(["admin", "advisor"]) });

export const auditQuerySchema = z.object({
  who: z.uuid().optional().catch(undefined),
  action: z.string().max(80).optional().catch(undefined),
  from: z.iso.date().optional().catch(undefined),
});
