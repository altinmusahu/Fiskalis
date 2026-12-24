import { z } from "zod";
import { clientIp } from "@/server/auth/rate-limit";
import { authedRoute } from "@/server/auth/route";
import { ok, parseParams } from "@/server/lib/http";
import { paymentsService } from "@/server/modules/payments";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/me/payments/{id}/cancel — close an open payment. The dossier isn't cancelled. */
export const POST = authedRoute<Ctx>(async (req, ctx, user) => {
  const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
  return ok(await paymentsService().cancelOwn({ id: user.id, ip: clientIp(req) }, id));
});
