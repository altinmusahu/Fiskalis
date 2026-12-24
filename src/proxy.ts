import { NextResponse, type NextRequest } from "next/server";
import { DEFAULT_LOCALE, hasLocale, localizedPath, parsePathname } from "@/i18n/config";
import { isAdminHost, isAllowedAdminIp } from "@/lib/admin-host";

/**
 * Two sites in one app, told apart by the host name:
 *
 *  - The admin panel (ADMIN_HOST, e.g. adminpanel.fiskalis.ch): "/x" is served
 *    from app/admin/x. Only the admin API is reachable there; client pages
 *    and client APIs answer 404.
 *  - The public site: "/admin" and "/api/admin" answer 404. Locale routing:
 *    "/fr", "/de", "/it" are served as-is, "/en/..." redirects to the
 *    unprefixed URL, anything else is English ("/" → "/en" internally).
 */
export function proxy(request: NextRequest) {
  if (isAdminHost(request.headers.get("host"))) return adminPanel(request);

  const { pathname } = request.nextUrl;
  if (isAdminPath(pathname)) return notFound();
  if (pathname === "/api" || pathname.startsWith("/api/")) return NextResponse.next();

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

function adminPanel(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (!isAllowedAdminIp(request.headers)) return secure(new NextResponse("Forbidden", { status: 403 }));

  if (pathname === "/api" || pathname.startsWith("/api/")) {
    // Client endpoints don't exist on the admin host.
    const clientApi = ["/api/me", "/api/auth", "/api/webhooks", "/api/docs", "/api/openapi.json"].some((p) => pathname === p || pathname.startsWith(`${p}/`));
    return secure(clientApi ? notFound() : NextResponse.next());
  }
  // /admin/... is the internal folder, never a public address.
  if (isAdminPath(pathname)) return secure(notFound());

  // Fast path: no staff cookie → sign-in page (pages still check the session).
  if (pathname !== "/login" && !request.cookies.has(STAFF_COOKIE)) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    return secure(NextResponse.redirect(url));
  }

  const url = request.nextUrl.clone();
  url.pathname = `/admin${pathname === "/" ? "" : pathname}`;
  return secure(NextResponse.rewrite(url));
}

/** Security headers for every admin panel response. */
function secure(res: NextResponse) {
  res.headers.set("X-Frame-Options", "DENY");
  res.headers.set("Content-Security-Policy", "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'");
  res.headers.set("Referrer-Policy", "no-referrer");
  res.headers.set("X-Content-Type-Options", "nosniff");
  res.headers.set("X-Robots-Tag", "noindex, nofollow");
  res.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=(), payment=()");
  res.headers.set("Cache-Control", "private, no-store");
  if (process.env.NODE_ENV === "production") res.headers.set("Strict-Transport-Security", "max-age=63072000; includeSubDomains");
  return res;
}

const isAdminPath = (p: string) => p === "/admin" || p.startsWith("/admin/") || p === "/api/admin" || p.startsWith("/api/admin/");
const notFound = () => new NextResponse("Not found", { status: 404, headers: { "content-type": "text/plain" } });

/** Pages of the signed-in app. Keep in sync with src/app/[lang]/(app) and /onboarding. */
const PROTECTED = ["/onboarding", "/dossier", "/files", "/messages", "/sign", "/account"];
/** Same names as in src/server/auth/session.ts (not imported: that module is server-only). */
const SESSION_COOKIE = "fiskalis_session";
const STAFF_COOKIE = process.env.NODE_ENV === "production" ? "__Host-fiskalis_staff" : "fiskalis_staff";

export const config = {
  // Pages and API routes; skip Next.js internals and files with an extension
  // (favicon.ico, images, robots.txt, openapi.json, …).
  matcher: ["/((?!_next/static|_next/image|.*\\..*).*)"],
};
