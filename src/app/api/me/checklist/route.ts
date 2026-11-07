import { authedRoute, requestLanguage, requestTaxYear } from "@/server/auth/route";
import { ok } from "@/server/lib/http";
import { meService } from "@/server/modules/me";

/** GET /api/me/checklist?lang=fr — the documents this dossier needs, with their status. */
export const GET = authedRoute(async (req, _ctx, user) =>
  ok(await meService().checklist(user.id, requestTaxYear(req), requestLanguage(req, user))),
);
