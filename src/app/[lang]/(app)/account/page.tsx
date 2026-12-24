import { Suspense } from "react";
import { LanguagePicker, PhoneEditor, RevokeSessionButton, SignOutButton, SmsToggle } from "@/components/app/account-controls";
import { BillingList } from "@/components/app/billing-list";
import { Badge, Card, Initials, Skeleton } from "@/components/app/ui";
import { getAppDictionary } from "@/i18n/app";
import { DEFAULT_LOCALE, hasLocale, type Locale } from "@/i18n/config";
import { cantonName, fmt, formatDate, relativeDay } from "@/i18n/format";
import { COMPANY } from "@/lib/company";
import { formatSwissPhone } from "@/server/auth/phone";
import { requireOnboardedUser } from "@/server/auth/current-user";
import { getDb } from "@/server/db/client";
import { MeRepository, meService } from "@/server/modules/me";
import { paymentsService } from "@/server/modules/payments";

export default async function AccountPage({ params }: PageProps<"/[lang]/account">) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <Suspense fallback={<Skeleton className="h-[30rem]" />}>
        <Account locale={locale} />
      </Suspense>
    </div>
  );
}

async function Account({ locale }: { locale: Locale }) {
  const { user, overview } = await requireOnboardedUser(locale);
  const [t, account, cantons, payments] = await Promise.all([
    getAppDictionary(locale),
    meService().account(user.id, user.sessionId),
    new MeRepository(getDb()).listCantons(),
    paymentsService().list(user.id),
  ]);
  const a = t.account;
  const name = overview.user.name ?? overview.user.email ?? "";
  const consentLine = (c: { policyVersion: string; grantedAt: Date; withdrawnAt: Date | null } | null) =>
    c && !c.withdrawnAt ? fmt(a.accepted, { version: c.policyVersion, date: formatDate(c.grantedAt, locale) }) : a.notAccepted;

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <Initials name={name} size={60} />
          <div>
            <h1 className="text-3xl font-bold tracking-tight">{name}</h1>
            <p className="text-[0.9rem] text-ink-muted">
              {fmt(a.since, { year: overview.user.createdAt.getFullYear() })}
              {overview.advisor?.name ? ` · ${fmt(a.advisor, { name: overview.advisor.name })}` : ""}
            </p>
          </div>
        </div>
        <SignOutButton label={t.common.signOut} locale={locale} />
      </header>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
        <Card>
          <h2 className="text-lg font-bold">{a.signIn}</h2>
          <div className="mt-4 flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[0.85rem] text-ink-muted">{a.email}</p>
              <p className="break-all text-lg font-semibold">{overview.user.email}</p>
            </div>
            <Badge status="validated">{a.verified}</Badge>
          </div>
          <div className="mt-4 border-t border-navy/10 pt-4">
            <p className="mb-1 text-[0.85rem] text-ink-muted">{a.mobile}</p>
            <PhoneEditor
              phone={overview.user.phone ? formatSwissPhone(overview.user.phone) : null}
              t={{ add: a.add, change: a.change, save: t.common.save, cancel: t.common.cancel, error: t.common.error, hint: a.mobileHint, invalid: a.mobileInvalid }}
            />
          </div>
          <p className="mt-4 text-[0.85rem] text-ink-muted">{a.noPassword}</p>
        </Card>

        <Card>
          <h2 className="text-lg font-bold">{a.language}</h2>
          <div className="mt-4"><LanguagePicker current={locale} /></div>
          <p className="mt-3 text-[0.85rem] text-ink-muted">{a.languageHint}</p>
        </Card>

        <Card>
          <h2 className="text-lg font-bold">{a.household}</h2>
          <ul className="mt-4 flex flex-col divide-y divide-navy/10">
            {overview.persons.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3 py-3">
                <Initials name={`${p.firstName} ${p.lastName}`} size={36} tone={i === 0 ? "orange" : p.relationship === "child" ? "yellow" : "sand"} />
                <span>
                  <span className="font-semibold">{p.relationship === "child" ? p.firstName : `${p.firstName} ${p.lastName}`}</span>
                  <span className="text-ink-muted"> · {a.relationships[p.relationship]}</span>
                </span>
              </li>
            ))}
            {account.dossiers.map((d) => {
              const c = cantons.find((x) => x.code === d.cantonCode);
              return (
                <li key={d.id} className="flex items-center justify-between gap-3 py-3">
                  <span className="font-semibold">{fmt(a.dossierLabel, { year: d.taxYear, canton: c ? cantonName(c, locale) : d.cantonCode })}</span>
                  <Badge status={d.status}>{t.dossierStatus[d.status]}</Badge>
                </li>
              );
            })}
          </ul>
        </Card>

        <Card className="md:col-span-2 xl:col-span-3">
          <h2 id="billing" className="text-lg font-bold">{t.pay.billing}</h2>
          <BillingList payments={payments} t={t.pay} locale={locale} />
        </Card>

        <Card>
          <h2 className="text-lg font-bold">{a.privacy}</h2>
          <ul className="mt-4 flex flex-col divide-y divide-navy/10">
            <li className="py-3">
              <p className="font-semibold">{a.terms}</p>
              <p className="text-[0.85rem] text-ink-muted">{consentLine(account.consents.terms)}</p>
            </li>
            <li className="py-3">
              <p className="font-semibold">{a.privacyPolicy}</p>
              <p className="text-[0.85rem] text-ink-muted">{consentLine(account.consents.privacy)}</p>
            </li>
            <li className="flex items-center justify-between gap-3 py-3">
              <span>
                <span className="block font-semibold">{a.smsReminders}</span>
                <span className="text-[0.85rem] text-ink-muted">{a.smsHint}</span>
              </span>
              <SmsToggle on={account.consents.smsReminders} label={a.smsReminders} />
            </li>
          </ul>
        </Card>

        <Card>
          <h2 className="text-lg font-bold">{a.devices}</h2>
          <ul className="mt-4 flex flex-col divide-y divide-navy/10">
            {account.sessions.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-3">
                <span>
                  <span className="block font-semibold">{s.deviceLabel ?? a.unknownDevice}</span>
                  <span className={`text-[0.85rem] ${s.current ? "font-semibold text-green" : "text-ink-muted"}`}>
                    {s.current ? a.thisSession : fmt(a.lastActive, { when: relativeDay(s.lastUsedAt ?? s.createdAt, locale, t.files.today, t.files.yesterday) })}
                  </span>
                </span>
                {!s.current && <RevokeSessionButton id={s.id} label={t.common.signOut} />}
              </li>
            ))}
          </ul>
        </Card>

        <Card>
          <h2 className="text-lg font-bold">{a.yourData}</h2>
          <a
            href="/api/me/export"
            download
            className="mt-4 flex min-h-12 items-center justify-center rounded-xl border-2 border-navy font-semibold hover:bg-sand"
          >
            {a.downloadData}
          </a>
          <p className="mt-4 font-semibold text-orange-deep">{a.deleteAccount}</p>
          <p className="mt-1 text-[0.85rem] text-ink-muted">{fmt(a.deleteHint, { email: COMPANY.email })}</p>
        </Card>
      </div>
    </div>
  );
}
