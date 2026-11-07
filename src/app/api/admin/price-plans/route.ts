import { staffApi } from "@/server/auth/staff-route";
import { created, parseJson } from "@/server/lib/http";
import { adminService, newPricePlanSchema } from "@/server/modules/admin";

/** POST /api/admin/price-plans — new price plan. */
export const POST = staffApi(async (req, _ctx, viewer) => created(await adminService().createPricePlan(viewer, await parseJson(req, newPricePlanSchema))), { admin: true });
