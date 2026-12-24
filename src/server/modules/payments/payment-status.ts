import type { Payment } from "@/server/db/schema";

export type PaymentStatus = Payment["status"];

const OPEN_OR_CLOSED: PaymentStatus[] = ["pending", "failed", "cancelled", "expired"];
const RECEIVED: PaymentStatus[] = ["paid", "partially_refunded", "disputed"];

/** Payrexx status → our status, and from which statuses that change is allowed. */
const TRANSITIONS: Record<string, { to: PaymentStatus; from: PaymentStatus[] }> = {
  // A late confirmation of a closed attempt is still money received.
  confirmed: { to: "paid", from: [...OPEN_OR_CLOSED, "disputed"] },
  declined: { to: "failed", from: ["pending"] },
  error: { to: "failed", from: ["pending"] },
  cancelled: { to: "cancelled", from: ["pending"] },
  expired: { to: "expired", from: ["pending"] },
  disputed: { to: "disputed", from: [...OPEN_OR_CLOSED, ...RECEIVED] },
  chargeback: { to: "charged_back", from: [...OPEN_OR_CLOSED, ...RECEIVED] },
};

/** Handled through the refunds table, see reconcileRefunds. */
export const REFUND_STATUSES = ["partially-refunded", "refunded"];

/** Statuses that are normal and change nothing. */
const NO_CHANGE = ["waiting", "initiated", "processing", "refund_pending", "refund-pending"];

export const isKnownStatus = (status: string) => Object.hasOwn(TRANSITIONS, status) || REFUND_STATUSES.includes(status) || NO_CHANGE.includes(status);

/** The new status, or null if nothing changes (also for late and unknown events). */
export function nextStatus(current: PaymentStatus, providerStatus: string): PaymentStatus | null {
  const t = Object.hasOwn(TRANSITIONS, providerStatus) ? TRANSITIONS[providerStatus] : undefined;
  return t && t.to !== current && t.from.includes(current) ? t.to : null;
}

/** The client's money arrived at some point. */
export const wasPaid = (status: PaymentStatus) => ![...OPEN_OR_CLOSED].includes(status);

/** Status of a received payment after its refunds. */
export function statusAfterRefunds(amountCents: number, refundedCents: number): "paid" | "partially_refunded" | "refunded" {
  if (refundedCents <= 0) return "paid";
  return refundedCents >= amountCents ? "refunded" : "partially_refunded";
}

/**
 * Compares the total Payrexx has refunded with what we recorded: did our
 * pending refund go through, and was anything refunded directly in Payrexx?
 */
export function reconcileRefunds(input: { returnedCents: number; recordedCents: number; pendingCents: number | null }) {
  const missing = input.returnedCents - input.recordedCents;
  if (missing <= 0) return { settlePending: false, outsideCents: 0 };
  const settlePending = input.pendingCents !== null && missing >= input.pendingCents;
  return { settlePending, outsideCents: settlePending ? missing - input.pendingCents! : missing };
}
