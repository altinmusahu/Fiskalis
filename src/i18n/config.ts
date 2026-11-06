/**
 * Supported languages. English is the default and has no URL prefix:
 *   /    → English      /fr → French      /de → German      /it → Italian
 * src/proxy.ts rewrites unprefixed URLs to the English route internally and
 * redirects /en/... to the unprefixed URL, so each page has one address.
 */
export const LOCALES = ["en", "fr", "de", "it"] as const;
export type Locale = (typeof LOCALES)[number];
export const DEFAULT_LOCALE: Locale = "en";

export const hasLocale = (value: string): value is Locale => (LOCALES as readonly string[]).includes(value);

/** Value for <html lang>: Swiss variants for the national languages. */
export const HTML_LANG: Record<Locale, string> = {
  en: "en",
  fr: "fr-CH",
  de: "de-CH",
  it: "it-CH",
};

/** Each language's name in that language (for the switcher). */
export const LOCALE_NAMES: Record<Locale, string> = {
  en: "English",
  fr: "Français",
  de: "Deutsch",
  it: "Italiano",
};

/** "/" + locale → public URL, e.g. ("fr", "/") → "/fr", ("en", "/pricing") → "/pricing". */
export function localizedPath(locale: Locale, path = "/"): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (locale === DEFAULT_LOCALE) return clean;
  return clean === "/" ? `/${locale}` : `/${locale}${clean}`;
}

/** Splits a public pathname into its locale and the rest, e.g. "/de/x" → { locale: "de", path: "/x" }. */
export function parsePathname(pathname: string): { locale: Locale; path: string } {
  const [, first = "", ...rest] = pathname.split("/");
  if (hasLocale(first) && first !== DEFAULT_LOCALE) {
    return { locale: first, path: `/${rest.join("/")}` };
  }
  return { locale: DEFAULT_LOCALE, path: pathname || "/" };
}
