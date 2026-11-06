import "server-only";
import type { Locale } from "./config";
import type { Dictionary } from "./types";

// Loaded on the server only: translations never reach the client bundle.
const dictionaries: Record<Locale, () => Promise<Dictionary>> = {
  en: () => import("./dictionaries/en").then((m) => m.en),
  fr: () => import("./dictionaries/fr").then((m) => m.fr),
  de: () => import("./dictionaries/de").then((m) => m.de),
  it: () => import("./dictionaries/it").then((m) => m.it),
};

export const getDictionary = (locale: Locale) => dictionaries[locale]();
