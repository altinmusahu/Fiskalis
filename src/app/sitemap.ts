import type { MetadataRoute } from "next";
import { HTML_LANG, LOCALES, localizedPath } from "@/i18n/config";
import { siteUrl } from "@/lib/site-url";

export default function sitemap(): MetadataRoute.Sitemap {
  // Legal drafts are noindex until the operator confirms the final policies.
  return ["", "/how-it-works", "/faq", "/referrals"].flatMap(path => LOCALES.map(locale => ({
    url: `${siteUrl}${localizedPath(locale, path)}`,
    alternates: { languages: {
      ...Object.fromEntries(LOCALES.map(l => [HTML_LANG[l], `${siteUrl}${localizedPath(l, path)}`])),
      "x-default": `${siteUrl}${localizedPath("en", path)}`,
    } },
  })));
}
