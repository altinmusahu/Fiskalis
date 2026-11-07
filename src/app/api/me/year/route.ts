import { cookies } from "next/headers";
import { authedRoute, requestTaxYear } from "@/server/auth/route";
import { ValidationError } from "@/server/lib/errors";
import { ok, parseJson } from "@/server/lib/http";
import { meService, parseTaxYear, TAX_YEAR_COOKIE, taxYearSchema } from "@/server/modules/me";

/** GET /api/me/year — selected tax year, your dossiers and the years you can open. */
export const GET = authedRoute(async (req, _ctx, user) => ok(await meService().taxYears(user.id, requestTaxYear(req))));

/**
 * PUT /api/me/year — switch to a tax year (an existing dossier or a new one,
 * which onboarding then creates). Web: remembered in a cookie. The app keeps
 * the year itself and sends it as `X-Fiskalis-Year` on every request.
 */
export const PUT = authedRoute(async (req, _ctx, user) => {
  const { year: raw } = await parseJson(req, taxYearSchema);
  const year = parseTaxYear(raw);
  if (!year) throw new ValidationError("This tax year can't be selected", { fieldErrors: { year: ["Not selectable"] } });
  (await cookies()).set(TAX_YEAR_COOKIE, String(year), {
    path: "/",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
  });
  const service = meService();
  const [years, overview] = await Promise.all([service.taxYears(user.id, year), service.overview(user.id, year)]);
  return ok({ ...years, next: overview.onboarding.complete ? "/dossier" : "/onboarding" });
});
