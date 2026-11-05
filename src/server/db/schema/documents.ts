import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { baseColumns } from "./_columns";
import { checklistItems } from "./checklist";
import { scanStatus } from "./enums";
import { files } from "./files";
import { users } from "./users";

/**
 * One scanned document for a checklist item, made of one or more pages.
 * Once all pages are in, they are merged into a single PDF.
 */
export const documents = pgTable(
  "documents",
  {
    ...baseColumns,
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    checklistItemId: uuid()
      .notNull()
      .references(() => checklistItems.id, { onDelete: "cascade" }),
    /** Set once the pages have been merged. Deleting the PDF keeps the pages. */
    mergedPdfFileId: uuid().references(() => files.id, { onDelete: "set null" }),
    scanStatus: scanStatus().notNull().default("pending"),
  },
  (t) => [
    index("documents_user_id_idx").on(t.userId),
    index("documents_checklist_item_id_idx").on(t.checklistItemId),
    index("documents_merged_pdf_file_id_idx").on(t.mergedPdfFileId),
  ],
);

/** One photographed or imported page of a document. */
export const documentPages = pgTable(
  "document_pages",
  {
    ...baseColumns,
    documentId: uuid()
      .notNull()
      .references(() => documents.id, { onDelete: "cascade" }),
    fileId: uuid()
      .notNull()
      .references(() => files.id, { onDelete: "restrict" }),
    pageNo: integer().notNull(),
  },
  (t) => [
    // Also serves as the index on document_id (leading column).
    uniqueIndex("document_pages_document_page_no_uq").on(t.documentId, t.pageNo),
    index("document_pages_file_id_idx").on(t.fileId),
    check("document_pages_page_no_ck", sql`${t.pageNo} >= 1`),
  ],
);

export type Document = typeof documents.$inferSelect;
export type NewDocument = typeof documents.$inferInsert;
export type DocumentPage = typeof documentPages.$inferSelect;
export type NewDocumentPage = typeof documentPages.$inferInsert;
