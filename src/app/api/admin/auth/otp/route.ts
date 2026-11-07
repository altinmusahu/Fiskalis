import { requestStaffCode } from "@/server/auth/staff-auth";
import { adminHostRoute } from "@/server/auth/staff-route";
import { ok, parseJson } from "@/server/lib/http";
import { staffEmailSchema } from "@/server/modules/admin";

/** POST /api/admin/auth/otp — e-mail a sign-in code (only staff accounts receive one; same answer for everyone). */
export const POST = adminHostRoute(async (req, _ctx, info) => {
  const { email } = await parseJson(req, staffEmailSchema);
  return ok(await requestStaffCode(email, info.ip));
});
