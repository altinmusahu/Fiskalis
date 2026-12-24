/** Payment statuses in which the client's money was received and not fully returned. */
export const PAID_STATUSES = ["paid", "partially_refunded", "disputed"] as const;

/** While a payment is in one of these, the dossier's price can't change. */
export const PRICE_LOCKING_STATUSES = ["pending", ...PAID_STATUSES, "charged_back"] as const;

export const isPaidStatus = (status: string) => (PAID_STATUSES as readonly string[]).includes(status);
export const locksPrice = (status: string) => (PRICE_LOCKING_STATUSES as readonly string[]).includes(status);
