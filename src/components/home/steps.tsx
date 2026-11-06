import type { Dictionary } from "@/i18n/types";
import { SECTIONS } from "./links";
import { Accent, Zigzag } from "./ui";

const tilts = ["-rotate-[1.5deg]", "rotate-[1deg]", "-rotate-[0.75deg]", "rotate-[1.25deg]"];

export function Steps({ t }: { t: Dictionary["steps"] }) {
  return (
    <section id={SECTIONS.howItWorks} className="scroll-mt-20">
      <Zigzag color="var(--color-navy)" direction="up" />
      <div className="bg-navy text-cream">
        <div className="mx-auto max-w-6xl px-4 py-20 sm:px-6 lg:py-24">
          <div className="grid gap-6 lg:grid-cols-[1fr_22rem] lg:items-end">
            <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
              {t.title} <Accent className="text-yellow">{t.titleAccent}</Accent>
            </h2>
            <p className="text-[0.95rem] leading-relaxed text-cream/80">{t.intro}</p>
          </div>

          <ol className="mt-14 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {t.items.map((step, i) => {
              const last = i === t.items.length - 1;
              return (
                <li
                  key={step.title}
                  className={`rounded-2xl p-6 text-navy shadow-lg ${tilts[i]} ${last ? "bg-yellow" : "bg-cream"}`}
                >
                  <span className="font-serif text-3xl text-orange-deep">{i + 1}</span>
                  <h3 className="mt-3 text-lg font-semibold leading-snug">{step.title}</h3>
                  <p className="mt-3 text-[0.85rem] leading-relaxed text-ink-muted">{step.text}</p>
                </li>
              );
            })}
          </ol>
        </div>
      </div>
    </section>
  );
}
