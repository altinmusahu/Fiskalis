import { authedRoute, requestTaxYear } from "@/server/auth/route";
import { ok, parseJson } from "@/server/lib/http";
import { meService, situationStepSchema } from "@/server/modules/me";

/** PUT /api/me/situation — onboarding step 3 (work, commute, housing, finances). */
export const PUT = authedRoute(async (req, _ctx, user) => {
  const input = await parseJson(req, situationStepSchema);
  return ok(await meService().saveSituationStep(user.id, requestTaxYear(req), input));
});
