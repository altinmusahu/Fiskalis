import { formatChf } from "@/i18n/format";
import { fromCents, toCents } from "@/lib/money";

/** Price lines with the total; discounts are shown as negative amounts. */
export function PriceLines({ lines, total, totalLabel }: { lines: { label: string; quantity: number; unitPriceChf: string }[]; total: string; totalLabel: string }) {
  return (
    <dl className="flex flex-col gap-2 text-[0.95rem]">
      {lines.map((l, i) => (
        <div key={i} className="flex items-baseline justify-between gap-3">
          <dt className="min-w-0 break-words text-ink-muted">
            {l.label}
            {l.quantity > 1 ? ` × ${l.quantity}` : ""}
          </dt>
          <dd className="shrink-0 text-right">{formatChf(fromCents(l.quantity * toCents(l.unitPriceChf)))}</dd>
        </div>
      ))}
      <div className={`flex items-baseline justify-between gap-3 ${lines.length ? "mt-1 border-t border-navy/10 pt-3" : ""}`}>
        <dt className="font-semibold">{totalLabel}</dt>
        <dd className="shrink-0 text-right font-bold">{formatChf(total)}</dd>
      </div>
    </dl>
  );
}
