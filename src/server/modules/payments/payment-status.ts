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
  "partially-refunded": { to: "partially_refunded", from: [...OPEN_OR_CLOSED, ...RECEIVED] },
  refunded: { to: "refunded", from: [...OPEN_OR_CLOSED, ...RECEIVED] },
  disputed: { to: "disputed", from: [...OPEN_OR_CLOSED, ...RECEIVED] },
  chargeback: { to: "charged_back", from: [...OPEN_OR_CLOSED, ...RECEIVED] },
};

/** Statuses that are normal and change nothing. */
const NO_CHANGE = ["waiting", "initiated", "processing", "refund_pending", "refund-pending"];

export const isKnownStatus = (status: string) => status in TRANSITIONS || NO_CHANGE.includes(status);

/** The new status, or null if nothing changes (also for late and unknown events). */
export function nextStatus(current: PaymentStatus, providerStatus: string): PaymentStatus | null {
  const t = Object.hasOwn(TRANSITIONS, providerStatus) ? TRANSITIONS[providerStatus] : undefined;
  return t && t.to !== current && t.from.includes(current) ? t.to : null;
}

/** The client's money arrived at some point. */
export const wasPaid = (status: PaymentStatus) => ![...OPEN_OR_CLOSED].includes(status);
