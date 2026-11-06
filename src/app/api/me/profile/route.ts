import { authedRoute } from "@/server/auth/route";
import { ok, parseJson } from "@/server/lib/http";
import { meService, profileSchema } from "@/server/modules/me";

/** PATCH /api/me/profile — e-mail (optional) and language. */
export const PATCH = authedRoute(async (req, _ctx, user) => {
  const input = await parseJson(req, profileSchema);
  return ok(await meService().updateProfile(user.id, input));
});
