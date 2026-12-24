import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";

/** HMAC-SHA256 of the raw body in lowercase hex, compared in constant time. */
export function isValidSignature(rawBody: Buffer, signature: string | null, secret: string): boolean {
  if (!signature || !/^[0-9a-f]{64}$/.test(signature)) return false;
  return timingSafeEqual(createHmac("sha256", secret).update(rawBody).digest(), Buffer.from(signature, "hex"));
}

const eventSchema = z.object({
  transaction: z.object({
    uuid: z.string().min(1).max(100),
    status: z.string().max(50).nullish(),
    amount: z.number().int().min(-2_147_483_648).max(2_147_483_647).nullish().catch(null),
    mode: z.string().max(20).nullish(),
  }),
});

export type WebhookEvent = { bodySha256: string; uuid: string; status: string | null; amountCents: number | null; mode: string | null };

/**
 * The fields we keep. They only tell us which transaction to look up: every
 * decision uses the transaction fetched from the API. Null = valid JSON
 * without a transaction (e.g. a subscription), which we ignore.
 */
export function parseEvent(rawBody: Buffer): WebhookEvent | null {
  const parsed = eventSchema.safeParse(JSON.parse(rawBody.toString("utf8")));
  if (!parsed.success) return null;
  const t = parsed.data.transaction;
  return {
    bodySha256: createHash("sha256").update(rawBody).digest("hex"),
    uuid: t.uuid,
    status: t.status ?? null,
    amountCents: t.amount ?? null,
    mode: t.mode ?? null,
  };
}
