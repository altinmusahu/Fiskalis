import { authedRoute } from "@/server/auth/route";
import { noContent, parseJson } from "@/server/lib/http";
import { meService, preferencesSchema } from "@/server/modules/me";

/** PUT /api/me/preferences — SMS reminders on/off (recorded as a consent). */
export const PUT = authedRoute(async (req, _ctx, user) => {
  const { smsReminders } = await parseJson(req, preferencesSchema);
  await meService().setSmsReminders(user.id, smsReminders);
  return noContent();
});
