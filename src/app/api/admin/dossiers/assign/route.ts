import { staffApi } from "@/server/auth/staff-route";
import { ok } from "@/server/lib/http";
import { adminService } from "@/server/modules/admin";

/** POST /api/admin/dossiers/assign — give every unassigned open dossier to the least busy advisor. */
export const POST = staffApi(async (_req, _ctx, viewer) => ok(await adminService().assignUnassigned(viewer)), { admin: true });
