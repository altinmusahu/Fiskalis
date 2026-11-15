import { siteUrl } from "@/lib/site-url";
import type { Metadata } from "next";
import { Lora, Poppins } from "next/font/google";
import { DEFAULT_LOCALE, HTML_LANG, LOCALES, hasLocale } from "@/i18n/config";
import "../globals.css";

const poppins = Poppins({
  variable: "--font-poppins",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const lora = Lora({
  variable: "--font-lora",
  subsets: ["latin"],
  style: ["normal", "italic"],
});

export const metadata: Metadata = {
  // Absolute base for canonical / hreflang URLs. Set SITE_URL in production.
  metadataBase: new URL(siteUrl),
};

/** Every language is prerendered at build time. */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

/** Root layout for all pages. API routes (app/api) don't use it. */
export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  // Don't call notFound() here: a root layout that throws can't render the
  // 404 page either (and breaks dev validation). Unknown values only reach
  // this layout for 404s (e.g. /.well-known/...), which page.tsx and
  // [...rest] handle; they just get English <html lang>.
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;

  return (
    <html lang={HTML_LANG[locale]} className={`${poppins.variable} ${lora.variable} h-full antialiased`}>
      {/* overflow-x-clip: tilted decorations must never cause sideways scrolling on phones */}
      <body className="min-h-full flex flex-col overflow-x-clip font-sans">{children}</body>
    </html>
  );
}
