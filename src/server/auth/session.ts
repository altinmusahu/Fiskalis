import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, isNull } from "drizzle-orm";
import { cookies } from "next/headers";
import { getDb } from "@/server/db/client";
import { userSessions, users, type User } from "@/server/db/schema";
import { ForbiddenError, UnauthorizedError } from "@/server/lib/errors";

/**
 * Sessions: a random token, given to the browser as an httpOnly cookie or to
 * the mobile app as a Bearer token. Only its SHA-256 hash is stored
 * (user_sessions.refresh_token_hash), so a database leak can't be replayed.
 */
export const SESSION_COOKIE = "fiskalis_session";
const SESSION_DAYS = 30;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

export type SessionUser = Pick<User, "id" | "phone" | "email" | "name" | "role" | "language"> & {
  sessionId: string;
};

export async function createSession(userId: string, deviceLabel: string | null) {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 3600 * 1000);
  await getDb().insert(userSessions).values({
    userId,
    refreshTokenHash: hashToken(token),
    deviceLabel,
    lastUsedAt: new Date(),
    expiresAt,
  });
  return { token, expiresAt };
}

/** Resolves a token to its user, or null if missing, expired or revoked. */
export async function getSessionUser(token: string | undefined | null): Promise<SessionUser | null> {
  if (!token) return null;
  const db = getDb();
  const [row] = await db
    .select({
      sessionId: userSessions.id,
      lastUsedAt: userSessions.lastUsedAt,
      id: users.id,
      phone: users.phone,
      email: users.email,
      name: users.name,
      role: users.role,
      language: users.language,
    })
    .from(userSessions)
    .innerJoin(users, eq(users.id, userSessions.userId))
    .where(
      and(
        eq(userSessions.refreshTokenHash, hashToken(token)),
        isNull(userSessions.revokedAt),
        gt(userSessions.expiresAt, new Date()),
      ),
    )
    .limit(1);
  if (!row) return null;

  // Keep "last active" roughly current without a write on every request.
  if (!row.lastUsedAt || Date.now() - row.lastUsedAt.getTime() > 3600_000) {
    await db.update(userSessions).set({ lastUsedAt: new Date() }).where(eq(userSessions.id, row.sessionId));
  }
  const { lastUsedAt, ...user } = row;
  void lastUsedAt;
  return user;
}

export async function revokeSession(sessionId: string, userId: string) {
  await getDb()
    .update(userSessions)
    .set({ revokedAt: new Date() })
    .where(and(eq(userSessions.id, sessionId), eq(userSessions.userId, userId)));
}

// ── Route handlers (web cookie or mobile Bearer token) ──────────────────────

function tokenFromRequest(req: Request): string | null {
  const auth = req.headers.get("authorization");
  if (auth?.startsWith("Bearer ")) return auth.slice(7).trim();
  const cookie = req.headers.get("cookie") ?? "";
  const match = cookie.match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([^;]+)`));
  return match ? decodeURIComponent(match[1]) : null;
}

export async function authenticate(req: Request): Promise<SessionUser> {
  const user = await getSessionUser(tokenFromRequest(req));
  if (!user) throw new UnauthorizedError("Please sign in");
  return user;
}

export async function requireRole(req: Request, ...roles: SessionUser["role"][]): Promise<SessionUser> {
  const user = await authenticate(req);
  if (!roles.includes(user.role)) throw new ForbiddenError();
  return user;
}

export async function setSessionCookie(token: string, expiresAt: Date) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Short device description from the User-Agent, for the Account page. */
export function describeDevice(userAgent: string | null): string | null {
  if (!userAgent) return null;
  if (/FiskalisApp/i.test(userAgent)) return /iPhone|iOS/i.test(userAgent) ? "iPhone · Fiskalis app" : "Android · Fiskalis app";
  const browser = /Edg\//.test(userAgent)
    ? "Edge"
    : /Chrome\//.test(userAgent)
      ? "Chrome"
      : /Firefox\//.test(userAgent)
        ? "Firefox"
        : /Safari\//.test(userAgent)
          ? "Safari"
          : "Browser";
  const os = /Windows/.test(userAgent)
    ? "Windows"
    : /iPhone|iPad/.test(userAgent)
      ? "iOS"
      : /Mac OS X/.test(userAgent)
        ? "macOS"
        : /Android/.test(userAgent)
          ? "Android"
          : /Linux/.test(userAgent)
            ? "Linux"
            : null;
  return os ? `${browser} · ${os}` : browser;
}
