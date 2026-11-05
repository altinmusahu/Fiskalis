import type { FileRow } from "@/server/db/schema";

/** Response shape sent to clients — keeps internal fields (e.g. the storage key) out of the API. */
export type FileDto = {
  id: string;
  name: string;
  mimeType: string;
  size: number;
  createdAt: string;
};

export const toFileDto = (row: FileRow): FileDto => ({
  id: row.id,
  name: row.originalName,
  mimeType: row.mimeType,
  size: row.size,
  createdAt: row.createdAt.toISOString(),
});
