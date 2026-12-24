import Link from "next/link";
import { Suspense } from "react";
import { Checklist, SubmitCard } from "@/components/app/checklist";
import { CancelDossier, CancelledDossier } from "@/components/app/cancel-dossier";
import { cancellationDates } from "@/components/app/cancellation-dates";
import { PhoneIcon } from "@/components/app/icons";
import { Skeleton } from "@/components/app/ui";
import { Avatar } from "@/components/home/ui";
import { getAppDictionary } from "@/i18n/app";
import { DEFAULT_LOCALE, hasLocale, localizedPath, type Locale } from "@/i18n/config";
import { cantonName, fmt, formatDate, relativeDay } from "@/i18n/format";
import { requireOnboardedUser } from "@/server/auth/current-user";
import { env } from "@/server/config/env";
import { getDb } from "@/server/db/client";
import { cancellationsService } from "@/server/modules/cancellations";
import { MeRepository, meService } from "@/server/modules/me";

const STAGES = ["draft", "submitted", "in_progress", "completed"] as const;

export default async function DossierPage({ params }: PageProps<"/[lang]/dossier">) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Dossier locale={locale} />
    </Suspense>
  );
}

function PageSkeleton() {
  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 p-6 lg:p-10">
      <Skeleton className="h-16 w-80" />
      <Skeleton className="h-32" />
      <Skeleton className="h-96" />
    </div>
  );
}

async function Dossier({ locale }: { locale: Locale }) {
  const { user, overview } = await requireOnboardedUser(locale);
  const service = meService();
  const repo = new MeRepository(getDb());
  const [t, checklist, messages, cantons, cancellation] = await Promise.all([
    getAppDictionary(locale),
    (async () => {
      await service.syncChecklist(user.id, overview.taxYear);
      return service.checklist(user.id, overview.taxYear, locale);
    })(),
    overview.dossier ? repo.listMessages(overview.dossier.id) : Promise.resolve([]),
    repo.listCantons(),
    cancellationsService().overview(user.id, overview.dossier!.id),
  ]);
  const dossier = overview.dossier!;
  const d = t.dossier;
  const canton = cantons.find((c) => c.code.trim() === dossier.cantonCode);
  const advisorName = overview.advisor?.name ?? d.advisorFallback;
  const lastAdvisorMessage = [...messages].reverse().find((m) => m.senderId !== user.id);
  const stage = STAGES.indexOf(dossier.status as (typeof STAGES)[number]);
  const cancelled = dossier.status === "cancelled";
  const cancelDates = cancellationDates(cancellation, locale);
  const messagesPath = localizedPath(locale, "/messages");
  const firstName = overview.self?.firstName ?? "";

  return (
    <div className="mx-auto flex max-w-6xl flex-col gap-6 px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <header className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="font-serif text-lg italic">{fmt(d.hi, { name: firstName })}</p>
          <h1 className="text-4xl font-bold tracking-tight">{fmt(d.title, { year: overview.taxYear })}</h1>
        </div>
        <p className="text-[0.85rem] text-ink-muted">
          {[canton && cantonName(canton, locale), dossier.town, dossier.clientType === "new" ? d.clientNew : d.clientReturning].filter(Boolean).join(" · ")}
        </p>
      </header>

      {/* Progress banner */}
      {cancelled ? (
        <CancelledDossier data={cancellation} dates={cancelDates} t={t.cancel} onboardingPath={localizedPath(locale, "/onboarding")} messagesPath={messagesPath} />
      ) : (
        <section className="relative overflow-hidden rounded-3xl bg-navy px-6 py-6 text-cream sm:px-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <p className="flex items-baseline gap-3">
              {checklist.counts.todo > 0 ? (
                <>
                  <span className="text-5xl font-bold">{checklist.counts.todo}</span>
                  <span className="max-w-[7rem] font-semibold leading-tight">{d.toGo}</span>
                </>
              ) : (
                <span className="text-xl font-bold">{d.allIn}</span>
              )}
            </p>
            <ol className="grid flex-1 grid-cols-4 gap-2 sm:max-w-xl">
              {STAGES.map((s, i) => (
                <li key={s} className="flex flex-col gap-1.5">
                  <span className={`h-1.5 rounded-full ${i <= stage ? "bg-orange" : "bg-white/20"}`} />
                  <span className={`text-[0.75rem] ${i === stage ? "font-semibold text-cream" : "text-cream/70"}`}>{t.dossierStatus[s]}</span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Checklist items={checklist.items} t={t} maxMb={env().MAX_UPLOAD_SIZE_MB} editable={!["completed", "cancelled"].includes(dossier.status)} />

        <div className="flex flex-col gap-4">
          <Link href={localizedPath(locale, "/messages")} className="block rounded-3xl bg-white p-5 shadow-sm hover:shadow-md">
            <div className="flex items-center gap-3">
              <Avatar name={overview.advisor?.name ?? "F"} size={40} />
              <div>
                <p className="font-semibold">{overview.advisor?.name ?? t.nav.noAdvisor}</p>
                {lastAdvisorMessage && (
                  <p className="text-[0.8rem] text-ink-muted">{relativeDay(lastAdvisorMessage.createdAt, locale, t.files.today, t.files.yesterday)}</p>
                )}
              </div>
            </div>
            <p className="mt-3 rounded-xl bg-sand px-4 py-3 text-[0.9rem]">
              {lastAdvisorMessage?.body ?? d.advisorQuiet}
            </p>
          </Link>

          {!cancelled && (
            <SubmitCard
              t={d}
              done={checklist.counts.received}
              total={checklist.counts.total}
              status={dossier.status}
              submittedAt={dossier.submittedAt ? formatDate(dossier.submittedAt, locale) : null}
              advisorName={advisorName}
            />
          )}

          <div className="flex items-start gap-3 rounded-3xl bg-yellow p-5">
            <PhoneIcon className="h-8 w-8 shrink-0" />
            <p className="text-[0.9rem]">{d.appCard}</p>
          </div>

          <CancelDossier data={cancellation} dates={cancelDates} t={t.cancel} messagesPath={messagesPath} />
        </div>
      </div>
    </div>
  );
}
