import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { LoginForm } from "@/components/app/login-form";
import { LanguageSwitcher } from "@/components/home/language-switcher";
import { SECTIONS } from "@/components/home/links";
import { Logo } from "@/components/home/ui";
import { DEFAULT_LOCALE, hasLocale, localizedPath, type Locale } from "@/i18n/config";
import { getAppDictionary } from "@/i18n/app";
import { getCurrentUser } from "@/server/auth/current-user";

export async function generateMetadata({ params }: PageProps<"/[lang]/login">): Promise<Metadata> {
  const { lang } = await params;
  const t = await getAppDictionary(hasLocale(lang) ? lang : DEFAULT_LOCALE);
  return { title: `${t.auth.title} · Fiskalis`, robots: { index: false } };
}

/** Already signed in? Go straight to the dossier. */
async function RedirectIfSignedIn({ locale }: { locale: Locale }) {
  if (await getCurrentUser()) redirect(localizedPath(locale, "/dossier"));
  return null;
}

export default async function LoginPage({ params }: PageProps<"/[lang]/login">) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const t = await getAppDictionary(locale);

  return (
    <div className="grid min-h-screen lg:grid-cols-[1fr_1.05fr]">
      <Suspense fallback={null}>
        <RedirectIfSignedIn locale={locale} />
      </Suspense>

      {/* Left: brand panel */}
      <aside className="relative hidden flex-col justify-between overflow-hidden bg-navy p-12 text-cream lg:flex">
        <div>
          <Link href={localizedPath(locale)} className="[&_span]:text-cream">
            <Logo />
          </Link>
          <h1 className="mt-10 max-w-md text-5xl font-bold leading-[1.05] tracking-tight">{t.auth.asideTitle}</h1>
          <p className="mt-4 font-serif text-xl italic text-yellow">{t.auth.asideAccent}</p>
        </div>
      </aside>

      {/* Right: form */}
      <main className="flex flex-col px-5 py-6 sm:px-10">
        <div className="flex items-center justify-between gap-4">
          <Link href={localizedPath(locale)} className="text-[0.95rem] font-semibold underline-offset-4 hover:underline">
            <span aria-hidden="true">← </span>
            {t.auth.backToSite}
          </Link>
          <LanguageSwitcher current={locale} label="Language" variant="pill" />
        </div>

        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-12">
          <h1 className="text-4xl font-bold tracking-tight">{t.auth.title}</h1>
          <p className="mb-8 mt-3 text-[1.05rem] text-ink-muted">{t.auth.intro}</p>
          <LoginForm t={t.auth} locale={locale} />
        </div>

        <p className="text-center text-[0.85rem] text-ink-muted">
          {t.auth.preferPhone}{" "}
          <Link href={`${localizedPath(locale)}#${SECTIONS.download}`} className="font-semibold text-navy underline">
            {t.auth.getApp}
          </Link>{" "}
          {t.auth.sameAccount}
        </p>
        <p className="mt-2 text-center text-[0.8rem] text-ink-muted">{t.common.help}</p>
      </main>
    </div>
  );
}
