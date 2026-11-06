import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, hasLocale, localizedPath, parsePathname } from "@/i18n/config";

/**
 * Locale routing:
 *  - "/fr", "/de", "/it" (and sub-paths) are served as-is.
 *  - "/en/..." redirects to the unprefixed URL, so English has one address.
 *  - Anything else is English: "/" is rewritten internally to "/en" (the URL
 *    in the browser stays "/").
 */
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";

  if (first === DEFAULT_LOCALE) {
    const url = request.nextUrl.clone();
    url.pathname = pathname.slice(DEFAULT_LOCALE.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  // Signed-in area without any session cookie: go straight to sign-in.
  // (Only a fast path — pages still validate the session on the server.)
  const { locale, path } = parsePathname(pathname);
  if (PROTECTED.some((p) => path === p || path.startsWith(`${p}/`)) && !request.cookies.has(SESSION_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = localizedPath(locale, "/login");
    url.search = "";
    return NextResponse.redirect(url);
  }

  if (hasLocale(first)) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = `/${DEFAULT_LOCALE}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

/** Pages of the signed-in app. Keep in sync with src/app/[lang]/(app) and /onboarding. */
const PROTECTED = ["/onboarding", "/dossier", "/files", "/messages", "/sign", "/account"];
/** Same name as in src/server/auth/session.ts (not imported: that module is server-only). */
const SESSION_COOKIE = "fiskalis_session";

export const config = {
  // Pages only: skip the API, Next.js internals and files with an extension
  // (favicon.ico, images, robots.txt, …).
  matcher: ["/((?!api|_next/static|_next/image|.*\\..*).*)"],
};
