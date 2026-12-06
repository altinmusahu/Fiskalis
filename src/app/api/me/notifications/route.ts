import { z } from "zod";
import { authedRoute } from "@/server/auth/route";
import { ok, parseQuery } from "@/server/lib/http";
import { notificationFeed, requireNotificationClient } from "@/server/modules/notifications/notifications.service";

export const GET = authedRoute(async (req, _ctx, user) => {
  requireNotificationClient(user);
  const { before } = parseQuery(req, z.object({ before: z.uuid().optional() }));
  return ok(await notificationFeed(user, before), { headers: { "Cache-Control": "private, no-store" } });
});
