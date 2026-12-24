import { isPaidStatus } from "@/lib/payment-status";
import type { Payment } from "@/server/db/schema";

export type BillingState =
  | "closed" // the dossier is cancelled
  | "no_price"
  | "free"
  | "unavailable" // online payment isn't configured
  | "ready"
  | "failed"
  | "expired"
  | "open"
  | "paid"
  | "partially_refunded"
  | "refunded"
  | "disputed"
  | "charged_back";

type Attempt = Pick<Payment, "status" | "expiresAt" | "checkoutUrl">;

export const isExpired = (p: Pick<Payment, "status" | "expiresAt">, now = Date.now()) =>
  p.status === "pending" && p.expiresAt !== null && p.expiresAt.getTime() <= now;

/**
 * What the payment card shows, and the payment it is about. `attempts` are
 * newest first. Money received always wins over later attempts.
 */
export function billingState<P extends Attempt>(input: {
  dossierCancelled: boolean;
  configured: boolean;
  /** Total of valid price lines in centimes; null = not agreed, or needs correction. */
  priceCents: number | null;
  /** A refunded dossier is due again only once staff saved a new price. */
  priceSavedAfterRefund: boolean;
  attempts: P[];
}): { state: BillingState; payment: P | null } {
  const { attempts } = input;
  const settled = attempts.find((p) => isPaidStatus(p.status)) ?? attempts.find((p) => p.status === "charged_back");
  if (settled) return { state: settled.status as BillingState, payment: settled };

  const open = attempts.find((p) => p.status === "pending" && !isExpired(p) && p.checkoutUrl);
  if (open) return { state: "open", payment: open };
  const refunded = attempts.find((p) => p.status === "refunded");
  if (refunded && (!input.priceSavedAfterRefund || input.dossierCancelled)) return { state: "refunded", payment: refunded };

  if (input.dossierCancelled) return { state: "closed", payment: null };
  if (input.priceCents === null) return { state: "no_price", payment: null };
  if (input.priceCents === 0) return { state: "free", payment: null };
  if (!input.configured) return { state: "unavailable", payment: null };
  const last = attempts[0];
  if (last?.status === "failed") return { state: "failed", payment: null };
  if (last && (last.status === "expired" || isExpired(last))) return { state: "expired", payment: null };
  return { state: "ready", payment: null };
}
