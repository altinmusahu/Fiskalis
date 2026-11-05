import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";
import { documents } from "@/server/db/schema";
import { pageQuery, systemColumns } from "@/server/lib/validation";

// A document belongs to one checklist item. Pages live in document_pages;
// mergedPdfFileId is set once the pages have been merged into one PDF.
const base = createInsertSchema(documents, {
  userId: z.uuid(),
  checklistItemId: z.uuid(),
  mergedPdfFileId: z.uuid().nullish(),
}).omit(systemColumns);

export const createDocumentSchema = base;
// A document can't move to another user or checklist item.
export const updateDocumentSchema = base.omit({ userId: true, checklistItemId: true }).partial();
export const listDocumentsQuery = pageQuery.extend({
  userId: z.uuid().optional(),
  checklistItemId: z.uuid().optional(),
  scanStatus: base.shape.scanStatus.unwrap().optional(),
});

/** Response shape (a full row), used for the OpenAPI docs. */
export const documentResponseSchema = createSelectSchema(documents);
