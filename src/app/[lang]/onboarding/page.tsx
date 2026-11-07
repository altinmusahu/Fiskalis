import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { OnboardingWizard, type SpouseWork, type WizardInitial } from "@/components/app/onboarding-wizard";
import { Skeleton } from "@/components/app/ui";
import { YearSwitcher } from "@/components/app/year-switcher";
import { getAppDictionary } from "@/i18n/app";
import { DEFAULT_LOCALE, hasLocale, localizedPath, type Locale } from "@/i18n/config";
import { cantonName } from "@/i18n/format";
import { getOverview, requireUser } from "@/server/auth/current-user";
import { getDb } from "@/server/db/client";
import { MeRepository, meService } from "@/server/modules/me";

export const metadata: Metadata = { title: "Fiskalis", robots: { index: false } };

export default async function OnboardingPage({ params }: PageProps<"/[lang]/onboarding">) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  return (
    <Suspense fallback={<div className="mx-auto max-w-6xl p-10"><Skeleton className="h-96" /></div>}>
      <Onboarding locale={locale} />
    </Suspense>
  );
}

async function Onboarding({ locale }: { locale: Locale }) {
  const user = await requireUser(locale);
  const [t, overview] = await Promise.all([getAppDictionary(locale), getOverview(user.id)]);
  if (overview.dossier && overview.dossier.status !== "draft") redirect(localizedPath(locale, "/dossier"));

  const repo = new MeRepository(getDb());
  // A new tax year starts from the most recent other dossier (address, civil
  // status, situations) so the client only corrects what changed.
  const previous = overview.dossier
    ? undefined
    : (await repo.listDossiers(user.id)).find((d) => d.taxYear !== overview.taxYear);
  const dossier = overview.dossier ?? (previous ? await repo.findDossier(user.id, previous.taxYear) : undefined) ?? null;
  const [cantons, situations, checklistCount, consents, years] = await Promise.all([
    repo.listCantons(),
    dossier ? repo.listSituations(dossier.id) : Promise.resolve([]),
    meService().syncChecklist(user.id, overview.taxYear),
    repo.listConsents(user.id),
    meService().taxYears(user.id, overview.taxYear),
  ]);

  const { persons, self } = overview;
  const spouse = persons.find((p) => p.relationship === "spouse");
  const mine = (category: string) => situations.filter((s) => s.personId === self?.id && s.category === category).map((s) => s.code);
  const housing = mine("housing");

  const initial: WizardInitial = {
    step: overview.onboarding.nextStep ?? 1,
    taxYear: overview.taxYear,
    checklistCount,
    cantons: cantons
      .map((c) => ({ code: c.code.trim(), name: cantonName(c, locale) }))
      .sort((a, b) => a.name.localeCompare(b.name, locale)),
    dossier: {
      clientType: overview.dossier ? overview.dossier.clientType : previous ? "returning" : null,
      cantonCode: dossier?.cantonCode ?? "",
      street: dossier?.street ?? "",
      zip: dossier?.zip ?? "",
      town: dossier?.town ?? "",
      movedDuringYear: dossier?.movedDuringYear ?? false,
    },
    household: {
      self: { firstName: self?.firstName ?? "", lastName: self?.lastName ?? "", dateOfBirth: self?.dateOfBirth ?? null },
      civilStatus: dossier?.civilStatus ?? null,
      spouse: spouse
        ? {
            firstName: spouse.firstName,
            lastName: spouse.lastName,
            dateOfBirth: spouse.dateOfBirth,
            work: (situations.find((s) => s.personId === spouse.id && s.category === "work")?.code ?? null) as SpouseWork | null,
          }
        : null,
      children: persons
        .filter((p) => p.relationship === "child")
        .map((c) => ({ id: c.id, firstName: c.firstName, dateOfBirth: c.dateOfBirth, school: c.school, custody: c.custody })),
      livesAlone: dossier?.livesAlone ?? null,
    },
    situation: {
      work: mine("work"),
      commute: mine("commute")[0] ?? null,
      housing: housing.includes("owner") ? "owner" : housing.includes("tenant") ? "tenant" : null,
      owner: { rentsOut: housing.includes("rents_out"), renovation: housing.includes("renovation"), boughtSold: housing.includes("bought_sold") },
      finances: mine("finance"),
    },
    smsReminders: consents.some((c) => c.consentType === "sms_reminders" && !c.withdrawnAt),
  };

  // Only offer the switcher to clients who already have a dossier to go back to.
  const yearSwitcher =
    years.dossiers.some((d) => d.year !== overview.taxYear) ? (
      <div className="w-56">
        <YearSwitcher years={years} t={t} locale={locale} tone="light" />
      </div>
    ) : null;

  return <OnboardingWizard t={t} locale={locale} initial={initial} yearSwitcher={yearSwitcher} />;
}
