import type { HomeContent } from "./content.fr";

export function Faq({ t }: { t: HomeContent["faq"] }) {
  return (
    <section className="mx-auto max-w-3xl px-4 py-20 sm:px-6 lg:py-28">
      <h2 className="text-center text-3xl font-bold tracking-tight sm:text-4xl">{t.title}</h2>
      <div className="mt-10 space-y-3">
        {t.items.map((item, i) => (
          <details key={item.q} open={i === 0} className="rounded-2xl bg-white px-5 py-4 shadow-sm">
            <summary className="flex cursor-pointer items-center gap-3 font-semibold">
              <span className="faq-marker text-[0.7rem]" aria-hidden="true">
                ▶
              </span>
              {item.q}
            </summary>
            <p className="mt-3 pl-6 text-[0.9rem] leading-relaxed text-ink-muted">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
