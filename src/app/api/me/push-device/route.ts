import { z } from "zod";
import { authedRoute } from "@/server/auth/route";
import { ForbiddenError } from "@/server/lib/errors";
import { noContent, parseJson } from "@/server/lib/http";
import { registerPushDevice, requireNotificationClient, unregisterPushDevice } from "@/server/modules/notifications/notifications.service";

const deviceInput = z.object({
  token: z.string().max(255).regex(/^(?:Expo|Exponent)PushToken\[[A-Za-z0-9_\-]+\]$/),
  platform: z.enum(["android", "ios"]),
});

function requireMobileBearer(request: Request) {
  if (!request.headers.get("authorization")?.startsWith("Bearer ")) throw new ForbiddenError();
}

/** One token per signed-in mobile session; registering the same token is safe to repeat. */
export const PUT = authedRoute(async (req, _ctx, user) => {
  requireMobileBearer(req);
  requireNotificationClient(user);
  const { token, platform } = await parseJson(req, deviceInput);
  await registerPushDevice(user, token, platform);
  return noContent();
});

export const DELETE = authedRoute(async (req, _ctx, user) => {
  requireMobileBearer(req);
  requireNotificationClient(user);
  await unregisterPushDevice(user);
  return noContent();
});
