import { clearStaffCookie, revokeSession } from "@/server/auth/session";
import { staffApi } from "@/server/auth/staff-route";
import { noContent } from "@/server/lib/http";
import { audit } from "@/server/modules/admin";

/** POST /api/admin/auth/logout — end this staff session. */
export const POST = staffApi(async (_req, _ctx, viewer, staff) => {
  await revokeSession(staff.sessionId, staff.id);
  await clearStaffCookie();
  await audit({ actorId: staff.id, action: "staff.sign_out", ip: viewer.ip });
  return noContent();
});
