/** Why a refund failed, and what to do next. */
export function refundFailure(code: string | null): string {
  if (code === "not_refundable") return "Payrexx says this payment can't be refunded. Look at it in Payrexx.";
  if (code === "unknown_at_payrexx") return "Payrexx never received this refund. You can start it again.";
  if (code === "http_401") return "Payrexx refused our API key. Check the configuration.";
  if (code === null || /^[a-z0-9_]+$/.test(code)) {
    return `Payrexx refused the refund${code ? ` (${code})` : ""}. Often the Payrexx balance is too low: check it there, then try again.`;
  }
  return code; // already a sentence
}

export type RefundOutcome = { status: "succeeded" | "pending" | "failed"; failure: string | null };

export function refundMessage(r: RefundOutcome, amount: string): string {
  if (r.status === "succeeded") return `${amount} CHF refunded.`;
  if (r.status === "pending") return `The refund of ${amount} CHF isn't confirmed yet. Don't refund again: use “Check with Payrexx” in a few minutes.`;
  return `Refund failed. ${refundFailure(r.failure)}`;
}
