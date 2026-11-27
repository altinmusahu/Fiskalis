import type { Locale } from "./config";
import { HTML_LANG } from "./config";

/** Fills `{name}` placeholders: fmt("Hi {name}", { name: "Léa" }). */
export function fmt(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in vars ? String(vars[k]) : m));
}

/**
 * Swiss price notation, the same in every language: "CHF 79.–", "CHF 1’190.–",
 * "CHF 49.90". `sign` adds "+ " / "− " for supplements and discounts.
 */
export function formatChf(amount: number | string, opts: { sign?: boolean } = {}): string {
  const value = typeof amount === "string" ? Number(amount) : amount;
  const abs = Math.abs(value);
  const whole = Number.isInteger(Math.round(abs * 100) / 100);
  // Grouped by hand: ICU versions disagree on the de-CH separator (' vs ’).
  const [int, dec] = abs.toFixed(whole ? 0 : 2).split(".");
  const number = int.replace(/\B(?=(\d{3})+(?!\d))/g, "’") + (dec ? `.${dec}` : "");
  const sign = value < 0 ? "− " : opts.sign && value > 0 ? "+ " : "";
  return `${sign}CHF ${number}${whole ? ".–" : ""}`;
}

/** 03.11.2026 in every language (Swiss style). */
export function formatDate(iso: string | Date, locale: Locale): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat(HTML_LANG[locale] === "en" ? "de-CH" : HTML_LANG[locale], {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  }).format(d);
}

export function formatTime(iso: string | Date, locale: Locale): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  return new Intl.DateTimeFormat(HTML_LANG[locale], { hour: "2-digit", minute: "2-digit" }).format(d);
}

/** "Today" / "Yesterday" / 03.11.2026 */
export function relativeDay(iso: string | Date, locale: Locale, today: string, yesterday: string): string {
  const d = typeof iso === "string" ? new Date(iso) : iso;
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(new Date()) - startOf(d)) / 86_400_000);
  if (diff === 0) return today;
  if (diff === 1) return yesterday;
  return formatDate(d, locale);
}

/** Canton names in German and Italian (the database has French and English). */
export const CANTON_NAMES_DE_IT: Record<string, { de: string; it: string }> = {
  AG: { de: "Aargau", it: "Argovia" },
  AI: { de: "Appenzell Innerrhoden", it: "Appenzello Interno" },
  AR: { de: "Appenzell Ausserrhoden", it: "Appenzello Esterno" },
  BE: { de: "Bern", it: "Berna" },
  BL: { de: "Basel-Landschaft", it: "Basilea Campagna" },
  BS: { de: "Basel-Stadt", it: "Basilea Città" },
  FR: { de: "Freiburg", it: "Friburgo" },
  GE: { de: "Genf", it: "Ginevra" },
  GL: { de: "Glarus", it: "Glarona" },
  GR: { de: "Graubünden", it: "Grigioni" },
  JU: { de: "Jura", it: "Giura" },
  LU: { de: "Luzern", it: "Lucerna" },
  NE: { de: "Neuenburg", it: "Neuchâtel" },
  NW: { de: "Nidwalden", it: "Nidvaldo" },
  OW: { de: "Obwalden", it: "Obvaldo" },
  SG: { de: "St. Gallen", it: "San Gallo" },
  SH: { de: "Schaffhausen", it: "Sciaffusa" },
  SO: { de: "Solothurn", it: "Soletta" },
  SZ: { de: "Schwyz", it: "Svitto" },
  TG: { de: "Thurgau", it: "Turgovia" },
  TI: { de: "Tessin", it: "Ticino" },
  UR: { de: "Uri", it: "Uri" },
  VD: { de: "Waadt", it: "Vaud" },
  VS: { de: "Wallis", it: "Vallese" },
  ZG: { de: "Zug", it: "Zugo" },
  ZH: { de: "Zürich", it: "Zurigo" },
};

export function cantonName(c: { code: string; nameFr: string; nameEn: string }, locale: Locale): string {
  const code = c.code.trim();
  if (locale === "fr") return c.nameFr;
  if (locale === "en") return c.nameEn;
  return CANTON_NAMES_DE_IT[code]?.[locale] ?? c.nameEn;
}
