import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Advisor } from "@/components/home/advisor";
import { Faq } from "@/components/home/faq";
import { Fiskabox } from "@/components/home/fiskabox";
import { Footer } from "@/components/home/footer";
import { Header } from "@/components/home/header";
import { NoPassword } from "@/components/home/no-password";
import { Hero } from "@/components/home/hero";
import { Pillar } from "@/components/home/pillar";
import { Pricing } from "@/components/home/pricing";
import { Referral } from "@/components/home/referral";
import { Steps } from "@/components/home/steps";
import { HTML_LANG, LOCALES, hasLocale, localizedPath } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

export async function generateMetadata({ params }: PageProps<"/[lang]">): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = await getDictionary(lang);
  return {
    title: t.meta.title,
    description: t.meta.description,
    alternates: {
      canonical: localizedPath(lang),
      // hreflang links so search engines show the right language
      languages: {
        ...Object.fromEntries(LOCALES.map((l) => [HTML_LANG[l], localizedPath(l)])),
        "x-default": localizedPath("en"),
      },
    },
    openGraph: { title: t.meta.title, description: t.meta.description, locale: HTML_LANG[lang] },
  };
}

export default async function Home({ params }: PageProps<"/[lang]">) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const t = await getDictionary(lang);

  return (
    <>
      <Header t={t.nav} locale={lang} />
      <main>
        <Hero t={t.hero} stores={t.stores} />
        <Steps t={t.steps} />
        <Advisor t={t.advisor} />
        <Fiskabox t={t.fiskabox} />
        <NoPassword t={t.noPassword} stores={t.stores} locale={lang} />
        <Pillar t={t.pillar} />
        <Pricing t={t.pricing} />
        <Referral t={t.referral} />
        <Faq t={t.faq} />
      </main>
      <Footer t={t.footer} stores={t.stores} locale={lang} languageLabel={t.nav.languageLabel} />
    </>
  );
}
