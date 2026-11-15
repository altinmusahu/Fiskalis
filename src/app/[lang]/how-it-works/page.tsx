import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Footer } from "@/components/home/footer";
import { Pillar } from "@/components/home/pillar";
import { Header } from "@/components/home/header";
import { StoreBadges } from "@/components/home/store-badges";
import { Accent, CheckIcon, Zigzag } from "@/components/home/ui";
import {
  CodeScreen,
  DossierScreen,
  HouseholdScreen,
  PaperworkScreen,
  Phone,
  SignInScreen,
  SituationsScreen,
  WelcomeScreen,
} from "@/components/how/phone-screens";
import { getAppDictionary } from "@/i18n/app";
import { DEFAULT_LOCALE, HTML_LANG, LOCALES, hasLocale, localizedPath } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { getDictionary } from "@/i18n/get-dictionary";
import { getHowDictionary } from "@/i18n/how";

/** Example data shown in the mockups (as in the design), not the current year. */
const EXAMPLE_YEAR = 2027;

export async function generateMetadata({ params }: PageProps<"/[lang]/how-it-works">): Promise<Metadata> {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const t = await getHowDictionary(locale);
  return {
    title: t.meta.title,
    description: t.meta.description,
    alternates: {
      canonical: localizedPath(locale, "/how-it-works"),
      languages: {
        ...Object.fromEntries(LOCALES.map((l) => [HTML_LANG[l], localizedPath(l, "/how-it-works")])),
        "x-default": localizedPath("en", "/how-it-works"),
      },
    },
  };
}

export default async function HowItWorksPage({ params }: PageProps<"/[lang]/how-it-works">) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const [t, home, app] = await Promise.all([getHowDictionary(locale), getDictionary(locale), getAppDictionary(locale)]);
  const s = t.screens;
  const step = (n: number) => fmt(t.stepLabel, { n });

  return (
    <>
      <Header t={home.nav} locale={locale} />
      <main>
        {/* Hero */}
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 lg:grid-cols-[1.1fr_1fr] lg:pb-24 lg:pt-14">
          <div>
            <p className="inline-block rounded-full bg-white px-4 py-1.5 text-[0.8rem] font-semibold shadow-sm">{t.hero.eyebrow}</p>
            <h1 className="mt-6 text-[2.6rem] font-bold leading-[1.04] tracking-tight sm:text-6xl">
              {t.hero.title} <Accent>{t.hero.titleAccent}</Accent>
            </h1>
            <p className="mt-6 max-w-xl text-[1.05rem] leading-relaxed text-ink-muted">{t.hero.lead}</p>
            <StoreBadges t={home.stores} size="lg" className="mt-8" />
            <p className="mt-4 text-[0.95rem] text-ink-muted">
              {t.hero.web}{" "}
              <Link href={localizedPath(locale, "/login")} className="font-semibold text-navy underline underline-offset-4">
                {t.hero.webLink}
              </Link>
            </p>
          </div>
          <div className="relative mx-auto">
            <div className="absolute -right-10 top-16 h-72 w-72 rounded-full bg-yellow" aria-hidden="true" />
            <Phone label={t.steps.welcome.title} className="relative rotate-[3deg]">
              <WelcomeScreen s={s} locale={locale} />
            </Phone>
          </div>
        </section>

        <StepSection
          kicker={t.steps.welcome.kicker}
          title={t.steps.welcome.title}
          text={t.steps.welcome.text}
          points={t.steps.welcome.points}
          tone="white"
          phones={
            <Phone label={t.steps.signIn.title} className="-rotate-[2deg]">
              <SignInScreen s={s} a={app} locale={locale} />
            </Phone>
          }
        />
        <StepSection
          kicker={t.steps.signIn.kicker}
          title={t.steps.signIn.title}
          text={t.steps.signIn.text}
          points={t.steps.signIn.points}
          reverse
          phones={
            <Phone label={app.auth.codeTitle} className="rotate-[2deg]">
              <CodeScreen s={s} a={app} />
            </Phone>
          }
        />
        <StepSection
          kicker={step(1)}
          title={t.steps.dossier.title}
          text={t.steps.dossier.text}
          points={t.steps.dossier.points}
          tone="white"
          phones={
            <Phone label={t.steps.dossier.title}>
              <DossierScreen a={app} year={EXAMPLE_YEAR} />
            </Phone>
          }
        />
        <StepSection
          kicker={step(2)}
          title={t.steps.household.title}
          text={t.steps.household.text}
          points={t.steps.household.points}
          reverse
          phones={
            <Phone label={t.steps.household.title}>
              <HouseholdScreen s={s} a={app} />
            </Phone>
          }
        />
        <StepSection
          kicker={step(3)}
          title={t.steps.situations.title}
          text={t.steps.situations.text}
          points={t.steps.situations.points}
          tone="white"
          phones={
            <Phone label={t.steps.situations.title}>
              <SituationsScreen s={s} a={app} year={EXAMPLE_YEAR} />
            </Phone>
          }
        />
        <StepSection
          kicker={step(4)}
          title={t.steps.paperwork.title}
          text={t.steps.paperwork.text}
          points={t.steps.paperwork.points}
          reverse
          phones={
            <Phone label={t.steps.paperwork.title}>
              <PaperworkScreen s={s} a={app} />
            </Phone>
          }
        />

        {/* After onboarding: reuses the homepage's step cards */}
        <section className="mt-6">
          <Zigzag color="var(--color-navy)" direction="up" />
          <div className="bg-navy text-cream">
            <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6">
              <div className="grid gap-6 lg:grid-cols-[1fr_24rem] lg:items-end">
                <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
                  {t.after.title} <Accent className="text-yellow">{t.after.titleAccent}</Accent>
                </h2>
                <p className="text-[0.95rem] leading-relaxed text-cream/80">{t.after.text}</p>
              </div>
              <ol className="mt-12 grid gap-5 md:grid-cols-3">
                {home.steps.items.slice(1).map((item, i) => (
                  <li key={item.title} className={`rounded-2xl p-6 text-navy shadow-lg ${i === 2 ? "bg-yellow" : "bg-cream"}`}>
                    <span className="font-serif text-3xl text-orange-deep">{i + 2}</span>
                    <h3 className="mt-3 text-lg font-semibold leading-snug">{item.title}</h3>
                    <p className="mt-3 text-[0.9rem] leading-relaxed text-ink-muted">{item.text}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        </section>

        <Pillar t={home.pillar} locale={locale} />

        {/* Call to action */}
        <section className="mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 lg:py-28">
          <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">{t.cta.title}</h2>
          <p className="mx-auto mt-4 max-w-xl text-[1.05rem] text-ink-muted">{t.cta.text}</p>
          <div className="mt-8 flex flex-col items-center gap-4">
            <StoreBadges t={home.stores} size="lg" className="justify-center" />
            <Link
              href={localizedPath(locale, "/login")}
              className="inline-flex min-h-12 items-center rounded-xl border-2 border-navy px-6 font-semibold hover:bg-white"
            >
              {t.cta.web} →
            </Link>
          </div>
        </section>
      </main>
      <Footer t={home.footer} stores={home.stores} locale={locale} languageLabel={home.nav.languageLabel} />
    </>
  );
}

function StepSection({
  kicker,
  title,
  text,
  points,
  phones,
  reverse = false,
  tone = "cream",
}: {
  kicker: string;
  title: string;
  text: string;
  points: string[];
  phones: ReactNode;
  reverse?: boolean;
  tone?: "cream" | "white";
}) {
  return (
    <section className={tone === "white" ? "bg-white" : ""}>
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:gap-20 lg:py-20">
        <div className={reverse ? "lg:order-2" : ""}>
          <p className="text-[0.8rem] font-bold uppercase tracking-wider text-orange-deep">{kicker}</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight sm:text-4xl">{title}</h2>
          <p className="mt-4 max-w-lg text-[1.05rem] leading-relaxed text-ink-muted">{text}</p>
          <ul className="mt-6 flex flex-col gap-3">
            {points.map((p) => (
              <li key={p} className="flex items-start gap-3">
                <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-green" />
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className={`flex justify-center ${reverse ? "lg:order-1" : ""}`}>{phones}</div>
      </div>
    </section>
  );
}
