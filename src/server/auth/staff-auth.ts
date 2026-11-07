import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { cookies } from "next/headers";
import QRCode from "qrcode";
import { getDb } from "@/server/db/client";
import { users, type User } from "@/server/db/schema";
import { ConflictError, ServiceUnavailableError, TooManyRequestsError, UnauthorizedError, ValidationError } from "@/server/lib/errors";
import { audit } from "@/server/modules/admin/audit";
import { authSecret, consumeCode, requestCode } from "./otp.service";
import { rateLimit } from "./rate-limit";
import { createSession } from "./session";
import { decryptSecret, encryptSecret, generateTotpSecret, otpauthUri, verifyTotp } from "./totp";

/**
 * Admin panel sign-in, two factors:
 *  1. a one-time code e-mailed to the staff member (advisor or admin), then
 *  2. a code from their authenticator app (set up on the first sign-in).
 * Between the two steps the browser holds a signed, 5-minute "pending"
 * cookie; only step 2 creates a staff session.
 */

export const STAFF_ROLES = ["advisor", "admin"] as const;
export type StaffRole = (typeof STAFF_ROLES)[number];
export const isStaffRole = (role: string): role is StaffRole => (STAFF_ROLES as readonly string[]).includes(role);

const PENDING_COOKIE = process.env.NODE_ENV === "production" ? "__Host-fiskalis_staff_2fa" : "fiskalis_staff_2fa";
const PENDING_MS = 5 * 60_000;

async function findStaffByEmail(email: string): Promise<User | undefined> {
  const [user] = await getDb().select().from(users).where(eq(sql`lower(${users.email})`, email)).limit(1);
  return user && isStaffRole(user.role) ? user : undefined;
}

/**
 * Step 1a. Sends a code only to existing staff accounts. The answer is the
 * same for every address (and for "wait before asking again"), so the
 * sign-in page can't be used to find out who works here.
 */
export async function requestStaffCode(email: string, ip: string) {
  if (!rateLimit(`staff-otp:${ip}`, 10, 3600_000)) throw new TooManyRequestsError();
  const user = await findStaffByEmail(email);
  if (user) {
    try {
      await requestCode(email, user.language);
    } catch (err) {
      if (!(err instanceof TooManyRequestsError)) throw err;
    }
  }
  return { ok: true };
}

/** Step 1b. Checks the e-mailed code and starts the second factor. */
export async function verifyStaffEmailCode(email: string, code: string, ip: string) {
  if (!rateLimit(`staff-verify:${ip}`, 20, 3600_000)) throw new TooManyRequestsError();
  await consumeCode(email, code);
  const user = await findStaffByEmail(email);
  if (!user) {
    // A valid client code entered on the admin host: same answer as a wrong code.
    throw new ValidationError("Wrong code.", { reason: "wrong_code" });
  }
  await setPending(user.id);

  if (user.totpEnabledAt && user.totpSecret) {
    // Say so now rather than after they typed the authenticator code.
    if (!readSecret(user.totpSecret)) throw unreadableSecret();
    return { step: "totp" as const };
  }

  assertStableKey();

  // First sign-in (or 2FA was reset): new secret, active once confirmed.
  const secret = generateTotpSecret();
  await getDb().update(users).set({ totpSecret: encryptSecret(secret), totpEnabledAt: null, totpLastStep: null }).where(eq(users.id, user.id));
  const uri = otpauthUri(secret, user.email ?? user.id);
  const qr = await QRCode.toDataURL(uri, { margin: 1, width: 220, errorCorrectionLevel: "M" });
  return { step: "enroll" as const, secret, qr };
}

/** Step 2. Checks the authenticator code and creates the staff session. */
export async function verifyStaffTotp(code: string, ip: string, deviceLabel: string | null) {
  const userId = await readPending();
  if (!userId) throw new UnauthorizedError("Your sign-in expired. Start again.");
  if (!rateLimit(`staff-totp:${userId}`, 5, 5 * 60_000) || !rateLimit(`staff-totp-ip:${ip}`, 20, 3600_000)) {
    throw new TooManyRequestsError("Too many attempts. Wait a few minutes.");
  }
  const [user] = await getDb().select().from(users).where(eq(users.id, userId)).limit(1);
  if (!user || !isStaffRole(user.role) || !user.totpSecret) throw new UnauthorizedError("Your sign-in expired. Start again.");

  const secret = readSecret(user.totpSecret);
  if (!secret) {
    await audit({ actorId: user.id, action: "staff.sign_in_failed", detail: "Authenticator secret unreadable (AUTH_SECRET changed?)", ip });
    throw unreadableSecret();
  }
  const step = verifyTotp(secret, code.trim(), user.totpLastStep ?? null);
  if (step === null) {
    await audit({ actorId: user.id, action: "staff.sign_in_failed", detail: "Wrong authenticator code", ip });
    throw new ValidationError("Wrong code.", { reason: "wrong_code" });
  }

  const enrolling = !user.totpEnabledAt;
  await getDb()
    .update(users)
    .set({ totpLastStep: step, lastLoginAt: new Date(), ...(enrolling ? { totpEnabledAt: new Date() } : {}) })
    .where(eq(users.id, user.id));
  await clearPending();
  const session = await createSession(user.id, deviceLabel, "staff");
  await audit({ actorId: user.id, action: enrolling ? "staff.2fa_enabled" : "staff.sign_in", detail: deviceLabel, ip });
  if (enrolling) await audit({ actorId: user.id, action: "staff.sign_in", detail: deviceLabel, ip });
  return session;
}

/** Decrypts the stored secret, or null when it was encrypted with another AUTH_SECRET. */
function readSecret(stored: string): string | null {
  try {
    return decryptSecret(stored);
  } catch {
    return null;
  }
}

const unreadableSecret = () =>
  new ConflictError(
    "Your two-step sign-in was set up with a different AUTH_SECRET and can't be checked here. Ask an admin to reset it (or run: npm run admin:create -- <your e-mail> --reset-2fa), then sign in again.",
  );

/**
 * Development without AUTH_SECRET uses a built-in key. Setting up 2FA that way
 * against a remote (Railway) database would store a secret production can't
 * read, so refuse and explain.
 */
function assertStableKey() {
  if (process.env.NODE_ENV === "production" || process.env.AUTH_SECRET) return;
  let host = "";
  try {
    host = new URL(process.env.DATABASE_URL ?? "").hostname;
  } catch {}
  if (!["localhost", "127.0.0.1", "::1", ""].includes(host)) {
    throw new ServiceUnavailableError(
      "Set AUTH_SECRET in your local .env (the same value as on Railway) before setting up two-step sign-in against this database.",
    );
  }
}

// ── Pending-second-factor cookie: "<userId>.<expires>.<nonce>.<hmac>" ────────

const sign = (payload: string) => createHmac("sha256", authSecret()).update(`staff-2fa:${payload}`).digest("base64url");

async function setPending(userId: string) {
  const payload = `${userId}.${Date.now() + PENDING_MS}.${randomBytes(9).toString("base64url")}`;
  (await cookies()).set(PENDING_COOKIE, `${payload}.${sign(payload)}`, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: PENDING_MS / 1000,
  });
}

async function readPending(): Promise<string | null> {
  const raw = (await cookies()).get(PENDING_COOKIE)?.value;
  if (!raw) return null;
  const parts = raw.split(".");
  if (parts.length !== 4) return null;
  const [userId, expires, nonce, mac] = parts;
  const expected = Buffer.from(sign(`${userId}.${expires}.${nonce}`));
  const given = Buffer.from(mac);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (Number(expires) < Date.now()) return null;
  return userId;
}

async function clearPending() {
  (await cookies()).set(PENDING_COOKIE, "", { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: 0 });
}
