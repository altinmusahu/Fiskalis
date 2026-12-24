import { z } from "zod";
import { clientIp, rateLimit } from "@/server/auth/rate-limit";
import { authedRoute } from "@/server/auth/route";
import { TooManyRequestsError } from "@/server/lib/errors";
import { ok, parseJson, parseParams } from "@/server/lib/http";
import { cancellationRequestSchema, cancellationsService } from "@/server/modules/cancellations";

type Ctx = { params: Promise<{ id: string }> };
const dossierId = async (ctx: Ctx) => parseParams(await ctx.params, z.object({ id: z.uuid() })).id;

/** GET — can this dossier be cancelled, the likely refund and the latest request. */
export const GET = authedRoute<Ctx>(async (_req, ctx, user) => ok(await cancellationsService().overview(user.id, await dossierId(ctx))));

/** POST — cancel an unpaid draft, or send a cancellation request. */
export const POST = authedRoute<Ctx>(async (req, ctx, user) => {
  const id = await dossierId(ctx);
  const { reason } = await parseJson(req, cancellationRequestSchema);
  if (!rateLimit(`cancellation:${user.id}`, 10, 3600_000)) throw new TooManyRequestsError();
  return ok(await cancellationsService().request({ id: user.id, ip: clientIp(req) }, id, reason || null));
});

/** DELETE — withdraw the open request. */
export const DELETE = authedRoute<Ctx>(async (req, ctx, user) => ok(await cancellationsService().withdraw({ id: user.id, ip: clientIp(req) }, await dossierId(ctx))));
