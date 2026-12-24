import { pgEnum } from "drizzle-orm/pg-core";

// ── Accounts & auth ─────────────────────────────────────────────────────────
export const userRole = pgEnum("user_role", ["client", "advisor", "admin"]);
/** Client sessions (website / app) and staff sessions (admin panel) never mix. */
export const sessionScope = pgEnum("session_scope", ["client", "staff"]);
export const otpChannel = pgEnum("otp_channel", ["sms", "voice", "email"]);

// ── Household ───────────────────────────────────────────────────────────────
export const personRelationship = pgEnum("person_relationship", [
  "self",
  "spouse",
  "registered_partner",
  "child",
  "other_dependent",
]);
export const school = pgEnum("school", [
  "preschool",
  "compulsory",
  "apprenticeship",
  "higher",
  "none",
]);
export const custody = pgEnum("custody", ["me", "shared", "other"]);

// ── Dossier (the client's yearly file) ──────────────────────────────────────
export const clientType = pgEnum("client_type", ["new", "returning"]);
export const civilStatus = pgEnum("civil_status", [
  "single",
  "married",
  "separated",
  "widowed",
  "cohabiting",
]);
export const livesAlone = pgEnum("lives_alone", ["alone", "couple"]);
export const dossierStatus = pgEnum("dossier_status", [
  "draft",
  "submitted",
  "in_progress",
  "completed",
  "cancelled",
]);
export const situationCategory = pgEnum("situation_category", [
  "work",
  "commute",
  "housing",
  "finance",
]);

// ── Documents ───────────────────────────────────────────────────────────────
export const checklistItemStatus = pgEnum("checklist_item_status", [
  "missing",
  "sent",
  "validated",
  "redo",
  /** Set by the advisor: the document isn't needed for this tax year. */
  "not_needed",
]);
export const scanStatus = pgEnum("scan_status", ["pending", "clean", "infected", "failed"]);

// ── Payments & signatures ───────────────────────────────────────────────────
export const paymentMethod = pgEnum("payment_method", ["card", "twint", "invoice"]);
export const paymentStatus = pgEnum("payment_status", [
  "pending",
  "paid",
  "failed",
  "refunded",
  "cancelled",
  "expired",
  "partially_refunded",
  "disputed",
  "charged_back",
]);
export const priceItemKind = pgEnum("price_item_kind", ["base", "addon", "discount", "adjustment"]);
export const refundStatus = pgEnum("refund_status", ["pending", "succeeded", "failed"]);
export const cancellationStatus = pgEnum("cancellation_status", [
  "requested",
  "approved",
  "declined",
  "withdrawn",
]);
export const signaturePurpose = pgEnum("signature_purpose", ["mandate", "tax_return", "other"]);
export const signatureStatus = pgEnum("signature_status", ["sent", "signed", "declined", "expired"]);
