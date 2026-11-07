import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChatIcon, FolderIcon, HomeIcon, PenIcon, UserIcon } from "@/components/app/icons";
import { NavLink } from "@/components/app/nav-link";
import { YearSwitcher } from "@/components/app/year-switcher";
import { Avatar, Logo } from "@/components/home/ui";
import { getAppDictionary, type AppDictionary } from "@/i18n/app";
import { DEFAULT_LOCALE, hasLocale, localizedPath, type Locale } from "@/i18n/config";
import { getCurrentUser, getOverview, getTaxYear } from "@/server/auth/current-user";
import { meService } from "@/server/modules/me";

export const metadata: Metadata = { title: "Fiskalis", robots: { index: false } };

/**
 * Shell of the signed-in app: sidebar on desktop, top bar on phones. The
 * shell itself doesn't wait for the session; the badge and advisor card
 * stream in behind their own <Suspense> boundaries.
 */
export default async function AppLayout({ children, params }: LayoutProps<"/[lang]">) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const t = await getAppDictionary(locale);
  const p = (path: string) => localizedPath(locale, path);

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="flex shrink-0 flex-col bg-navy text-cream lg:sticky lg:top-0 lg:h-screen lg:w-60">
        <div className="flex items-center justify-between px-5 pb-2 pt-5 lg:pb-6">
          <Link href={p("/dossier")} className="[&_span]:text-cream" aria-label="Fiskalis">
            <Logo />
          </Link>
        </div>
        <div className="px-3 pb-3 lg:px-4 lg:pb-5">
          <Suspense fallback={<div className="h-[3.75rem] rounded-xl bg-white/10" />}>
            <YearSlot t={t} locale={locale} />
          </Suspense>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 lg:flex-1 lg:flex-col lg:overflow-visible lg:pb-0">
          <NavLink href={p("/dossier")} icon={<HomeIcon />} label={t.nav.dossier} />
          <NavLink href={p("/files")} icon={<FolderIcon />} label={t.nav.files} />
          <NavLink
            href={p("/messages")}
            icon={<ChatIcon />}
            label={t.nav.messages}
            badge={
              <Suspense fallback={null}>
                <UnreadBadge />
              </Suspense>
            }
          />
          <NavLink href={p("/sign")} icon={<PenIcon />} label={t.nav.sign} />
          <NavLink href={p("/account")} icon={<UserIcon />} label={t.nav.account} />
        </nav>
        <div className="hidden p-3 lg:block">
          <Suspense fallback={<div className="h-16 rounded-2xl bg-white/10" />}>
            <AdvisorCard t={t} locale={locale} />
          </Suspense>
        </div>
      </aside>
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}

async function YearSlot({ t, locale }: { t: AppDictionary; locale: Locale }) {
  const user = await getCurrentUser();
  if (!user) return null;
  const years = await meService().taxYears(user.id, await getTaxYear());
  return <YearSwitcher years={years} t={t} locale={locale} />;
}

async function UnreadBadge() {
  const user = await getCurrentUser();
  if (!user) return null;
  const n = await meService().unreadCount(user.id, await getTaxYear());
  return n > 0 ? (
    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-orange px-1.5 text-[0.75rem] font-bold text-navy">{n}</span>
  ) : null;
}

async function AdvisorCard({ t, locale }: { t: AppDictionary; locale: Locale }) {
  const user = await getCurrentUser();
  if (!user) return null;
  const { advisor } = await getOverview(user.id);
  return (
    <Link href={localizedPath(locale, "/messages")} className="flex items-center gap-3 rounded-2xl bg-white/10 p-3 hover:bg-white/15">
      <Avatar name={advisor?.name ?? "F"} size={40} />
      <span className="min-w-0">
        <span className="block truncate font-semibold">{advisor?.name ?? t.nav.noAdvisor}</span>
        <span className="block truncate text-[0.8rem] text-cream/75">{advisor ? t.nav.advisorRole : t.nav.noAdvisorHint}</span>
      </span>
    </Link>
  );
}
