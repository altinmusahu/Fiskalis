import "server-only";
import type { Locale } from "../config";
import type { AppDictionary } from "./en";

const dictionaries: Record<Locale, () => Promise<AppDictionary>> = {
  en: () => import("./en").then((m) => m.appEn),
  fr: () => import("./fr").then((m) => m.appFr),
  de: () => import("./de").then((m) => m.appDe),
  it: () => import("./it").then((m) => m.appIt),
};

/** Texts of the signed-in web app, loaded on the server only. */
export const getAppDictionary = (locale: Locale) => dictionaries[locale]();
export type { AppDictionary };
