import Link from "next/link";
import type { ReactNode } from "react";
import type { AppDictionary } from "@/i18n/app";
import { localizedPath, type Locale } from "@/i18n/config";
import { fmt, formatChf, formatDate } from "@/i18n/format";
import { fromCents, toCents } from "@/lib/money";
import type { Billing, PaymentView } from "@/server/modules/payments";
import { CancelPaymentButton, ConfirmPayment, PayButton } from "./payment-actions";
import { PriceLines } from "./price-lines";
import { Badge, Notice } from "./ui";

const link = "font-semibold underline underline-offset-4 hover:opacity-70";

/** Everything about paying one dossier. The server decides the state (see billing-state.ts). */
export function PaymentCard({ billing, estimate, returned, t, locale }: {
  billing: Billing;
  estimate: ReactNode;
  /** Set when the client comes back from the payment page. Only a hint. */
  returned: { paymentId: string; result: string } | null;
  t: AppDictionary;
  locale: Locale;
}) {
  const p = t.pay;
  const { state, payment } = billing;
  const signPath = localizedPath(locale, "/sign");
  const back = returned && payment?.id === returned.paymentId ? returned.result : null;

  return (
    <section aria-labelledby="payment-title" className="rounded-3xl bg-white p-5 shadow-sm">
      <h2 id="payment-title" className="font-bold">{t.sign.payTitle}</h2>
      {render()}
    </section>
  );

  function render() {
    if (state === "closed") return <p className="mt-3 text-ink-muted">{p.closed}</p>;
    if (state === "no_price") {
      return (
        <>
          {estimate}
          <p className="mt-3 text-[0.85rem] text-ink-muted">{p.noPrice}</p>
        </>
      );
    }
    // A paid price is shown as it was when it was paid.
    const settled = payment && state !== "open";
    const lines = settled ? payment.lines : billing.lines;
    const total = settled ? payment.amountChf : billing.totalChf!;
    const payable = state === "ready" || state === "failed" || state === "expired" || state === "open";

    return (
      <div className="mt-3 flex flex-col gap-4">
        {lines.length > 0 && <h3 className="text-[0.85rem] font-semibold text-ink-muted">{p.included}</h3>}
        <PriceLines lines={lines} total={total} totalLabel={t.sign.total} />
        {payable && (
          <ul className="flex flex-col gap-1 text-[0.85rem] text-ink-muted">
            {p.service.map((x) => <li key={x}><span aria-hidden="true">✓ </span>{x}</li>)}
          </ul>
        )}

        {settled && <PaidInfo payment={payment} t={t} locale={locale} />}
        {state === "free" && <Notice tone="success">{p.free}</Notice>}
        {state === "unavailable" && <p className="text-[0.85rem] text-ink-muted">{t.sign.payPending}</p>}
        {state === "failed" && <Notice>{p.failed}</Notice>}
        {state === "expired" && <Notice tone="info">{p.expired}</Notice>}

        {payment && state === "open" && back === "success" && <ConfirmPayment paymentId={payment.id} returnTo={signPath} t={{ confirming: p.confirming, confirmSlow: p.confirmSlow }} />}
        {payable && !(state === "open" && back === "success") && (
          <div className="flex flex-col gap-3">
            {payment && state === "open" && (
              <Notice tone="info">
                {back === "failed" ? p.failed : back === "cancel" ? p.leftPage : p.openTitle}{" "}
                {payment.expiresAt && fmt(p.openUntil, { time: swissTime(payment.expiresAt) })}
              </Notice>
            )}
            <p className="text-[0.85rem]">
              {p.oneTime} <Link href={localizedPath(locale, "/terms")} className={link}>{p.terms}</Link>
            </p>
            <PayButton
              dossierId={billing.dossierId}
              lang={locale}
              label={state === "open" ? p.resume : fmt(p.button, { amount: formatChf(total) })}
              t={{ opening: p.opening, error: p.error }}
            />
            <ul aria-hidden="true" className="flex justify-center gap-2 text-[0.75rem] font-bold">
              {["Visa", "Mastercard", "TWINT"].map((m) => <li key={m} className="rounded-md border border-navy/20 px-2 py-1">{m}</li>)}
            </ul>
            <p className="text-center text-[0.8rem] text-ink-muted">{p.methodsHint}</p>
            {payment && state === "open" && <CancelPaymentButton paymentId={payment.id} returnTo={signPath} t={{ cancel: p.cancel, cancelHint: p.cancelHint, error: p.error }} />}
          </div>
        )}
      </div>
    );
  }
}

/** Status, refunds and receipt of a payment that was received. */
export function PaidInfo({ payment, t, locale }: { payment: PaymentView; t: AppDictionary; locale: Locale }) {
  const p = t.pay;
  const sum = (status: string) => payment.refunds.filter((r) => r.status === status).reduce((s, r) => s + toCents(r.amountChf), 0);
  const [done, pending] = [sum("succeeded"), sum("pending")];
  return (
    <div className="flex flex-col items-start gap-3">
      <Badge status={payment.status}>
        {payment.status === "paid" ? fmt(p.paidOn, { date: formatDate(payment.paidAt ?? payment.createdAt, locale) }) : p.statuses[payment.status]}
      </Badge>
      {done > 0 && <p>{fmt(p.refundedAmount, { amount: formatChf(fromCents(done)) })}</p>}
      {pending > 0 && <p>{fmt(p.refundPending, { amount: formatChf(fromCents(pending)) })}</p>}
      {done + pending > 0 && <p className="text-[0.85rem] text-ink-muted">{p.refundInfo}</p>}
      {(payment.status === "disputed" || payment.status === "charged_back") && (
        <p className="text-[0.9rem]">
          {p.problem} <Link href={localizedPath(locale, "/messages")} className={link}>{p.contact}</Link>
        </p>
      )}
      {payment.receiptNumber && (
        <a href={`/api/me/payments/${payment.id}/receipt?lang=${locale}`} download className={link}>{p.download}</a>
      )}
    </div>
  );
}

const swissTime = (d: Date) => new Intl.DateTimeFormat("de-CH", { timeZone: "Europe/Zurich", hour: "2-digit", minute: "2-digit" }).format(d);
