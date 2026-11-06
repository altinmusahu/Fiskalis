import { authedRoute } from "@/server/auth/route";
import { ok } from "@/server/lib/http";
import { meService } from "@/server/modules/me";

/** GET /api/me — the signed-in user, current dossier, advisor and onboarding progress. */
export const GET = authedRoute(async (_req, _ctx, user) => ok(await meService().overview(user.id)));
