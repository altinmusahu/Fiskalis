/**
 * Fiskalis tariff: the single source of truth for every price shown on the
 * website, in the client app and in the admin panel. Amounts are whole CHF,
 * VAT included (TTC). Change a price here and every screen follows.
 *
 * Pure module (no server or browser APIs), so it is safe to import anywhere.
 */
export const TARIFF = {
  base: { single: 79, family: 119 },
  /** Supplement per property owned. */
  perProperty: 70,
  /** Pensioners (AVS/AHV) and disability-insurance (AI/IV) recipients. */
  avsAiDiscount: 20,
} as const;

/**
 * Situations whose price is not approved yet. A quote with any of these is
 * an estimate: the advisor confirms the final price before payment.
 *  - securities:     securities portfolio / crypto supplement (≈ CHF 30, pending)
 *  - abroad:         foreign income or assets (price not defined)
 *  - selfEmployed:   self-employed tariff (to be confirmed)
 *  - familyDiscount: AVS/AI discount on a family return (eligibility to be confirmed)
 *  - propertyCount:  the client rents out a home, so they may own more than we count
 */
export const REVIEW_REASONS = ["securities", "abroad", "selfEmployed", "familyDiscount", "propertyCount"] as const;
export type ReviewReason = (typeof REVIEW_REASONS)[number];

export type QuoteLineKind = "single" | "family" | "property" | "avsAiDiscount";
/** `amount` is the signed line total (quantity already applied). */
export type QuoteLine = { kind: QuoteLineKind; quantity: number; unitAmount: number; amount: number };
export type Quote = { lines: QuoteLine[]; total: number; review: ReviewReason[] };

export type QuoteInput = {
  family: boolean;
  properties: number;
  avsAi: boolean;
  /** Pending tariffs that apply; the quote is then an estimate. */
  review?: ReviewReason[];
};

export function quote({ family, properties, avsAi, review = [] }: QuoteInput): Quote {
  const lines: QuoteLine[] = [];
  const reasons = new Set(review);

  const base = family ? TARIFF.base.family : TARIFF.base.single;
  lines.push({ kind: family ? "family" : "single", quantity: 1, unitAmount: base, amount: base });

  const count = Math.max(0, Math.floor(properties));
  if (count > 0) {
    lines.push({ kind: "property", quantity: count, unitAmount: TARIFF.perProperty, amount: count * TARIFF.perProperty });
  }

  if (avsAi) {
    // Family eligibility isn't approved yet. Never show a discount that could
    // be withdrawn later: leave it out and let the advisor decide.
    if (family) reasons.add("familyDiscount");
    else lines.push({ kind: "avsAiDiscount", quantity: 1, unitAmount: -TARIFF.avsAiDiscount, amount: -TARIFF.avsAiDiscount });
  }

  const total = Math.max(0, lines.reduce((sum, l) => sum + l.amount, 0));
  return { lines, total, review: REVIEW_REASONS.filter((r) => reasons.has(r)) };
}

/** Minimal shapes of the onboarding answers (see persons / dossiers / situations tables). */
export type HouseholdFacts = {
  civilStatus: string | null;
  persons: { id: string; relationship: string }[];
  situations: { personId: string; category: string; code: string }[];
};

/**
 * Builds the quote from what the client answered during onboarding.
 *  - Family: married / registered partners, or anyone with children or other dependants.
 *  - Properties: 1 when the client owns their home, +1 when they also rent one out
 *    (flagged for review: they may own more).
 *  - AVS/AI: the client or spouse answered "Retired or AHV/IV pensioner".
 */
export function quoteForHousehold({ civilStatus, persons, situations }: HouseholdFacts): Quote {
  const self = persons.find((p) => p.relationship === "self");
  const householdIds = new Set(persons.filter((p) => p.relationship === "self" || p.relationship === "spouse" || p.relationship === "registered_partner").map((p) => p.id));
  const has = (category: string, code: string, scope: "self" | "household") =>
    situations.some((s) => s.category === category && s.code === code && (scope === "self" ? s.personId === self?.id : householdIds.has(s.personId)));

  const family =
    civilStatus === "married" ||
    persons.some((p) => p.relationship !== "self");

  const owner = has("housing", "owner", "self");
  const rentsOut = owner && has("housing", "rents_out", "self");

  const review: ReviewReason[] = [];
  if (has("finance", "securities", "self")) review.push("securities");
  if (has("finance", "abroad", "self")) review.push("abroad");
  if (has("work", "self_employed", "household")) review.push("selfEmployed");
  if (rentsOut) review.push("propertyCount");

  return quote({
    family,
    properties: owner ? (rentsOut ? 2 : 1) : 0,
    avsAi: has("work", "retired", "household"),
    review,
  });
}

/**
 * The price a client sees before paying. Only an agreed price (saved by staff,
 * line by line) can be paid. Before that: the dossier's price plan as an
 * estimate, otherwise the tariff quote.
 */
export type DossierPrice =
  | { source: "agreed"; total: number }
  | { source: "plan"; total: number }
  | ({ source: "quote" } & Quote);

export function dossierPrice(
  d: HouseholdFacts & { agreedPriceChf: string | null; planPriceChf: string | null },
): DossierPrice {
  if (d.agreedPriceChf != null) return { source: "agreed", total: Number(d.agreedPriceChf) };
  if (d.planPriceChf != null) return { source: "plan", total: Number(d.planPriceChf) };
  return { source: "quote", ...quoteForHousehold(d) };
}
