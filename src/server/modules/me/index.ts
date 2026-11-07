import "server-only";
import { env } from "@/server/config/env";
import { getDb } from "@/server/db/client";
import { filesService } from "@/server/modules/files";
import { getStorage } from "@/server/storage/storage";
import { MeRepository } from "./me.repository";
import { MeService } from "./me.service";
import { UploadsService } from "./uploads.service";

/** Composition root for the signed-in client's features. */
export const meService = () => new MeService(new MeRepository(getDb()));

export const uploadsService = () =>
  new UploadsService(new MeRepository(getDb()), filesService(), getStorage(), env().MAX_UPLOAD_SIZE_MB * 1024 * 1024);

export { MeRepository, MeService, UploadsService };
export type { ChecklistItemView, ChecklistStatus } from "./me.service";
export { currentTaxYear, FIRST_TAX_YEAR, parseTaxYear, selectableTaxYears, TAX_YEAR_COOKIE, TAX_YEAR_HEADER } from "./labels";
export * from "./me.validation";
