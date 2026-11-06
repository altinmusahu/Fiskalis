import { authedRoute } from "@/server/auth/route";
import { clearSessionCookie, revokeSession } from "@/server/auth/session";
import { noContent } from "@/server/lib/http";

/** POST /api/auth/logout — end this session. */
export const POST = authedRoute(async (_req, _ctx, user) => {
  await revokeSession(user.sessionId, user.id);
  await clearSessionCookie();
  return noContent();
});
