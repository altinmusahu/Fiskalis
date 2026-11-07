import "server-only";
import { z } from "zod";

/**
 * Server-side environment variables, validated once on first access.
 * Validation is lazy so `next build` doesn't fail when runtime secrets
 * (e.g. Railway variables) aren't present at build time.
 */
const envSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),

  // PostgreSQL (Railway: reference ${{Postgres.DATABASE_URL}})
  DATABASE_URL: z.url(),
  DATABASE_POOL_MAX: z.coerce.number().int().positive().default(10),

  // S3-compatible object storage (Railway Bucket, AWS S3, MinIO, R2, ...)
  ENDPOINT: z.url().optional(),
  REGION: z.string().default("auto"),
  BUCKET: z.string().min(1),
  ACCESS_KEY_ID: z.string().min(1),
  SECRET_ACCESS_KEY: z.string().min(1),
  S3_FORCE_PATH_STYLE: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),

  // Upload limits
  MAX_UPLOAD_SIZE_MB: z.coerce.number().positive().default(25),

  // Auth: secret used to hash one-time login codes (≥ 32 random characters).
  // Required in production; development falls back to a fixed dev value.
  AUTH_SECRET: z.string().min(32).optional(),

  // E-mail (login codes) via Resend. Without a key, development prints the
  // code in the server console and production refuses to send (503).
  RESEND_API_KEY: z.string().min(1).optional(),
  /** Sender, e.g. "Fiskalis <login@fiskalis.ch>" — the domain must be verified in Resend. */
  RESEND_FROM: z.string().min(3).default("Fiskalis <onboarding@resend.dev>"),
  RESEND_API_URL: z.url().default("https://api.resend.com"),

  // Admin panel. It only answers on this host name (e.g. adminpanel.fiskalis.ch);
  // unset in production = the admin panel is switched off. Read by src/lib/admin-host.ts.
  ADMIN_HOST: z.string().optional(),
  /** Optional: comma-separated IP addresses allowed to open the admin panel. */
  ADMIN_IP_ALLOWLIST: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

let cached: Env | undefined;

export function env(): Env {
  if (cached) return cached;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  cached = parsed.data;
  return cached;
}
