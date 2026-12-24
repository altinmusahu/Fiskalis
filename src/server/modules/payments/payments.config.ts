/**
 * Business rules of the payment feature that Fiskalis may still change.
 * Change them here only.
 */
export const PAYMENT_RULES = {
  /** Dossier statuses in which an agreed price can be paid. */
  payableStatuses: ["draft", "submitted", "in_progress", "completed"] as readonly string[],
  /** Payrexx identifiers. No invoice: Payrexx can't refund it through the API. */
  methods: ["visa", "mastercard", "twint"],
  /** How long a payment link works. */
  validityMinutes: 60,
  /** Staff roles that can refund. */
  refundRoles: ["admin"] as readonly string[],
  /**
   * What a client can do to cancel, by dossier status, and the refund to expect
   * once something was paid. Staff always decide the final amount.
   */
  cancellation: {
    draft: { action: "request", refund: "full" }, // cancelled at once if nothing was paid
    submitted: { action: "request", refund: "full" }, // work hasn't started
    in_progress: { action: "request", refund: "staff_decides" },
    completed: { action: "contact_advisor", refund: "none" },
    cancelled: { action: "none", refund: "none" },
  },
  /** New payments per client. */
  rateLimit: { max: 10, windowMs: 10 * 60_000 },
} as const;
