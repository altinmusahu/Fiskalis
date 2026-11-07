import { z } from "zod";
import { LANGUAGES, SITUATION_CODES } from "@/server/db/schema";

/** Request schemas for the signed-in client's endpoints (/api/auth/*, /api/me/*). */

const isoDate = z.iso.date().refine((d) => {
  const y = Number(d.slice(0, 4));
  return y >= 1900 && y <= 2099;
}, "Year must be between 1900 and 2099");
const name = z.string().trim().min(1).max(60);

export const languageSchema = z.enum(LANGUAGES);

// ── Auth ────────────────────────────────────────────────────────────────────
/** Login e-mail, trimmed and lower-cased. */
const loginEmail = z.string().trim().toLowerCase().max(254).pipe(z.email("Enter a valid e-mail address"));

export const requestCodeSchema = z.object({
  email: loginEmail,
  language: languageSchema.default("en"),
});

export const verifyCodeSchema = z.object({
  email: loginEmail,
  code: z
    .string()
    .transform((v) => v.replace(/\D/g, ""))
    .pipe(z.string().length(6, "The code has 6 digits")),
  language: languageSchema.default("en"),
});

// ── Onboarding ──────────────────────────────────────────────────────────────
export const dossierStepSchema = z.object({
  clientType: z.enum(["new", "returning"]),
  cantonCode: z.string().trim().toUpperCase().length(2),
  street: z.string().trim().min(1).max(200),
  zip: z.string().trim().regex(/^\d{4}$/, "4-digit postcode"),
  town: z.string().trim().min(1).max(100),
  movedDuringYear: z.boolean().default(false),
});
export type DossierStep = z.infer<typeof dossierStepSchema>;

export const householdStepSchema = z
  .object({
    self: z.object({ firstName: name, lastName: name, dateOfBirth: isoDate }),
    civilStatus: z.enum(["single", "married", "separated", "widowed", "cohabiting"]),
    spouse: z
      .object({
        firstName: name,
        lastName: name,
        dateOfBirth: isoDate,
        work: z.enum(["employed", "self_employed", "retired", "none"]),
      })
      .nullish(),
    children: z
      .array(
        z.object({
          id: z.uuid().optional(),
          firstName: name,
          dateOfBirth: isoDate,
          school: z.enum(["preschool", "compulsory", "apprenticeship", "higher", "none"]),
          custody: z.enum(["me", "shared", "other"]),
        }),
      )
      .max(12)
      .default([]),
    livesAlone: z.enum(["alone", "couple"]).nullish(),
  })
  .superRefine((v, ctx) => {
    if (v.civilStatus === "married" && !v.spouse) {
      ctx.addIssue({ code: "custom", path: ["spouse"], message: "Required when married" });
    }
    if (v.children.length > 0 && v.civilStatus !== "married" && !v.livesAlone) {
      ctx.addIssue({ code: "custom", path: ["livesAlone"], message: "Required with children when not married" });
    }
  });
export type HouseholdStep = z.infer<typeof householdStepSchema>;

export const situationStepSchema = z
  .object({
    work: z.array(z.enum(SITUATION_CODES.work)).min(1),
    commute: z.enum(SITUATION_CODES.commute).nullish(),
    housing: z.enum(["tenant", "owner"]),
    owner: z
      .object({ rentsOut: z.boolean(), renovation: z.boolean(), boughtSold: z.boolean() })
      .default({ rentsOut: false, renovation: false, boughtSold: false }),
    finances: z.array(z.enum(SITUATION_CODES.finance)).default([]),
  })
  .superRefine((v, ctx) => {
    if (v.work.includes("employed") && !v.commute) {
      ctx.addIssue({ code: "custom", path: ["commute"], message: "Tell us how you get to work" });
    }
  });
export type SituationStep = z.infer<typeof situationStepSchema>;

export const consentStepSchema = z.object({
  terms: z.literal(true),
  privacy: z.literal(true),
  smsReminders: z.boolean().default(false),
});

// ── Dossier, files, messages, account ───────────────────────────────────────
export const uploadFieldsSchema = z.object({ checklistItemId: z.uuid() });

export const messageSchema = z.object({ body: z.string().trim().min(1).max(4000) });

export const profileSchema = z
  .object({
    /** Optional contact number, Swiss mobile in any format ("079 123 45 67"); "" or null removes it. */
    phone: z.union([z.literal(""), z.string().trim().min(9).max(20)]).nullish(),
    language: languageSchema.optional(),
  })
  .refine((v) => Object.keys(v).length > 0, "Nothing to update");

export const preferencesSchema = z.object({ smsReminders: z.boolean() });

/** Switch to (or open) a tax year; must be one of the selectable years. */
export const taxYearSchema = z.object({ year: z.number().int() });
export type TaxYearInput = z.infer<typeof taxYearSchema>;
