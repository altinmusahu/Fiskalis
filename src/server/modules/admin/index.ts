import "server-only";
import { getDb } from "@/server/db/client";
import { filesService } from "@/server/modules/files";
import { meService } from "@/server/modules/me";
import { getStorage } from "@/server/storage/storage";
import { AdminRepository } from "./admin.repository";
import { AdminService } from "./admin.service";

/** Composition root for the admin panel. */
export const adminService = () => new AdminService(new AdminRepository(getDb()), meService, filesService, getStorage);

export { AdminRepository, AdminService };
export { DOSSIER_STATUSES, type Viewer } from "./admin.service";
export type { DossierFilters, PaymentFilter } from "./admin.repository";
export { csvResponse } from "./csv";
export { audit } from "./audit";
export * from "./admin.validation";
