import type { Dictionary } from "@/i18n/types";
import { REFERRAL_EXAMPLE_CODE, SECTIONS } from "./links";
import { Accent } from "./ui";

export function Referral({ t }: { t: Dictionary["referral"] }) {
  return (
    <section id={SECTIONS.referral} className="mx-auto max-w-6xl scroll-mt-20 px-4 sm:px-6">
      <div className="grid items-center gap-8 rounded-3xl bg-orange px-8 py-10 sm:px-10 lg:grid-cols-[1fr_auto] lg:px-12">
        <div>
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">
            {t.title} <Accent>{t.titleAccent}</Accent>
          </h2>
          <p className="mt-4 max-w-2xl text-[0.95rem] leading-relaxed">{t.text}</p>
        </div>
        <div className="w-fit rotate-[3deg] rounded-xl bg-cream px-6 py-4 shadow-lg">
          <p className="text-[0.65rem] font-semibold uppercase tracking-wider">{t.codeLabel}</p>
          <p className="mt-1 text-2xl font-bold tracking-[0.12em]">{REFERRAL_EXAMPLE_CODE}</p>
        </div>
      </div>
    </section>
  );
}
