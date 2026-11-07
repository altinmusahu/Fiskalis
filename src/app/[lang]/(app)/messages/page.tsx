import Link from "next/link";
import { Suspense } from "react";
import { Chat } from "@/components/app/chat";
import { Skeleton } from "@/components/app/ui";
import { Avatar } from "@/components/home/ui";
import { getAppDictionary } from "@/i18n/app";
import { DEFAULT_LOCALE, hasLocale, localizedPath, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { requireOnboardedUser } from "@/server/auth/current-user";
import { meService } from "@/server/modules/me";

export default async function MessagesPage({ params }: PageProps<"/[lang]/messages">) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <Suspense fallback={<Skeleton className="h-[34rem]" />}>
        <Messages locale={locale} />
      </Suspense>
    </div>
  );
}

async function Messages({ locale }: { locale: Locale }) {
  const { user, overview } = await requireOnboardedUser(locale);
  const service = meService();
  const [t, messages, checklist] = await Promise.all([
    getAppDictionary(locale),
    service.messages(user.id, overview.taxYear),
    service.checklist(user.id, overview.taxYear, locale),
  ]);
  const advisorName = overview.advisor?.name ?? t.nav.noAdvisor;
  const missing = checklist.items.filter((i) => i.status === "missing" || i.status === "redo");

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <h1 className="sr-only">{t.messages.title}</h1>
      <Chat
        initial={messages}
        t={{ messages: t.messages, files: t.files, common: t.common }}
        locale={locale}
        advisorName={advisorName}
        advisorHeader={
          <div className="flex items-center gap-3">
            <Avatar name={advisorName} size={44} />
            <div>
              <p className="text-lg font-bold">{advisorName}</p>
              <p className="text-[0.8rem] text-ink-muted">{overview.advisor ? `${t.nav.advisorRole} · FR · DE · EN` : t.nav.noAdvisorHint}</p>
            </div>
          </div>
        }
      />
      <aside className="flex flex-col gap-4">
        <section className="flex flex-col items-center rounded-3xl bg-white p-6 text-center shadow-sm">
          <Avatar name={advisorName} size={120} />
          <p className="mt-4 text-xl font-bold">{advisorName}</p>
          <p className="mt-1 text-[0.9rem] text-ink-muted">{fmt(t.messages.about, { year: overview.taxYear })}</p>
        </section>
        <section className="rounded-3xl bg-white p-6 shadow-sm">
          <h2 className="font-semibold">{t.messages.stillMissing}</h2>
          {missing.length === 0 ? (
            <p className="mt-2 text-ink-muted">{t.messages.allIn}</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2 text-[0.95rem]">
              {missing.slice(0, 8).map((i) => <li key={i.id}>{i.label}</li>)}
            </ul>
          )}
          <Link href={localizedPath(locale, "/dossier")} className="mt-4 inline-block font-semibold underline underline-offset-4">
            {t.messages.openChecklist}
          </Link>
        </section>
      </aside>
    </div>
  );
}
