import "server-only";
import type { NextRequest } from "next/server";
import { edgeClientIp, isAdminHost, isAdminOrigin, isAllowedAdminIp } from "@/lib/admin-host";
import { ForbiddenError, NotFoundError, UnauthorizedError } from "@/server/lib/errors";
import { route } from "@/server/lib/http";
import type { Viewer } from "@/server/modules/admin/admin.service";
import { getSessionUser, STAFF_COOKIE, type SessionUser } from "./session";
import { isStaffRole, type StaffRole } from "./staff-auth";

export type StaffUser = SessionUser & { role: StaffRole };
export type StaffRequestInfo = { ip: string; userAgent: string | null };

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

/** Admin host (+ optional IP allowlist), and same-origin for anything that changes data. */
export function assertAdminRequest(req: Request) {
  // Wrong host → behave as if the route didn't exist.
  if (!isAdminHost(req.headers.get("host"))) throw new NotFoundError("Page");
  if (!isAllowedAdminIp(req.headers)) throw new ForbiddenError();
  if (!SAFE_METHODS.has(req.method)) {
    const site = req.headers.get("sec-fetch-site");
    if (!isAdminOrigin(req.headers.get("origin")) || (site && site !== "same-origin")) {
      throw new ForbiddenError("Cross-site request refused");
    }
  }
}

function staffToken(req: Request): string | null {
  // Cookie only: staff sessions are never accepted as Bearer tokens.
  for (const part of (req.headers.get("cookie") ?? "").split(";")) {
    const eq = part.indexOf("=");
    if (eq > 0 && part.slice(0, eq).trim() === STAFF_COOKIE) {
      const value = part.slice(eq + 1).trim();
      try {
        return value ? decodeURIComponent(value) : null;
      } catch {
        return null;
      }
    }
  }
  return null;
}

export async function authenticateStaff(req: Request, opts: { admin?: boolean } = {}): Promise<StaffUser> {
  assertAdminRequest(req);
  const user = await getSessionUser(staffToken(req), "staff");
  if (!user || !isStaffRole(user.role)) throw new UnauthorizedError("Please sign in");
  if (opts.admin && user.role !== "admin") throw new ForbiddenError();
  return user as StaffUser;
}

export const requestInfo = (req: Request): StaffRequestInfo => ({
  ip: edgeClientIp(req.headers),
  userAgent: req.headers.get("user-agent"),
});

const noStore = (res: Response) => {
  res.headers.set("Cache-Control", "no-store");
  return res;
};

/** Admins can switch the panel to "advisor view" (only their own dossiers). */
export const STAFF_VIEW_COOKIE = "fiskalis_staff_view";

/** Who is asking and what they may see (advisors, and admins in advisor view, only reach their own dossiers). */
export function toViewer(staff: StaffUser, ip: string, viewCookie: string | undefined): Viewer {
  return { id: staff.id, role: staff.role, ownOnly: staff.role !== "admin" || viewCookie === "advisor", ip };
}

type StaffHandler<Ctx> = (req: NextRequest, ctx: Ctx, viewer: Viewer, staff: StaffUser) => Promise<Response>;

/** Admin panel API route: admin host, staff session (admins only with `admin: true`), CSRF check, no caching. */
export function staffApi<Ctx = unknown>(handler: StaffHandler<Ctx>, opts: { admin?: boolean } = {}) {
  return route<Ctx>(async (req, ctx) => {
    const staff = await authenticateStaff(req, opts);
    const viewer = toViewer(staff, requestInfo(req).ip, req.cookies.get(STAFF_VIEW_COOKIE)?.value);
    return noStore(await handler(req, ctx, viewer, staff));
  });
}

/** Admin host routes that work before sign-in (the sign-in steps themselves). */
export function adminHostRoute<Ctx = unknown>(handler: (req: NextRequest, ctx: Ctx, info: StaffRequestInfo) => Promise<Response>) {
  return route<Ctx>(async (req, ctx) => {
    assertAdminRequest(req);
    return noStore(await handler(req, ctx, requestInfo(req)));
  });
}
