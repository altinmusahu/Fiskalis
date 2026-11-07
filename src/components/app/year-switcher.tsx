"use client";

import { useRouter } from "next/navigation";
import { useId, useState, useTransition } from "react";
import type { AppDictionary } from "@/i18n/app";
import { localizedPath, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { api } from "./api";

export type TaxYears = {
  active: number;
  current: number;
  dossiers: { year: number; status: keyof AppDictionary["dossierStatus"] }[];
  available: number[];
};

/**
 * Picks the tax year the whole app works on. Existing dossiers are listed
 * with their status; "new" years open onboarding to create that dossier.
 */
export function YearSwitcher({
  years,
  t,
  locale,
  tone = "dark",
}: {
  years: TaxYears;
  t: Pick<AppDictionary, "years" | "dossierStatus">;
  locale: Locale;
  tone?: "dark" | "light";
}) {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState(years.active);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  const status = new Map(years.dossiers.map((d) => [d.year, d.status]));
  // "Your dossiers": existing ones, plus the current and the selected year even before they exist.
  const mine = [...new Set([...status.keys(), years.current, years.active])].sort((a, b) => b - a);
  const fresh = years.available.filter((y) => !mine.includes(y));

  async function change(year: number) {
    const previous = value;
    setValue(year);
    setError(false);
    try {
      const { next } = await api<{ next: string }>("/api/me/year", { method: "PUT", json: { year } });
      startTransition(() => {
        router.push(localizedPath(locale, next));
        router.refresh();
      });
    } catch {
      setValue(previous);
      setError(true);
    }
  }

  const dark = tone === "dark";
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className={`text-[0.75rem] font-semibold uppercase tracking-wider ${dark ? "text-cream/70" : "text-ink-muted"}`}>
        {t.years.label}
      </label>
      <select
        id={id}
        value={value}
        disabled={pending}
        onChange={(e) => change(Number(e.target.value))}
        className={`min-h-11 w-full rounded-xl px-3 text-[0.95rem] font-semibold disabled:opacity-60 ${
          dark ? "bg-white/10 text-cream [&>optgroup]:text-navy [&_option]:text-navy" : "border border-navy/15 bg-white text-navy"
        }`}
      >
        <optgroup label={t.years.mine}>
          {mine.map((y) => {
            const s = status.get(y);
            return (
              <option key={y} value={y}>
                {fmt(t.years.option, { year: y })} · {s ? t.dossierStatus[s] : t.years.notStarted}
              </option>
            );
          })}
        </optgroup>
        {fresh.length > 0 && (
          <optgroup label={t.years.startNew}>
            {fresh.map((y) => (
              <option key={y} value={y}>
                {fmt(t.years.option, { year: y })}
              </option>
            ))}
          </optgroup>
        )}
      </select>
      {error && <p className={`text-[0.8rem] ${dark ? "text-orange" : "text-orange-deep"}`}>{t.years.error}</p>}
    </div>
  );
}
