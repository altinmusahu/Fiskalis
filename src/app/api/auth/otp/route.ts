import { requestCode } from "@/server/auth/otp.service";
import { clientIp, rateLimit } from "@/server/auth/rate-limit";
import { TooManyRequestsError } from "@/server/lib/errors";
import { ok, parseJson, route } from "@/server/lib/http";
import { requestCodeSchema } from "@/server/modules/me";

/** POST /api/auth/otp — e-mail a login code. Same response for new and existing addresses. */
export const POST = route(async (req) => {
  const { email, language } = await parseJson(req, requestCodeSchema);
  if (!rateLimit(`otp:${clientIp(req)}`, 20, 3600_000)) throw new TooManyRequestsError();
  const result = await requestCode(email, language);
  return ok({ ...result, email });
});
