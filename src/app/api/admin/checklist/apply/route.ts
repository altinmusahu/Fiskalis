import { staffApi } from "@/server/auth/staff-route";
import { ok } from "@/server/lib/http";
import { adminService } from "@/server/modules/admin";

/** POST /api/admin/checklist/apply — re-run the rules on every open dossier. */
export const POST = staffApi(async (_req, _ctx, viewer) => ok(await adminService().applyRules(viewer)), { admin: true });
