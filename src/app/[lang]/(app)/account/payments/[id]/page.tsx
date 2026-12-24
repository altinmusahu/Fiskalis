import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CancelDossier, CancelledDossier } from "@/components/app/cancel-dossier";
import { cancellationDates } from "@/components/app/cancellation-dates";
import { PaidInfo } from "@/components/app/payment-card";
import { PriceLines } from "@/components/app/price-lines";
import { Badge, Card, Skeleton } from "@/components/app/ui";
import { getAppDictionary } from "@/i18n/app";
import { DEFAULT_LOCALE, hasLocale, localizedPath } from "@/i18n/config";
import { fmt, formatChf, formatDate } from "@/i18n/format";
import { requireUser } from "@/server/auth/current-user";
import { NotFoundError } from "@/server/lib/errors";
import { cancellationsService } from "@/server/modules/cancellations";
import { paymentsService } from "@/server/modules/payments";

type Props = PageProps<"/[lang]/account/payments/[id]">;

export default function PaymentPage({ params }: Props) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <Suspense fallback={<Skeleton className="h-[30rem]" />}>
        <PaymentDetails params={params} />
      </Suspense>
    </div>
  );
}

async function PaymentDetails({ params }: { params: Props["params"] }) {
  const { lang, id } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  const user = await requireUser(locale);
  if (!/^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(id)) notFound();
  const [t, payment] = await Promise.all([
    getAppDictionary(locale),
    paymentsService().view(user.id, id).catch((err) => {
      if (err instanceof NotFoundError) return null; // also: someone else's payment
      throw err;
    }),
  ]);
  if (!payment) notFound();
  const cancellation = await cancellationsService().overview(user.id, payment.dossierId);
  const cancelDates = cancellationDates(cancellation, locale);
  const paths = { messagesPath: localizedPath(locale, "/messages"), onboardingPath: localizedPath(locale, "/onboarding") };
  const p = t.pay;

  return (
    <div className="flex flex-col gap-5">
      <Link href={localizedPath(locale, "/account")} className="font-semibold underline underline-offset-4">← {p.back}</Link>
      <h1 className="text-3xl font-bold tracking-tight">{fmt(p.detailTitle, { year: payment.taxYear })}</h1>
      <Card>
        <dl className="grid grid-cols-[auto_1fr] items-center gap-x-6 gap-y-2">
          <dt className="text-ink-muted">{p.date}</dt>
          <dd>{formatDate(payment.paidAt ?? payment.createdAt, locale)}</dd>
          {payment.method && (
            <>
              <dt className="text-ink-muted">{p.method}</dt>
              <dd>{p.methods[payment.method]}</dd>
            </>
          )}
          {!payment.paidAt && (
            <>
              <dt className="text-ink-muted">{p.status}</dt>
              <dd><Badge status={payment.status}>{p.statuses[payment.status]}</Badge></dd>
            </>
          )}
        </dl>
        <div className="mt-5 border-t border-navy/10 pt-5">
          <PriceLines lines={payment.lines} total={payment.amountChf} totalLabel={t.sign.total} />
        </div>
        {payment.paidAt && <div className="mt-5 border-t border-navy/10 pt-5"><PaidInfo payment={payment} t={t} locale={locale} /></div>}
      </Card>
      {payment.refunds.length > 0 && (
        <Card>
          <h2 className="text-lg font-bold">{p.refunds}</h2>
          <ul className="mt-3 flex flex-col divide-y divide-navy/10">
            {payment.refunds.map((r, i) => (
              <li key={i} className="flex flex-wrap items-center justify-between gap-3 py-3">
                <span className="font-semibold">{formatChf(r.amountChf)}</span>
                <span className="text-[0.9rem] text-ink-muted">{formatDate(r.completedAt ?? r.createdAt, locale)}</span>
                <Badge status={r.status === "succeeded" ? "refunded" : r.status === "failed" ? "disputed" : "pending"}>{p.refundStatuses[r.status]}</Badge>
              </li>
            ))}
          </ul>
        </Card>
      )}
      {cancellation.dossierStatus === "cancelled"
        ? <CancelledDossier data={{ ...cancellation, canStartNewDossier: false }} dates={cancelDates} t={t.cancel} {...paths} />
        : <CancelDossier data={cancellation} dates={cancelDates} t={t.cancel} messagesPath={paths.messagesPath} />}
    </div>
  );
}
