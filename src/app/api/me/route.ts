import { authedRoute, requestTaxYear } from "@/server/auth/route";
import { ok } from "@/server/lib/http";
import { meService } from "@/server/modules/me";

/** GET /api/me — the signed-in user, dossier of the selected tax year, advisor and onboarding progress. */
export const GET = authedRoute(async (req, _ctx, user) => ok(await meService().overview(user.id, requestTaxYear(req))));
