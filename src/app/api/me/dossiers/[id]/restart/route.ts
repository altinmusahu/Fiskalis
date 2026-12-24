import { z } from "zod";
import { clientIp } from "@/server/auth/rate-limit";
import { authedRoute } from "@/server/auth/route";
import { created, parseParams } from "@/server/lib/http";
import { cancellationsService } from "@/server/modules/cancellations";
import { meService } from "@/server/modules/me";

type Ctx = { params: Promise<{ id: string }> };

/** POST /api/me/dossiers/{id}/restart — new draft for the year of a cancelled dossier. Continue in onboarding. */
export const POST = authedRoute<Ctx>(async (req, ctx, user) => {
  const { id } = parseParams(await ctx.params, z.object({ id: z.uuid() }));
  const dossier = await cancellationsService().startAgain({ id: user.id, ip: clientIp(req) }, id);
  await meService().syncChecklist(user.id, dossier.taxYear);
  return created(dossier);
});
