import { authedRoute, requestTaxYear } from "@/server/auth/route";
import { created, ok, parseJson } from "@/server/lib/http";
import { meService, messageSchema } from "@/server/modules/me";

/** GET /api/me/messages — conversation with the advisor (marks their messages as read). */
export const GET = authedRoute(async (req, _ctx, user) => ok(await meService().messages(user.id, requestTaxYear(req))));

/** POST /api/me/messages — write to the advisor. */
export const POST = authedRoute(async (req, _ctx, user) => {
  const { body } = await parseJson(req, messageSchema);
  return created(await meService().sendMessage(user.id, requestTaxYear(req), body));
});
