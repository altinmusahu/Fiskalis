import { authedRoute, requestTaxYear } from "@/server/auth/route";
import { ok, parseJson } from "@/server/lib/http";
import { dossierStepSchema, meService } from "@/server/modules/me";

/** PUT /api/me/dossier — onboarding step 1 (client type, canton, address). Returns the checklist count. */
export const PUT = authedRoute(async (req, _ctx, user) => {
  const input = await parseJson(req, dossierStepSchema);
  return ok(await meService().saveDossierStep(user.id, requestTaxYear(req), input));
});
