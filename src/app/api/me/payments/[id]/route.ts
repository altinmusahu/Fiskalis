import { z } from "zod";
import { authedRoute } from "@/server/auth/route";
import { ok, parseParams } from "@/server/lib/http";
import { paymentsService } from "@/server/modules/payments";

type Ctx = { params: Promise<{ id: string }> };

/** GET /api/me/payments/{id} — status, price lines and refunds of one of your payments. */
export const GET = authedRoute<Ctx>(async (_req, ctx, user) => {
  const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
  return ok(await paymentsService().view(user.id, id), { headers: { "Cache-Control": "no-store" } });
});
