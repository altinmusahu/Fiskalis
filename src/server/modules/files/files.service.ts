import "server-only";
import { randomUUID } from "node:crypto";
import { NotFoundError, PayloadTooLargeError, ValidationError } from "@/server/lib/errors";
import type { Storage } from "@/server/storage/storage";
import { toFileDto } from "./files.dto";
import type { FilesRepository } from "./files.repository";
import type { ListFilesQuery } from "./files.validation";

/**
 * Service: business logic for files. Coordinates the repository (metadata in
 * Postgres) and storage (bytes in the bucket). Knows nothing about HTTP.
 */
export class FilesService {
  constructor(
    private readonly repo: FilesRepository,
    private readonly storage: Storage,
    private readonly maxUploadBytes: number,
  ) {}

  async list({ page, pageSize }: ListFilesQuery) {
    const { items, total } = await this.repo.list({
      limit: pageSize,
      offset: (page - 1) * pageSize,
    });
    return { items: items.map(toFileDto), page, pageSize, total };
  }

  async get(id: string) {
    const row = await this.repo.findById(id);
    if (!row) throw new NotFoundError("File");
    const downloadUrl = await this.storage.getDownloadUrl(row.key, { fileName: row.originalName });
    return { ...toFileDto(row), downloadUrl };
  }

  async upload(file: File) {
    if (file.size === 0) throw new ValidationError("File is empty");
    if (file.size > this.maxUploadBytes) {
      throw new PayloadTooLargeError(`File exceeds ${this.maxUploadBytes / 1024 / 1024} MB limit`);
    }

    const key = `uploads/${new Date().toISOString().slice(0, 10)}/${randomUUID()}`;
    const mimeType = file.type || "application/octet-stream";

    await this.storage.put(key, new Uint8Array(await file.arrayBuffer()), mimeType);
    try {
      const row = await this.repo.create({ key, originalName: file.name, mimeType, size: file.size });
      return toFileDto(row);
    } catch (err) {
      // Don't leave orphaned objects in the bucket if the DB insert fails.
      await this.storage.delete(key).catch(() => {});
      throw err;
    }
  }

  async delete(id: string) {
    const row = await this.repo.deleteById(id);
    if (!row) throw new NotFoundError("File");
    await this.storage.delete(row.key);
  }
}
