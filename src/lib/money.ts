/**
 * Money arithmetic in whole centimes. Amounts travel as decimal strings
 * ("119.00", as in the database); never add or compare them as floats.
 */
export function toCents(amount: string): number {
  const m = /^(-?)(\d{1,12})(?:\.(\d{1,2}))?$/.exec(amount.trim());
  if (!m) throw new RangeError("Not an amount in CHF");
  const cents = Number(m[2]) * 100 + Number((m[3] ?? "").padEnd(2, "0"));
  return m[1] && cents ? -cents : cents;
}

/** 11900 → "119.00" */
export function fromCents(cents: number): string {
  const abs = Math.abs(cents);
  return `${cents < 0 ? "-" : ""}${Math.floor(abs / 100)}.${String(abs % 100).padStart(2, "0")}`;
}

/** Prices are multiples of 5 centimes: Payrexx rejects other TWINT refunds. */
export const PRICE_STEP_CENTS = 5;
export const isPriceStep = (cents: number) => cents % PRICE_STEP_CENTS === 0;

export const sumLines = (lines: { quantity: number; unitPriceChf: string }[]) =>
  lines.reduce((sum, l) => sum + l.quantity * toCents(l.unitPriceChf), 0);
