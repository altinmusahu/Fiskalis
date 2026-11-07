import { describeDevice, setStaffCookie } from "@/server/auth/session";
import { verifyStaffTotp } from "@/server/auth/staff-auth";
import { adminHostRoute } from "@/server/auth/staff-route";
import { ok, parseJson } from "@/server/lib/http";
import { totpSchema } from "@/server/modules/admin";

/** POST /api/admin/auth/totp — authenticator code; on success the staff session cookie is set. */
export const POST = adminHostRoute(async (req, _ctx, info) => {
  const { code } = await parseJson(req, totpSchema);
  const session = await verifyStaffTotp(code, info.ip, describeDevice(info.userAgent));
  await setStaffCookie(session.token, session.expiresAt);
  return ok({ next: "/" });
});
