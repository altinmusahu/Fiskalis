import { authedRoute, requestTaxYear } from "@/server/auth/route";
import { ok } from "@/server/lib/http";
import { meService } from "@/server/modules/me";

/** POST /api/me/submit — hand the dossier to the advisor (all documents must be in). */
export const POST = authedRoute(async (req, _ctx, user) => ok(await meService().submit(user.id, requestTaxYear(req))));
