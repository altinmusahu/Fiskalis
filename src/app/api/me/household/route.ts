import { authedRoute, requestTaxYear } from "@/server/auth/route";
import { ok, parseJson } from "@/server/lib/http";
import { householdStepSchema, meService } from "@/server/modules/me";

/** PUT /api/me/household — onboarding step 2 (you, civil status, spouse, children). */
export const PUT = authedRoute(async (req, _ctx, user) => {
  const input = await parseJson(req, householdStepSchema);
  return ok(await meService().saveHouseholdStep(user.id, requestTaxYear(req), input));
});
