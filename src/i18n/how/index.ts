import "server-only";
import type { Locale } from "../config";
import type { HowDictionary } from "./en";

const dictionaries: Record<Locale, () => Promise<HowDictionary>> = {
  en: () => import("./en").then((m) => m.howEn),
  fr: () => import("./fr").then((m) => m.howFr),
  de: () => import("./de").then((m) => m.howDe),
  it: () => import("./it").then((m) => m.howIt),
};

/** Texts of the "How it works" page, loaded on the server only. */
export const getHowDictionary = (locale: Locale) => dictionaries[locale]();
export type { HowDictionary };
