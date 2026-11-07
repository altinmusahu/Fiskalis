import "server-only";
import { createHmac, randomInt, timingSafeEqual } from "node:crypto";
import { and, count, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { env } from "@/server/config/env";
import { getDb } from "@/server/db/client";
import { otpCodes, users, type Language } from "@/server/db/schema";
import { ServiceUnavailableError, TooManyRequestsError, ValidationError } from "@/server/lib/errors";
import { getLoginCodeMailer } from "./mailer";
import { createSession } from "./session";

/** Rules from the registration brief (§5), applied to e-mail codes. */
const CODE_TTL_MS = 10 * 60_000;
const MAX_ATTEMPTS = 5;
const LOCK_MS = 15 * 60_000;
const RESEND_AFTER_MS = 30_000;
const MAX_CODES_PER_HOUR = 5;

/** AUTH_SECRET (dev fallback outside production). Also keys staff 2FA secrets and sign-in tokens. */
export function authSecret(): string {
  const s = env().AUTH_SECRET;
  if (s) return s;
  if (process.env.NODE_ENV === "production") throw new ServiceUnavailableError("AUTH_SECRET is not set");
  return "dev-only-secret-do-not-use-in-production-0000";
}

const hashCode = (email: string, code: string) =>
  createHmac("sha256", authSecret()).update(`${email}:${code}`).digest("hex");

function sameHash(a: string, b: string) {
  const x = Buffer.from(a, "hex");
  const y = Buffer.from(b, "hex");
  return x.length === y.length && timingSafeEqual(x, y);
}

const secondsUntil = (d: Date) => Math.max(1, Math.ceil((d.getTime() - Date.now()) / 1000));

/**
 * E-mails a login code. `email` must already be trimmed and lower-cased. The
 * response is the same whether or not the address has an account.
 */
export async function requestCode(email: string, language: Language) {
  const db = getDb();
  const mailer = getLoginCodeMailer(); // fails fast (503) if e-mail isn't configured in production

  const [latest] = await db
    .select()
    .from(otpCodes)
    .where(eq(otpCodes.email, email))
    .orderBy(desc(otpCodes.createdAt))
    .limit(1);

  if (latest?.lockedUntil && latest.lockedUntil > new Date()) {
    throw new TooManyRequestsError("Too many wrong codes. Try again later.", {
      reason: "locked",
      retryAfterSeconds: secondsUntil(latest.lockedUntil),
    });
  }
  if (latest && Date.now() - latest.createdAt.getTime() < RESEND_AFTER_MS) {
    throw new TooManyRequestsError("Please wait before asking for a new code.", {
      reason: "resend_too_soon",
      retryAfterSeconds: secondsUntil(new Date(latest.createdAt.getTime() + RESEND_AFTER_MS)),
    });
  }
  const [{ sent }] = await db
    .select({ sent: count() })
    .from(otpCodes)
    .where(and(eq(otpCodes.email, email), gt(otpCodes.createdAt, new Date(Date.now() - 3600_000))));
  if (sent >= MAX_CODES_PER_HOUR) {
    throw new TooManyRequestsError("Too many codes requested. Try again in an hour.", { reason: "hourly_limit" });
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const [row] = await db
    .insert(otpCodes)
    .values({ email, codeHash: hashCode(email, code), channel: "email", expiresAt: new Date(Date.now() + CODE_TTL_MS) })
    .returning({ id: otpCodes.id });
  try {
    await mailer.sendCode(email, code, language);
  } catch (err) {
    // Not sent → don't count it against the resend timer or hourly limit.
    await db.delete(otpCodes).where(eq(otpCodes.id, row.id));
    throw err;
  }
  return { resendAfterSeconds: RESEND_AFTER_MS / 1000, expiresInSeconds: CODE_TTL_MS / 1000 };
}

/** Checks a code and marks it used. Throws on a wrong, expired or locked code. */
export async function consumeCode(email: string, code: string) {
  const db = getDb();
  const [otp] = await db
    .select()
    .from(otpCodes)
    .where(and(eq(otpCodes.email, email), isNull(otpCodes.usedAt)))
    .orderBy(desc(otpCodes.createdAt))
    .limit(1);

  if (otp?.lockedUntil && otp.lockedUntil > new Date()) {
    throw new TooManyRequestsError("Too many wrong codes. Try again later.", {
      reason: "locked",
      retryAfterSeconds: secondsUntil(otp.lockedUntil),
    });
  }
  if (!otp || otp.expiresAt < new Date()) {
    throw new ValidationError("This code has expired. Ask for a new one.", { reason: "expired" });
  }
  if (!sameHash(otp.codeHash, hashCode(email, code))) {
    const attempts = otp.attempts + 1;
    const locked = attempts >= MAX_ATTEMPTS;
    await db
      .update(otpCodes)
      .set({ attempts, lockedUntil: locked ? new Date(Date.now() + LOCK_MS) : null })
      .where(eq(otpCodes.id, otp.id));
    if (locked) {
      throw new TooManyRequestsError("Too many wrong codes. Try again later.", {
        reason: "locked",
        retryAfterSeconds: LOCK_MS / 1000,
      });
    }
    throw new ValidationError("Wrong code.", { reason: "wrong_code", attemptsLeft: MAX_ATTEMPTS - attempts });
  }

  await db.update(otpCodes).set({ usedAt: new Date() }).where(eq(otpCodes.id, otp.id));
}

/** Checks a code; on success signs the user in, creating the account on first login. */
export async function verifyCode(email: string, code: string, language: Language, deviceLabel: string | null) {
  const db = getDb();
  await consumeCode(email, code);

  // Same lookup as the lower(email) unique index.
  let [user] = await db.select().from(users).where(eq(sql`lower(${users.email})`, email)).limit(1);
  const isNew = !user;
  if (!user) {
    [user] = await db.insert(users).values({ email, role: "client", language, emailVerifiedAt: new Date() }).returning();
  }
  await db
    .update(users)
    .set({ lastLoginAt: new Date(), ...(user.emailVerifiedAt ? {} : { emailVerifiedAt: new Date() }) })
    .where(eq(users.id, user.id));
  const session = await createSession(user.id, deviceLabel);
  return { user, isNew, ...session };
}
