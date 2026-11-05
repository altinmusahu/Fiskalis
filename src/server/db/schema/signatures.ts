import { index, pgTable, text, uuid } from "drizzle-orm/pg-core";
import { baseColumns, tstz } from "./_columns";
import { dossiers } from "./dossiers";
import { signaturePurpose, signatureStatus } from "./enums";
import { files } from "./files";
import { persons } from "./persons";

/** An e-signature request (mandate, tax return, …) sent to a person. */
export const signatureRequests = pgTable(
  "signature_requests",
  {
    ...baseColumns,
    dossierId: uuid()
      .notNull()
      .references(() => dossiers.id, { onDelete: "restrict" }),
    personId: uuid()
      .notNull()
      .references(() => persons.id, { onDelete: "restrict" }),
    purpose: signaturePurpose().notNull(),
    provider: text(),
    providerReference: text(),
    unsignedFileId: uuid().references(() => files.id, { onDelete: "restrict" }),
    signedFileId: uuid().references(() => files.id, { onDelete: "restrict" }),
    status: signatureStatus().notNull().default("sent"),
    signedAt: tstz(),
  },
  (t) => [
    index("signature_requests_dossier_id_idx").on(t.dossierId),
    index("signature_requests_person_id_idx").on(t.personId),
    index("signature_requests_unsigned_file_id_idx").on(t.unsignedFileId),
    index("signature_requests_signed_file_id_idx").on(t.signedFileId),
  ],
);

export type SignatureRequest = typeof signatureRequests.$inferSelect;
export type NewSignatureRequest = typeof signatureRequests.$inferInsert;
