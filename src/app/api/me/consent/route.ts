import { authedRoute } from "@/server/auth/route";
import { ok, parseJson } from "@/server/lib/http";
import { consentStepSchema, meService } from "@/server/modules/me";

/** POST /api/me/consent — onboarding step 4 (terms and privacy required, SMS reminders optional). */
export const POST = authedRoute(async (req, _ctx, user) => {
  const input = await parseJson(req, consentStepSchema);
  return ok(await meService().saveConsentStep(user.id, input.smsReminders));
});
