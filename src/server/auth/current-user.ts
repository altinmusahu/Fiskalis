import "server-only";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { cache } from "react";
import { redirect } from "next/navigation";
import { localizedPath, type Locale } from "@/i18n/config";
import { meService } from "@/server/modules/me";
import { getSessionUser, SESSION_COOKIE, type SessionUser } from "./session";

/**
 * Data access for pages (Server Components). Reads the session cookie, so
 * callers must sit inside a <Suspense> boundary (Cache Components rule).
 */
export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  // Everything after this depends on the request (session, current time for
  // expiry checks, tax year…), so opt out of prerendering explicitly. Without
  // it, Cache Components rejects the `new Date()` in getSessionUser.
  await connection();
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return getSessionUser(token);
});

/** Overview (dossier, advisor, onboarding), computed once per request. */
export const getOverview = cache((userId: string) => meService().overview(userId));

/** The signed-in user, or a redirect to the sign-in page. */
export async function requireUser(locale: Locale): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(localizedPath(locale, "/login"));
  return user;
}

/** Signed in AND onboarding finished; otherwise redirects to the right place. */
export async function requireOnboardedUser(locale: Locale) {
  const user = await requireUser(locale);
  const overview = await getOverview(user.id);
  if (!overview.onboarding.complete) redirect(localizedPath(locale, "/onboarding"));
  return { user, overview };
}
