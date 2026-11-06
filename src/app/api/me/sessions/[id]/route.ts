import { z } from "zod";
import { authedRoute } from "@/server/auth/route";
import { revokeSession } from "@/server/auth/session";
import { noContent, parseParams } from "@/server/lib/http";

type Ctx = RouteContext<"/api/me/sessions/[id]">;

/** DELETE /api/me/sessions/:id — sign out one of your devices. */
export const DELETE = authedRoute<Ctx>(async (_req, ctx, user) => {
  const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
  await revokeSession(id, user.id);
  return noContent();
});
