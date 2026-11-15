import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/home/footer";
import { Header } from "@/components/home/header";
import { HTML_LANG, LOCALES, hasLocale, localizedPath } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";
import { legalNotice, publicLabels, publicPages, type PublicPageKey } from "@/i18n/public-pages";

export type PublicProps = { params: Promise<{ lang: string }> };
export async function publicMetadata({ params }: PublicProps, page: PublicPageKey): Promise<Metadata> {
  const { lang } = await params;
  if (!hasLocale(lang)) return {};
  const t = publicPages[lang][page];
  const path = `/${page}`;
  return {
    title: `${t.title} · Fiskalis`, description: t.description,
    alternates: { canonical: localizedPath(lang, path), languages: {
      ...Object.fromEntries(LOCALES.map(l => [HTML_LANG[l], localizedPath(l, path)])),
      "x-default": localizedPath("en", path),
    } },
    openGraph: { title: `${t.title} · Fiskalis`, description: t.description, url: localizedPath(lang, path), locale: HTML_LANG[lang], type: "website" },
    // Draft legal notices must not be presented as final policies in search results.
    ...(page === "privacy" || page === "terms" || page === "cookies" ? { robots: { index: false, follow: true } } : {}),
  };
}

export async function PublicPage({ params, page }: PublicProps & { page: PublicPageKey }) {
  const { lang } = await params;
  if (!hasLocale(lang)) notFound();
  const home = await getDictionary(lang);
  const t = publicPages[lang][page];
  const labels = publicLabels[lang];
  const legal = page === "privacy" || page === "terms" || page === "cookies";
  return <>
    <Header t={home.nav} locale={lang} />
    <main className="mx-auto w-full max-w-4xl px-4 pb-20 pt-10 sm:px-6 lg:pt-16">
      <nav aria-label={labels.home} className="mb-8 text-sm text-ink-muted"><Link href={localizedPath(lang)} className="underline underline-offset-4">{labels.home}</Link><span aria-hidden="true"> / </span>{t.title}</nav>
      <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{t.title}</h1>
      <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-muted">{t.description}</p>
      {legal && <p className="mt-8 rounded-2xl border border-navy/15 bg-yellow/40 p-5 text-sm leading-relaxed">{legalNotice[lang]}</p>}
      <div className="mt-10 space-y-4">
        {t.sections.map((section, index) => page === "faq" ? <details key={section.title} open={index === 0} className="rounded-2xl bg-white p-6 shadow-sm">
          <summary className="cursor-pointer text-lg font-semibold">{section.title}</summary>
          <p className="mt-4 leading-relaxed text-ink-muted">{section.text}</p>
        </details> : <section key={section.title} className="rounded-2xl bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-xl font-semibold">{section.title}</h2>
          <p className="mt-4 leading-relaxed text-ink-muted">{section.text}</p>
        </section>)}
      </div>
      <nav aria-label={labels.related} className="mt-12 flex flex-wrap gap-x-6 gap-y-3 border-t border-navy/15 pt-6 text-sm font-semibold">
        <Link href={localizedPath(lang, "/how-it-works")} className="underline underline-offset-4">{home.nav.links.find(l => l.section === "howItWorks")?.label}</Link>
        {(["faq", "referrals", "privacy", "terms"] as const).filter(p => p !== page).map(p => <Link key={p} href={localizedPath(lang, `/${p}`)} className="underline underline-offset-4">{publicPages[lang][p].title}</Link>)}
      </nav>
      <Link href={localizedPath(lang, "/login")} className="mt-8 inline-flex rounded-xl bg-navy px-6 py-4 font-semibold text-white hover:bg-navy-soft">{labels.start}</Link>
    </main>
    <Footer t={home.footer} stores={home.stores} locale={lang} languageLabel={home.nav.languageLabel} />
  </>;
}
