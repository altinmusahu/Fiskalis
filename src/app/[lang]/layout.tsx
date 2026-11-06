import type { Metadata } from "next";
import { Lora, Poppins } from "next/font/google";
import { notFound } from "next/navigation";
import { HTML_LANG, LOCALES, hasLocale } from "@/i18n/config";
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
  metadataBase: new URL(process.env.SITE_URL ?? "http://localhost:3000"),
};

/** Every language is prerendered at build time. */
export function generateStaticParams() {
  return LOCALES.map((lang) => ({ lang }));
}

/** Root layout for all pages. API routes (app/api) don't use it. */
export default async function RootLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();

  return (
    <html lang={HTML_LANG[lang]} className={`${poppins.variable} ${lora.variable} h-full antialiased`}>
      {/* overflow-x-clip: tilted decorations must never cause sideways scrolling on phones */}
      <body className="min-h-full flex flex-col overflow-x-clip font-sans">{children}</body>
    </html>
  );
}
