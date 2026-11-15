import type { Dictionary } from "@/i18n/types";
import Link from "next/link";
import { localizedPath, type Locale } from "@/i18n/config";
import { publicLabels, publicPages } from "@/i18n/public-pages";
import { SECTIONS } from "./links";
import { Accent } from "./ui";

export function Pillar({ t, locale }: { t: Dictionary["pillar"]; locale: Locale }) {
  return (
    <section id={SECTIONS.pillar} className="scroll-mt-20 bg-yellow">
      <div className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-[1.3fr_1fr] lg:py-24">
        <div>
          <p className="inline-block rounded-full bg-navy px-3 py-1.5 text-[0.75rem] font-semibold text-white">
            {t.badge}
          </p>
          <h2 className="mt-5 text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl">
            {t.title}
            <Accent>{t.titleAccent}</Accent>
          </h2>
          <p className="mt-6 max-w-xl leading-relaxed text-navy/85">{t.text}</p>
          <p className="mt-4 max-w-xl leading-relaxed text-navy/85">{publicPages[locale].faq.sections[6].text}</p>
          <div className="mt-8 flex flex-col items-start gap-3 sm:flex-row sm:items-center sm:gap-5">
            <Link
              href={localizedPath(locale, "/login")}
              className="rounded-xl bg-navy px-6 py-4 font-semibold text-white shadow-md hover:bg-navy-soft"
            >
              {publicLabels[locale].start}
            </Link>
            <Link href={localizedPath(locale, "/terms")} className="text-[0.8rem] text-navy/80 underline-offset-2 hover:underline">
              {t.conditions}
            </Link>
          </div>
        </div>

        <figure className="mx-auto w-full max-w-xs rotate-[-4deg] bg-cream p-6 shadow-xl">
          <p className="text-[0.7rem] font-semibold uppercase tracking-wider">{t.card.label}</p>
          <dl className="mt-3 divide-y divide-dashed divide-navy/20 border-y border-dashed border-navy/20">
            {t.card.rows.map((r) => (
              <div key={r.label} className="flex items-center justify-between py-2.5 text-[0.85rem]">
                <dt>{r.label}</dt>
                <dd className={`font-semibold ${r.positive ? "text-green" : ""}`}>{r.value}</dd>
              </div>
            ))}
          </dl>
          <figcaption className="mt-3 font-serif italic text-ink-muted">{t.card.caption}</figcaption>
        </figure>
      </div>
    </section>
  );
}
