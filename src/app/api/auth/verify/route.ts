import { verifyCode } from "@/server/auth/otp.service";
import { clientIp, rateLimit } from "@/server/auth/rate-limit";
import { isAppClient, requestTaxYear } from "@/server/auth/route";
import { describeDevice, setSessionCookie } from "@/server/auth/session";
import { TooManyRequestsError } from "@/server/lib/errors";
import { ok, parseJson, route } from "@/server/lib/http";
import { meService, verifyCodeSchema } from "@/server/modules/me";

/**
 * POST /api/auth/verify — check the e-mailed code and sign in (creating the
 * account on first login). Web: sets an httpOnly session cookie. App (header
 * `X-Fiskalis-Client: app`): the token is returned in the body instead.
 */
export const POST = route(async (req) => {
  const { email, code, language } = await parseJson(req, verifyCodeSchema);
  if (!rateLimit(`verify:${clientIp(req)}`, 30, 3600_000)) throw new TooManyRequestsError();

  const session = await verifyCode(email, code, language, describeDevice(req.headers.get("user-agent")));
  const { onboarding } = await meService().overview(session.user.id, requestTaxYear(req));
  const next = onboarding.complete ? "/dossier" : "/onboarding";

  if (isAppClient(req)) {
    return ok({ next, isNew: session.isNew, token: session.token, expiresAt: session.expiresAt.toISOString() });
  }
  await setSessionCookie(session.token, session.expiresAt);
  return ok({ next, isNew: session.isNew });
});
