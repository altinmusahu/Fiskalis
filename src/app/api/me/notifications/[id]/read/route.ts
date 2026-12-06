import { z } from "zod";
import { authedRoute } from "@/server/auth/route";
import { ok, parseParams } from "@/server/lib/http";
import { readNotification, requireNotificationClient } from "@/server/modules/notifications/notifications.service";

type Context = { params: Promise<{ id: string }> };

export const PATCH = authedRoute<Context>(async (_req, ctx, user) => {
  requireNotificationClient(user);
  const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
  return ok(await readNotification(user, id), { headers: { "Cache-Control": "private, no-store" } });
});
