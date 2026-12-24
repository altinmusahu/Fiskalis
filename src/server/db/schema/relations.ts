import { relations } from "drizzle-orm";
import { consents, userSessions } from "./auth";
import { cancellationRequests } from "./cancellations";
import { cantons } from "./cantons";
import { checklistItems, documentRules, documentTypes } from "./checklist";
import { documentPages, documents } from "./documents";
import { dossiers, situations } from "./dossiers";
import { files } from "./files";
import { accessLogs, messages } from "./messages";
import { paymentEvents, payments, refunds } from "./payments";
import { persons } from "./persons";
import { dossierPriceItems } from "./price-items";
import { pricePlans } from "./price-plans";
import { signatureRequests } from "./signatures";
import { users } from "./users";

/** Relations for Drizzle's relational query API (`db.query.dossiers.findMany({ with: … })`). */

export const usersRelations = relations(users, ({ many }) => ({
  sessions: many(userSessions),
  consents: many(consents),
  persons: many(persons),
  dossiers: many(dossiers, { relationName: "dossier_client" }),
  advisedDossiers: many(dossiers, { relationName: "dossier_advisor" }),
  documents: many(documents),
  messages: many(messages),
  accessLogs: many(accessLogs),
}));

export const userSessionsRelations = relations(userSessions, ({ one }) => ({
  user: one(users, { fields: [userSessions.userId], references: [users.id] }),
}));

export const consentsRelations = relations(consents, ({ one }) => ({
  user: one(users, { fields: [consents.userId], references: [users.id] }),
}));

export const personsRelations = relations(persons, ({ one, many }) => ({
  user: one(users, { fields: [persons.userId], references: [users.id] }),
  situations: many(situations),
  checklistItems: many(checklistItems),
  signatureRequests: many(signatureRequests),
}));

export const cantonsRelations = relations(cantons, ({ many }) => ({
  dossiers: many(dossiers),
  documentRules: many(documentRules),
}));

export const pricePlansRelations = relations(pricePlans, ({ many }) => ({
  dossiers: many(dossiers),
}));

export const dossiersRelations = relations(dossiers, ({ one, many }) => ({
  client: one(users, {
    fields: [dossiers.clientId],
    references: [users.id],
    relationName: "dossier_client",
  }),
  advisor: one(users, {
    fields: [dossiers.advisorId],
    references: [users.id],
    relationName: "dossier_advisor",
  }),
  canton: one(cantons, { fields: [dossiers.cantonId], references: [cantons.id] }),
  pricePlan: one(pricePlans, { fields: [dossiers.pricePlanId], references: [pricePlans.id] }),
  situations: many(situations),
  checklistItems: many(checklistItems),
  messages: many(messages),
  accessLogs: many(accessLogs),
  priceItems: many(dossierPriceItems),
  payments: many(payments),
  cancellationRequests: many(cancellationRequests),
  signatureRequests: many(signatureRequests),
}));

export const situationsRelations = relations(situations, ({ one }) => ({
  dossier: one(dossiers, { fields: [situations.dossierId], references: [dossiers.id] }),
  person: one(persons, { fields: [situations.personId], references: [persons.id] }),
}));

export const documentTypesRelations = relations(documentTypes, ({ many }) => ({
  rules: many(documentRules),
  checklistItems: many(checklistItems),
}));

export const documentRulesRelations = relations(documentRules, ({ one }) => ({
  documentType: one(documentTypes, {
    fields: [documentRules.documentTypeId],
    references: [documentTypes.id],
  }),
  canton: one(cantons, { fields: [documentRules.cantonId], references: [cantons.id] }),
}));

export const checklistItemsRelations = relations(checklistItems, ({ one, many }) => ({
  dossier: one(dossiers, { fields: [checklistItems.dossierId], references: [dossiers.id] }),
  documentType: one(documentTypes, {
    fields: [checklistItems.documentTypeId],
    references: [documentTypes.id],
  }),
  person: one(persons, { fields: [checklistItems.personId], references: [persons.id] }),
  documents: many(documents),
}));

export const filesRelations = relations(files, ({ many }) => ({
  mergedDocuments: many(documents),
  pages: many(documentPages),
  unsignedSignatureRequests: many(signatureRequests, { relationName: "signature_unsigned_file" }),
  signedSignatureRequests: many(signatureRequests, { relationName: "signature_signed_file" }),
}));

export const documentsRelations = relations(documents, ({ one, many }) => ({
  user: one(users, { fields: [documents.userId], references: [users.id] }),
  checklistItem: one(checklistItems, {
    fields: [documents.checklistItemId],
    references: [checklistItems.id],
  }),
  mergedPdf: one(files, { fields: [documents.mergedPdfFileId], references: [files.id] }),
  pages: many(documentPages),
}));

export const documentPagesRelations = relations(documentPages, ({ one }) => ({
  document: one(documents, { fields: [documentPages.documentId], references: [documents.id] }),
  file: one(files, { fields: [documentPages.fileId], references: [files.id] }),
}));

export const messagesRelations = relations(messages, ({ one }) => ({
  dossier: one(dossiers, { fields: [messages.dossierId], references: [dossiers.id] }),
  sender: one(users, { fields: [messages.senderId], references: [users.id] }),
}));

export const accessLogsRelations = relations(accessLogs, ({ one }) => ({
  actor: one(users, { fields: [accessLogs.actorId], references: [users.id] }),
  dossier: one(dossiers, { fields: [accessLogs.dossierId], references: [dossiers.id] }),
}));

export const paymentsRelations = relations(payments, ({ one, many }) => ({
  dossier: one(dossiers, { fields: [payments.dossierId], references: [dossiers.id] }),
  refunds: many(refunds),
  events: many(paymentEvents),
}));

export const refundsRelations = relations(refunds, ({ one }) => ({
  payment: one(payments, { fields: [refunds.paymentId], references: [payments.id] }),
}));

export const paymentEventsRelations = relations(paymentEvents, ({ one }) => ({
  payment: one(payments, { fields: [paymentEvents.paymentId], references: [payments.id] }),
}));

export const dossierPriceItemsRelations = relations(dossierPriceItems, ({ one }) => ({
  dossier: one(dossiers, { fields: [dossierPriceItems.dossierId], references: [dossiers.id] }),
  pricePlan: one(pricePlans, { fields: [dossierPriceItems.pricePlanId], references: [pricePlans.id] }),
}));

export const cancellationRequestsRelations = relations(cancellationRequests, ({ one }) => ({
  dossier: one(dossiers, { fields: [cancellationRequests.dossierId], references: [dossiers.id] }),
}));

export const signatureRequestsRelations = relations(signatureRequests, ({ one }) => ({
  dossier: one(dossiers, { fields: [signatureRequests.dossierId], references: [dossiers.id] }),
  person: one(persons, { fields: [signatureRequests.personId], references: [persons.id] }),
  unsignedFile: one(files, {
    fields: [signatureRequests.unsignedFileId],
    references: [files.id],
    relationName: "signature_unsigned_file",
  }),
  signedFile: one(files, {
    fields: [signatureRequests.signedFileId],
    references: [files.id],
    relationName: "signature_signed_file",
  }),
}));
