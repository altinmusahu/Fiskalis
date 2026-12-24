import { Suspense } from "react";
import { PenIcon } from "@/components/app/icons";
import { Badge, Button, Skeleton } from "@/components/app/ui";
import { Avatar } from "@/components/home/ui";
import { getAppDictionary, type AppDictionary } from "@/i18n/app";
import { DEFAULT_LOCALE, hasLocale, type Locale } from "@/i18n/config";
import { fmt, formatChf, formatDate } from "@/i18n/format";
import type { DossierPrice } from "@/lib/pricing";
import { PaymentCard } from "@/components/app/payment-card";
import { requireOnboardedUser } from "@/server/auth/current-user";
import { meService } from "@/server/modules/me";
import { paymentsService } from "@/server/modules/payments";

export default async function SignPage({ params, searchParams }: PageProps<"/[lang]/sign">) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <Suspense fallback={<Skeleton className="h-[30rem]" />}>
        <Sign locale={locale} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function Sign({ locale, searchParams }: { locale: Locale; searchParams: PageProps<"/[lang]/sign">["searchParams"] }) {
  const { user, overview } = await requireOnboardedUser(locale);
  const [t, data, billing, sp] = await Promise.all([
    getAppDictionary(locale),
    meService().signAndPay(user.id, overview.taxYear),
    paymentsService().billing(user.id, overview.dossier!.id),
    searchParams,
  ]);
  const s = t.sign;
  const pending = data?.signatures.filter((r) => r.status === "sent") ?? [];
  const document = data?.signatures.find((r) => r.unsignedFileId);
  const self = overview.self;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <p className="text-[0.9rem] font-semibold text-ink-muted">
          {fmt(t.dossier.title, { year: overview.taxYear })} · {t.dossierStatus[overview.dossier!.status]}
        </p>
        <h1 className="mt-1 text-4xl font-bold tracking-tight">{data?.signatures.length ? s.readyTitle : s.title}</h1>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-[minmax(0,1fr)_21rem]">
        <section className="flex min-h-[24rem] flex-col items-center justify-center rounded-3xl bg-sand p-8 text-center">
          {document?.unsignedFileId ? (
            <a
              href={`/api/me/files/${document.unsignedFileId}`}
              target="_blank"
              rel="noopener"
              className="flex flex-col items-center gap-4 rounded-2xl bg-cream px-16 py-12 shadow-lg hover:shadow-xl"
            >
              <PenIcon className="h-10 w-10" />
              <span className="font-semibold underline underline-offset-4">{s.openDocument}</span>
            </a>
          ) : (
            <>
              <PenIcon className="h-10 w-10 text-ink-muted" />
              <h2 className="mt-4 text-xl font-bold">{s.notReadyTitle}</h2>
              <p className="mt-2 max-w-md text-ink-muted">{s.notReadyText}</p>
            </>
          )}
        </section>

        <div className="flex flex-col gap-4">
          {data && data.signatures.length > 0 && (
            <section className="rounded-3xl bg-white p-5 shadow-sm">
              <h2 className="font-bold">{s.whoSigns}</h2>
              <ul className="mt-3 flex flex-col gap-3">
                {data.signatures.map((r) => (
                  <li key={r.id} className="flex items-center justify-between gap-3">
                    <span>
                      {r.personFirstName}
                      {r.personId === self?.id ? ` (${t.common.you})` : ""}
                      <span className="block text-[0.8rem] text-ink-muted">{s.purposes[r.purpose]}</span>
                    </span>
                    <Badge status={r.status === "sent" ? "redo" : r.status}>
                      {s.statuses[r.status]}
                      {r.signedAt ? ` · ${formatDate(r.signedAt, locale)}` : ""}
                    </Badge>
                  </li>
                ))}
              </ul>
              {pending.some((r) => r.personId === self?.id) && (
                <>
                  <Button type="button" variant="orange" className="mt-5 w-full" disabled title={s.providerPending}>
                    {s.signButton}
                  </Button>
                  <p className="mt-2 text-center text-[0.8rem] text-ink-muted">{s.signHint}</p>
                  <p className="mt-2 text-center text-[0.8rem] font-medium">{s.providerPending}</p>
                </>
              )}
            </section>
          )}

          <PaymentCard
            billing={billing}
            // An old agreed price that staff must correct is shown as an estimate.
            estimate={data && <PriceBreakdown price={data.price.source === "agreed" ? { source: "plan", total: data.price.total } : data.price} s={s} />}
            returned={typeof sp.payment === "string" && typeof sp.result === "string" ? { paymentId: sp.payment, result: sp.result } : null}
            t={t}
            locale={locale}
          />

          {overview.advisor && (
            <section className="flex items-center gap-3 rounded-3xl bg-white p-5 shadow-sm">
              <Avatar name={overview.advisor.name ?? "F"} size={44} />
              <p className="font-serif italic">{overview.advisor.name}</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

/** Estimate shown until staff agree on a price. */
function PriceBreakdown({ price, s }: { price: DossierPrice; s: AppDictionary["sign"] }) {
  if (price.source !== "quote") {
    return (
      <div className="mt-3">
        <dl className="flex items-center justify-between gap-3">
          <dt className="text-ink-muted">{s.estimate}</dt>
          <dd className="text-right font-semibold">{formatChf(price.total)}</dd>
        </dl>
        <p className="mt-3 text-[0.85rem] text-ink-muted">{s.priceTbd}</p>
      </div>
    );
  }
  const estimate = price.review.length > 0;
  return (
    <div className="mt-3">
      <dl className="flex flex-col gap-2 text-[0.95rem]">
        {price.lines.map((l) => (
          <div key={l.kind} className="flex items-center justify-between gap-3">
            <dt className="text-ink-muted">
              {s.lines[l.kind]}
              {l.quantity > 1 ? ` × ${l.quantity}` : ""}
            </dt>
            <dd className="text-right">{formatChf(l.amount, { sign: l.kind === "property" || l.kind === "avsAiDiscount" })}</dd>
          </div>
        ))}
        <div className="mt-1 flex items-center justify-between gap-3 border-t border-navy/10 pt-3">
          <dt className="font-semibold">{estimate ? s.estimate : s.total}</dt>
          <dd className="text-right font-bold">{formatChf(price.total)}</dd>
        </div>
      </dl>
      {estimate && (
        <p className="mt-3 text-[0.85rem] text-ink-muted">
          {fmt(s.toConfirm, { items: price.review.map((r) => s.reviewReasons[r]).join(", ") })} {s.priceTbd}
        </p>
      )}
    </div>
  );
}
