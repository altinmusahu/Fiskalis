import Link from "next/link";
import type { AppDictionary } from "@/i18n/app";
import { localizedPath, type Locale } from "@/i18n/config";
import { fmt, formatChf, formatDate } from "@/i18n/format";
import type { PaymentView } from "@/server/modules/payments";
import { Badge } from "./ui";

/** One row per payment, for every tax year. */
export function BillingList({ payments, t, locale }: { payments: PaymentView[]; t: AppDictionary["pay"]; locale: Locale }) {
  if (!payments.length) return <p className="mt-4 text-ink-muted">{t.billingEmpty}</p>;
  return (
    <ul className="mt-4 flex flex-col divide-y divide-navy/10">
      {payments.map((p) => (
        <li key={p.id} className="flex flex-wrap items-center gap-x-6 gap-y-2 py-3">
          <span className="min-w-0 flex-1 basis-56">
            <span className="block font-semibold">{fmt(t.detailTitle, { year: p.taxYear })}</span>
            <span className="text-[0.85rem] text-ink-muted">
              {[formatDate(p.paidAt ?? p.createdAt, locale), p.method && t.methods[p.method]].filter(Boolean).join(" · ")}
            </span>
          </span>
          <span className="font-semibold">{formatChf(p.amountChf)}</span>
          <Badge status={p.status}>{t.statuses[p.status]}</Badge>
          <Link
            href={localizedPath(locale, `/account/payments/${p.id}`)}
            aria-label={`${t.details}: ${fmt(t.detailTitle, { year: p.taxYear })}, ${formatChf(p.amountChf)}`}
            className="inline-flex min-h-11 items-center font-semibold underline underline-offset-4 hover:opacity-70"
          >
            {t.details}
          </Link>
        </li>
      ))}
    </ul>
  );
}
