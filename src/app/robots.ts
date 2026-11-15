import type { MetadataRoute } from "next";
import { LOCALES, localizedPath } from "@/i18n/config";
import { siteUrl } from "@/lib/site-url";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/admin/", ...LOCALES.flatMap(l => ["/login", "/onboarding", "/dossier", "/files", "/messages", "/sign", "/account"].map(p => localizedPath(l, p)))] },
    sitemap: `${siteUrl}/sitemap.xml`,
  };
}
