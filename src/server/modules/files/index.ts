import "server-only";
import { env } from "@/server/config/env";
import { getDb } from "@/server/db/client";
import { getStorage } from "@/server/storage/storage";
import { FilesRepository } from "./files.repository";
import { FilesService } from "./files.service";

/** Composition root for the module: wires concrete dependencies. Routes import from here. */
export function filesService() {
  return new FilesService(
    new FilesRepository(getDb()),
    getStorage(),
    env().MAX_UPLOAD_SIZE_MB * 1024 * 1024,
  );
}

export * from "./files.validation";
export type { FileDto } from "./files.dto";
