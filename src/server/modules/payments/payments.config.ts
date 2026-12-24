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
  /** New payments per client. */
  rateLimit: { max: 10, windowMs: 10 * 60_000 },
} as const;
