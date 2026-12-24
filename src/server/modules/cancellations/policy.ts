import { PAYMENT_RULES } from "@/server/modules/payments/payments.config";

export type DossierStatus = keyof typeof PAYMENT_RULES.cancellation;
export type CancelAction = "immediate" | "request" | "contact_advisor" | "none";
export type LikelyRefund = "nothing_paid" | "full" | "staff_decides" | "none";

/** What the client can do now, and the refund they can expect. */
export function cancellationPolicy(status: DossierStatus, paid: boolean): { action: CancelAction; likelyRefund: LikelyRefund } {
  const { action, refund } = PAYMENT_RULES.cancellation[status];
  if (action !== "request") return { action, likelyRefund: "none" };
  return { action: status === "draft" && !paid ? "immediate" : "request", likelyRefund: paid ? refund : "nothing_paid" };
}
