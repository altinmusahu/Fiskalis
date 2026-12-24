import "server-only";
import type { Language } from "@/server/db/schema";
import { ConflictError, NotFoundError, PayloadTooLargeError, ValidationError } from "@/server/lib/errors";
import type { Storage } from "@/server/storage/storage";
import type { FilesService } from "@/server/modules/files/files.service";
import { documentLabel } from "./labels";
import type { MeRepository } from "./me.repository";

/** Accepted uploads (registration brief §8): JPG, PNG, HEIC, PDF. */
const ALLOWED = new Map([
  ["application/pdf", "pdf"],
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/heic", "heic"],
  ["image/heif", "heic"],
]);
const EXT_TO_MIME: Record<string, string> = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", heic: "image/heic", heif: "image/heif" };
const MAX_PAGES = 30;

/** Browsers sometimes send HEIC (and others) without a type: fall back to the extension. */
function effectiveMime(file: File): string | undefined {
  if (ALLOWED.has(file.type)) return file.type;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  return EXT_TO_MIME[ext];
}

/**
 * Client uploads from the web (laptop) or the app: each uploaded file is one
 * page of a document attached to a checklist item.
 */
export class UploadsService {
  constructor(
    private readonly repo: MeRepository,
    private readonly files: FilesService,
    private readonly storage: Storage,
    private readonly maxBytes: number,
  ) {}

  async upload(userId: string, checklistItemId: string, uploads: File[]) {
    const owned = await this.repo.findOwnChecklistItem(userId, checklistItemId);
    if (!owned) throw new NotFoundError("Checklist item");
    if (["completed", "cancelled"].includes(owned.dossierStatus)) throw new ConflictError("This dossier is closed");
    if (owned.item.status === "validated") throw new ConflictError("Your advisor already validated this document");

    if (uploads.length === 0) throw new ValidationError("Choose at least one file");
    if (uploads.length > MAX_PAGES) throw new ValidationError(`At most ${MAX_PAGES} files at once`);
    for (const f of uploads) {
      if (!effectiveMime(f)) {
        throw new ValidationError(`“${f.name}” is not a PDF, JPG, PNG or HEIC file`, { reason: "type", file: f.name });
      }
      if (f.size > this.maxBytes) {
        throw new PayloadTooLargeError(`“${f.name}” is larger than ${Math.round(this.maxBytes / 1024 / 1024)} MB`);
      }
    }

    const stored: string[] = [];
    try {
      for (const f of uploads) {
        const typed = f.type === effectiveMime(f) ? f : new File([f], f.name, { type: effectiveMime(f) });
        stored.push((await this.files.upload(typed)).id);
      }
      const doc = await this.repo.createDocument(userId, checklistItemId, stored);
      await this.repo.setChecklistStatus(checklistItemId, "sent");
      await this.repo.log(userId, owned.dossierId, "document.upload");
      return { documentId: doc.id, pages: stored.length };
    } catch (err) {
      // Don't leave orphaned objects in the bucket.
      await Promise.all(stored.map((id) => this.files.delete(id).catch(() => {})));
      throw err;
    }
  }

  async deleteDocument(userId: string, documentId: string) {
    const doc = await this.repo.findOwnDocument(userId, documentId);
    if (!doc) throw new NotFoundError("Document");
    const owned = await this.repo.findOwnChecklistItem(userId, doc.checklistItemId);
    if (owned?.dossierStatus === "cancelled") throw new ConflictError("This dossier is cancelled");
    if (owned?.item.status === "validated") throw new ConflictError("Validated documents can’t be deleted");

    const pages = await this.repo.listPageFileIds(documentId);
    await this.repo.deleteDocument(documentId); // cascades to document_pages
    await Promise.all(pages.map((p) => this.files.delete(p.fileId).catch(() => {})));
    if (owned && (await this.repo.countDocumentsForItem(doc.checklistItemId)) === 0) {
      await this.repo.setChecklistStatus(doc.checklistItemId, "missing");
    }
    await this.repo.log(userId, owned?.dossierId ?? null, "document.delete");
  }

  /** The client's documents, newest first, grouped by tax year. */
  async listFiles(userId: string, language: Language) {
    const [rows, persons] = await Promise.all([this.repo.listOwnDocuments(userId), this.repo.listPersons(userId)]);
    const names = new Map(persons.map((p) => [p.id, p.firstName]));
    const docs = new Map<string, {
      id: string; label: string; personName: string | null; status: string; createdAt: string; taxYear: number;
      checklistItemId: string; pages: { fileId: string; name: string; mimeType: string; size: number }[];
    }>();
    for (const r of rows) {
      let d = docs.get(r.id);
      if (!d) {
        const personName = r.personId ? (names.get(r.personId) ?? null) : null;
        d = {
          id: r.id,
          label: documentLabel(r, language, personName),
          personName,
          status: r.itemStatus,
          createdAt: r.createdAt.toISOString(),
          taxYear: r.taxYear,
          checklistItemId: r.checklistItemId,
          pages: [],
        };
        docs.set(r.id, d);
      }
      d.pages.push({ fileId: r.fileId, name: r.fileName, mimeType: r.mimeType, size: r.size });
    }
    return [...docs.values()];
  }

  /** Short-lived link to one of the client's own files (inline view or download). */
  async fileUrl(userId: string, fileId: string, download: boolean) {
    const file = await this.repo.findOwnFile(userId, fileId);
    if (!file) throw new NotFoundError("File");
    return this.storage.getDownloadUrl(file.key, download ? { fileName: file.originalName } : {});
  }
}
