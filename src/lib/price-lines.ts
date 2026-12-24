/** One line of a dossier's price, as edited by staff and shown to the client. */
export type PriceLine = {
  pricePlanId: string | null;
  kind: "base" | "addon" | "discount" | "adjustment";
  label: string;
  quantity: number;
  unitPriceChf: string;
};

/** A price plan's name in the client's language (German and Italian fall back to English). */
export function planName(p: { nameFr: string; nameEn: string; nameDe: string | null; nameIt: string | null }, language: string): string {
  if (language === "fr") return p.nameFr;
  return (language === "de" ? p.nameDe : language === "it" ? p.nameIt : null) || p.nameEn;
}
