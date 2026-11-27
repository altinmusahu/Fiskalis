import { fmt, formatChf } from "@/i18n/format";
import type { Dictionary } from "@/i18n/types";
import { TARIFF } from "@/lib/pricing";
import { PLAN_AMOUNTS, PLAN_IS_ADJUSTMENT, SECTIONS } from "./links";
import { Accent } from "./ui";

export function Pricing({ t }: { t: Dictionary["pricing"] }) {
  return (
    <section id={SECTIONS.pricing} className="mx-auto max-w-6xl scroll-mt-20 px-4 py-20 sm:px-6 lg:py-24">
      <div className="text-center">
        <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
          {t.title} <Accent>{t.titleAccent}</Accent>
        </h2>
        <p className="mt-4 text-[0.95rem] text-ink-muted">{t.subtitle}</p>
      </div>

      <ul className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {t.plans.map((plan) => (
          <li
            key={plan.id}
            className={`flex flex-col rounded-2xl p-6 shadow-sm ${plan.featured ? "bg-navy text-white" : "bg-white"}`}
          >
            <h3 className="text-lg font-semibold">{plan.name}</h3>
            <p className="mt-auto pt-6">
              <span className="text-3xl font-bold">{formatChf(PLAN_AMOUNTS[plan.id], { sign: PLAN_IS_ADJUSTMENT[plan.id] })}</span>
              {plan.unit && (
                <span className={`ml-1.5 text-xs font-medium ${plan.featured ? "text-white/75" : "text-ink-muted"}`}>{plan.unit}</span>
              )}
            </p>
          </li>
        ))}
      </ul>

      <div className="mx-auto mt-8 max-w-3xl text-center text-[0.95rem]">
        <p className="font-semibold">{t.vatNote}</p>
        <p className="mt-2 text-ink-muted">{fmt(t.avsAiNote, { discount: formatChf(TARIFF.avsAiDiscount) })}</p>
      </div>
    </section>
  );
}
