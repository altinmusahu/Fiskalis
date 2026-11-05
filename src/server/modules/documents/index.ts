import "server-only";
import { getDb } from "@/server/db/client";
import type { CrudModule } from "@/server/lib/crud/routes";
import { DocumentsRepository } from "./documents.repository";
import { DocumentsService } from "./documents.service";
import {
  createDocumentSchema,
  documentResponseSchema,
  listDocumentsQuery,
  updateDocumentSchema,
} from "./documents.validation";

/** Composition root: wires the repository into the service. Routes import from here. */
export const documentsModule = {
  service: () => new DocumentsService(new DocumentsRepository(getDb())),
  schemas: {
    create: createDocumentSchema,
    update: updateDocumentSchema,
    list: listDocumentsQuery,
    response: documentResponseSchema,
  },
} satisfies CrudModule;

export { DocumentsRepository, DocumentsService };
export * from "./documents.validation";
