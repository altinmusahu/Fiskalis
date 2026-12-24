"use client";

import { useState } from "react";
import { api } from "@/components/app/api";
import { fromCents, isPriceStep, toCents } from "@/lib/money";
import { planName, type PriceLine } from "@/lib/price-lines";
import { btn } from "./actions";
import { Feedback, input, PRICE_KINDS, useSubmit, type PriceKind } from "./forms";

type Plan = { id: string; nameFr: string; nameEn: string; nameDe: string | null; nameIt: string | null; kind: PriceKind; priceChf: string; isActive: boolean };
type Row = PriceLine & { key: number };

/** Signed unit price in centimes, or null while the amount is incomplete or not allowed. */
function unitCents(r: Row): number | null {
  try {
    const cents = toCents(r.unitPriceChf);
    if (!isPriceStep(cents)) return null;
    if (r.kind === "discount") return -Math.abs(cents);
    return cents < 0 && r.kind !== "adjustment" ? null : cents;
  } catch {
    return null;
  }
}

export function PriceEditor({ dossierId, language, agreed, initial, plans, locked }: {
  dossierId: string;
  /** The client's language: labels taken from a price plan use it. */
  language: string;
  agreed: boolean;
  initial: PriceLine[];
  plans: Plan[];
  /** Why the price can't be changed now, or null. */
  locked: string | null;
}) {
  const { busy, error, run } = useSubmit();
  const [rows, setRows] = useState<Row[]>(() => initial.map((l, key) => ({ ...l, key })));
  const [nextKey, setNextKey] = useState(initial.length);

  const set = (key: number, patch: Partial<PriceLine>) => setRows(rows.map((r) => (r.key === key ? { ...r, ...patch } : r)));
  const add = (line: PriceLine) => {
    setRows([...rows, { ...line, key: nextKey }]);
    setNextKey(nextKey + 1);
  };
  const save = (items: Row[]) =>
    run(() =>
      api(`/api/admin/dossiers/${dossierId}/price`, {
        method: "PUT",
        json: { items: items.map((r) => ({ pricePlanId: r.pricePlanId, kind: r.kind, label: r.label, quantity: r.quantity, unitPriceChf: r.unitPriceChf.trim() })) },
      }),
    );

  const cents = rows.map(unitCents);
  const quantitiesOk = rows.every((r) => Number.isInteger(r.quantity) && r.quantity >= 1 && r.quantity <= 99);
  const total = quantitiesOk && cents.every((c) => c !== null) ? rows.reduce((sum, r, i) => sum + r.quantity * cents[i]!, 0) : null;
  const problem =
    cents.some((c) => c === null) ? "Amounts must be multiples of CHF 0.05. Only discounts and adjustments can be negative."
    : !quantitiesOk ? "Quantities go from 1 to 99."
    : rows.some((r) => !r.label.trim()) ? "Every line needs a description."
    : total !== null && total < 0 ? "The total can't be negative."
    : null;
  const disabled = busy || locked !== null;

  return (
    <div className="flex flex-col gap-3">
      {locked && <p className="rounded-xl bg-sand px-4 py-3 text-[0.85rem]">{locked}</p>}
      <ul className="flex flex-col gap-2">
        {rows.map((r, i) => (
          <li key={r.key} className="flex flex-wrap items-center gap-2">
            <select aria-label={`Type, line ${i + 1}`} disabled={disabled} value={r.kind} onChange={(e) => set(r.key, { kind: e.target.value as PriceKind })} className={`${input} !w-32`}>
              {PRICE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <input aria-label={`Description, line ${i + 1}`} disabled={disabled} value={r.label} maxLength={200} onChange={(e) => set(r.key, { label: e.target.value })} className={`${input} !w-auto min-w-48 flex-1`} />
            <input aria-label={`Quantity, line ${i + 1}`} disabled={disabled} type="number" min={1} max={99} value={r.quantity || ""} onChange={(e) => set(r.key, { quantity: Number(e.target.value) })} className={`${input} !w-20`} />
            <input aria-label={`Unit price in CHF, line ${i + 1}`} aria-invalid={cents[i] === null} disabled={disabled} inputMode="decimal" value={r.unitPriceChf} onChange={(e) => set(r.key, { unitPriceChf: e.target.value })} className={`${input} !w-28 text-right`} />
            <button type="button" aria-label={`Remove line ${i + 1}`} disabled={disabled} onClick={() => setRows(rows.filter((x) => x.key !== r.key))} className="min-h-11 min-w-11 rounded-xl text-lg font-semibold hover:bg-sand disabled:opacity-40">
              ×
            </button>
          </li>
        ))}
      </ul>

      <div className="flex items-center justify-between border-t border-navy/10 pt-3 font-bold">
        <span>Total incl. VAT</span>
        <span>{rows.length === 0 || total === null ? "—" : `${fromCents(total)} CHF`}</span>
      </div>
      {problem && !locked && <p role="status" className="text-[0.85rem] font-medium text-orange-deep">{problem}</p>}

      {!locked && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" disabled={busy || problem !== null || rows.length === 0} onClick={() => save(rows)} className={`min-h-11 rounded-xl px-5 font-semibold ${btn.primary} disabled:opacity-50`}>
            {agreed ? "Save price" : "Save as agreed price"}
          </button>
          <button type="button" disabled={busy} onClick={() => add({ pricePlanId: null, kind: "adjustment", label: "", quantity: 1, unitPriceChf: "" })} className={`min-h-11 rounded-xl px-4 font-semibold ${btn.outline}`}>
            + Line
          </button>
          {plans.some((p) => p.isActive) && (
            <select
              aria-label="Add a line from a price plan"
              disabled={busy}
              value=""
              onChange={(e) => {
                const p = plans.find((x) => x.id === e.target.value);
                if (p) add({ pricePlanId: p.id, kind: p.kind, label: planName(p, language), quantity: 1, unitPriceChf: p.priceChf });
              }}
              className={`${input} !w-52`}
            >
              <option value="">+ From a price plan…</option>
              {plans.filter((p) => p.isActive).map((p) => <option key={p.id} value={p.id}>{p.nameEn} · {p.priceChf}</option>)}
            </select>
          )}
          {agreed && (
            <button type="button" disabled={busy} onClick={() => { if (window.confirm("Remove the agreed price? The client goes back to seeing an estimate.")) save([]); }} className={`font-semibold ${btn.danger}`}>
              Remove agreed price
            </button>
          )}
          <Feedback error={error} />
        </div>
      )}
    </div>
  );
}
