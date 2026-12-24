import "server-only";
import { z, type ZodType } from "zod";
import { cancellationRequestSchema } from "@/server/modules/cancellations/cancellations.validation";
import { startPaymentSchema } from "@/server/modules/payments/payments.validation";
import {
  consentStepSchema,
  dossierStepSchema,
  householdStepSchema,
  messageSchema,
  preferencesSchema,
  profileSchema,
  requestCodeSchema,
  situationStepSchema,
  taxYearSchema,
  verifyCodeSchema,
} from "@/server/modules/me/me.validation";

/**
 * OpenAPI paths for the client endpoints (/api/auth/*, /api/me/*) used by the
 * web app and the mobile app. Request bodies come from the same Zod schemas
 * the routes validate with.
 */

type JsonSchema = Record<string, unknown>;

function input(schema: ZodType): JsonSchema {
  const json = z.toJSONSchema(schema, { io: "input", unrepresentable: "any" }) as JsonSchema;
  delete json.$schema;
  return json;
}

const err = (description: string) => ({
  description,
  content: { "application/json": { schema: { $ref: "#/components/schemas/ApiError" } } },
});
const okJson = (description = "OK") => ({ description, content: { "application/json": { schema: { type: "object", properties: { data: {} } } } } });
const body = (schema: ZodType) => ({ required: true, content: { "application/json": { schema: input(schema) } } });
const signedIn = [{ sessionCookie: [] }, { bearerAuth: [] }];
const unauthorized = { "401": err("Not signed in") };
const lang = { name: "lang", in: "query", required: false, schema: { type: "string", enum: ["en", "fr", "de", "it"] }, description: "Label language (defaults to the user's language)" };
const id = { name: "id", in: "path", required: true, schema: { type: "string", format: "uuid" } };
const yearHeader = {
  name: "X-Fiskalis-Year",
  in: "header",
  required: false,
  schema: { type: "integer", example: 2027 },
  description: "Tax year to work on (mobile app). Web uses the `fiskalis_tax_year` cookie set by PUT /api/me/year. Default: the current calendar year.",
};

const me = (summary: string, extra: Record<string, unknown> = {}) => ({
  tags: ["Me"],
  summary,
  security: signedIn,
  ...extra,
  parameters: [yearHeader, ...((extra.parameters as unknown[]) ?? [])],
  responses: { "200": okJson(), ...unauthorized, "400": err("Invalid input"), ...((extra.responses as object) ?? {}) },
});

export const clientPaths = {
  "/api/auth/otp": {
    post: {
      tags: ["Auth"],
      summary: "E-mail a 6-digit login code",
      description:
        "Sent with Resend. Same response whether or not the address has an account. Limits: resend after 30 s, max 5 codes per hour per address, 20 per hour per IP. 503 if e-mail sending is not configured (production without RESEND_API_KEY) or fails.",
      operationId: "auth_otp",
      requestBody: body(requestCodeSchema),
      responses: { "200": okJson("Code sent"), "400": err("Not a valid e-mail address"), "429": err("Too many requests (details.reason, details.retryAfterSeconds)"), "503": err("E-mail not configured or not sent") },
    },
  },
  "/api/auth/verify": {
    post: {
      tags: ["Auth"],
      summary: "Check the e-mailed code and sign in (creates the account on first login)",
      description:
        "Web: sets the httpOnly `fiskalis_session` cookie. Mobile app: send header `X-Fiskalis-Client: app` to receive `token` in the body instead, then use `Authorization: Bearer <token>`. Codes are valid 10 minutes, single use; 5 wrong codes lock the address for 15 minutes.",
      operationId: "auth_verify",
      requestBody: body(verifyCodeSchema),
      parameters: [{ name: "X-Fiskalis-Client", in: "header", required: false, schema: { type: "string", enum: ["app"] } }],
      responses: { "200": okJson("Signed in: { next, isNew, token? }"), "400": err("Wrong or expired code (details.attemptsLeft)"), "429": err("Locked") },
    },
  },
  "/api/auth/logout": { post: { tags: ["Auth"], summary: "End this session", security: signedIn, operationId: "auth_logout", responses: { "204": { description: "Signed out" }, ...unauthorized } } },
  "/api/me": { get: me("Me: user, current dossier, advisor and onboarding progress", { operationId: "me" }) },
  "/api/me/dossier": { put: me("Onboarding step 1: client type, canton, address", { operationId: "me_dossier", requestBody: body(dossierStepSchema) }) },
  "/api/me/household": { put: me("Onboarding step 2: you, civil status, spouse, children", { operationId: "me_household", requestBody: body(householdStepSchema) }) },
  "/api/me/situation": { put: me("Onboarding step 3: work, commute, housing, finances", { operationId: "me_situation", requestBody: body(situationStepSchema) }) },
  "/api/me/consent": { post: me("Onboarding step 4: terms and privacy (required), SMS reminders", { operationId: "me_consent", requestBody: body(consentStepSchema) }) },
  "/api/me/checklist": { get: me("Documents this dossier needs, with their status", { operationId: "me_checklist", parameters: [lang] }) },
  "/api/me/documents": {
    get: me("Everything the client has sent (documents and their pages)", { operationId: "me_documents", parameters: [lang] }),
    post: {
      tags: ["Me"],
      summary: "Upload a document for a checklist item (each file is one page)",
      description: "PDF, JPG, PNG or HEIC; size limit `MAX_UPLOAD_SIZE_MB` per file; up to 30 files.",
      security: signedIn,
      operationId: "me_upload",
      requestBody: {
        required: true,
        content: {
          "multipart/form-data": {
            schema: {
              type: "object",
              required: ["checklistItemId", "files"],
              properties: { checklistItemId: { type: "string", format: "uuid" }, files: { type: "array", items: { type: "string", format: "binary" } } },
            },
          },
        },
      },
      responses: { "201": okJson("Uploaded"), ...unauthorized, "400": err("Wrong file type"), "404": err("Checklist item not found"), "409": err("Already validated / dossier closed"), "413": err("File too large") },
    },
  },
  "/api/me/documents/{id}": {
    parameters: [id],
    delete: { tags: ["Me"], summary: "Delete a document you sent (not once validated)", security: signedIn, operationId: "me_document_delete", responses: { "204": { description: "Deleted" }, ...unauthorized, "404": err("Not found"), "409": err("Validated") } },
  },
  "/api/me/files/{id}": {
    parameters: [id, { name: "download", in: "query", required: false, schema: { type: "string", enum: ["1"] } }],
    get: { tags: ["Me"], summary: "Redirect to a 5-minute link for one of your files", security: signedIn, operationId: "me_file", responses: { "302": { description: "Redirect to the file" }, ...unauthorized, "404": err("Not found") } },
  },
  "/api/me/submit": { post: me("Hand the dossier to the advisor (all documents must be in)", { operationId: "me_submit", responses: { "409": err("Documents missing / already sent") } }) },
  "/api/me/payments": {
    get: me("Your payments for every tax year", { operationId: "me_payments" }),
    post: {
      ...me("Start paying a dossier (returns the open payment if there is one)", { operationId: "me_payment_start", requestBody: body(startPaymentSchema) }),
      responses: { "200": okJson("`checkoutUrl` to open"), ...unauthorized, "404": err("Not your dossier"), "409": err("Nothing to pay, already paid or being confirmed"), "429": err("Too many attempts"), "503": err("Payment is not available") },
    },
  },
  "/api/me/payments/{id}": { get: me("One of your payments with its price lines and refunds", { operationId: "me_payment", parameters: [id], responses: { "404": err("Not found") } }) },
  "/api/me/payments/{id}/receipt": { get: { tags: ["Me"], summary: "PDF receipt of a payment received", security: signedIn, operationId: "me_payment_receipt", parameters: [id, lang], responses: { "200": { description: "The receipt", content: { "application/pdf": {} } }, ...unauthorized, "404": err("No receipt") } } },
  "/api/me/payments/{id}/cancel": { post: me("Cancel an open payment (never the dossier)", { operationId: "me_payment_cancel", parameters: [id], responses: { "404": err("Not found"), "409": err("Being prepared or confirmed") } }) },
  "/api/me/dossiers/{id}/cancellation": {
    get: me("Can this dossier be cancelled, the likely refund and the latest request", { operationId: "me_cancellation", description: "`action`: `immediate`, `request`, `contact_advisor` or `none`. `likelyRefund`: `nothing_paid`, `full`, `staff_decides` or `none`.", parameters: [id], responses: { "404": err("Not your dossier") } }),
    post: me("Cancel an unpaid draft, or send a cancellation request", { operationId: "me_cancellation_request", parameters: [id], requestBody: body(cancellationRequestSchema), responses: { "404": err("Not your dossier"), "409": err("Already requested, cancelled or completed, or a payment is being confirmed"), "429": err("Too many attempts") } }),
    delete: me("Withdraw the open cancellation request", { operationId: "me_cancellation_withdraw", parameters: [id], responses: { "404": err("Not your dossier"), "409": err("Already decided") } }),
  },
  "/api/me/dossiers/{id}/restart": { post: { ...me("Start a new dossier for the year of a cancelled one", { operationId: "me_dossier_restart", parameters: [id] }), responses: { "201": okJson("New draft; continue with onboarding"), ...unauthorized, "404": err("Not your dossier"), "409": err("A dossier for this year exists") } } },
  "/api/me/messages": {
    get: me("Conversation with the advisor (marks their messages as read)", { operationId: "me_messages" }),
    post: { ...me("Write to the advisor", { operationId: "me_message_send", requestBody: body(messageSchema) }), responses: { "201": okJson("Sent"), ...unauthorized } },
  },
  "/api/me/year": {
    get: me("Selected tax year, your dossiers by year and the years you can open", { operationId: "me_year" }),
    put: me("Switch tax year (existing dossier or a new one, created by onboarding step 1)", {
      operationId: "me_year_set",
      description: "Allowed: from 2027 up to next calendar year. Web: remembered in the `fiskalis_tax_year` cookie. App: keep the year and send `X-Fiskalis-Year`. Returns `next`: `/dossier` or `/onboarding`.",
      requestBody: body(taxYearSchema),
    }),
  },
  "/api/me/profile": { patch: me("Update language and/or the optional mobile number", { operationId: "me_profile", requestBody: body(profileSchema) }) },
  "/api/me/preferences": { put: { ...me("SMS reminders on/off", { operationId: "me_preferences", requestBody: body(preferencesSchema) }), responses: { "204": { description: "Saved" }, ...unauthorized } } },
  "/api/me/sessions/{id}": {
    parameters: [id],
    delete: { tags: ["Me"], summary: "Sign out one of your devices", security: signedIn, operationId: "me_session_delete", responses: { "204": { description: "Signed out" }, ...unauthorized } },
  },
  "/api/me/export": { get: { tags: ["Me"], summary: "All your data as a JSON file (nLPD)", security: signedIn, operationId: "me_export", responses: { "200": { description: "JSON attachment" }, ...unauthorized } } },
};

export const securitySchemes = {
  sessionCookie: { type: "apiKey", in: "cookie", name: "fiskalis_session", description: "Set by POST /api/auth/verify on the web" },
  bearerAuth: { type: "http", scheme: "bearer", description: "Token from POST /api/auth/verify with `X-Fiskalis-Client: app`" },
};
