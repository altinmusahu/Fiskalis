import { clientIp, rateLimit } from "@/server/auth/rate-limit";
import { authedRoute, requestLanguage } from "@/server/auth/route";
import { TooManyRequestsError } from "@/server/lib/errors";
import { ok, parseJson } from "@/server/lib/http";
import { PAYMENT_RULES, paymentsService, startPaymentSchema } from "@/server/modules/payments";

/** GET /api/me/payments — your payments for every tax year. */
export const GET = authedRoute(async (_req, _ctx, user) => ok(await paymentsService().list(user.id), { headers: { "Cache-Control": "no-store" } }));

/** POST /api/me/payments — start paying a dossier; returns the Payrexx link to open. */
export const POST = authedRoute(async (req, _ctx, user) => {
  const { dossierId } = await parseJson(req, startPaymentSchema);
  if (!rateLimit(`payment:${user.id}`, PAYMENT_RULES.rateLimit.max, PAYMENT_RULES.rateLimit.windowMs)) throw new TooManyRequestsError();
  return ok(await paymentsService().start({ id: user.id, ip: clientIp(req) }, dossierId, requestLanguage(req, user)));
});
