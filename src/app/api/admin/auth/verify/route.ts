import { verifyStaffEmailCode } from "@/server/auth/staff-auth";
import { adminHostRoute } from "@/server/auth/staff-route";
import { ok, parseJson } from "@/server/lib/http";
import { staffCodeSchema } from "@/server/modules/admin";

/** POST /api/admin/auth/verify — check the e-mailed code; next step is the authenticator app (or setting it up). */
export const POST = adminHostRoute(async (req, _ctx, info) => {
  const { email, code } = await parseJson(req, staffCodeSchema);
  return ok(await verifyStaffEmailCode(email, code, info.ip));
});
