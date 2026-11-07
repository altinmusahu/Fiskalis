import { staffApi } from "@/server/auth/staff-route";
import { created, parseJson } from "@/server/lib/http";
import { adminService, newStaffSchema } from "@/server/modules/admin";

/** POST /api/admin/users — add an advisor or admin (they set up 2FA on their first sign-in). */
export const POST = staffApi(async (req, _ctx, viewer) => created(await adminService().addStaff(viewer, await parseJson(req, newStaffSchema))), { admin: true });
