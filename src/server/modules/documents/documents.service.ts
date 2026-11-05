import "server-only";
import type { documents } from "@/server/db/schema";
import { CrudService } from "@/server/lib/crud/base.service";
import type { DocumentsRepository } from "./documents.repository";

/**
 * Deleting a document cascades to its document_pages rows. The page files and
 * the merged PDF stay in `files` and the bucket (document_pages.file_id is
 * ON DELETE RESTRICT); cleaning them up is not implemented yet.
 */
export class DocumentsService extends CrudService<typeof documents> {
  constructor(repo: DocumentsRepository) {
    super(repo, "Document");
  }
}
