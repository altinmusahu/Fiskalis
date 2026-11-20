import Link from "next/link";
import { localizedPath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { StoreBadges } from "./store-badges";
import { Accent } from "./ui";

export function NoPassword({ t, stores, locale }: { t: Dictionary["noPassword"]; stores: Dictionary["stores"]; locale: Locale }) {
  return (
    <section id="sign-in" className="mx-auto scroll-mt-24 max-w-6xl px-4 pb-20 sm:px-6 lg:pb-28">
      <div className="grid gap-12 rounded-3xl bg-navy p-8 text-cream sm:p-10 lg:grid-cols-[1.15fr_1fr] lg:p-14">
        <div>
          <p className="inline-flex items-center gap-2 text-[0.75rem] font-semibold uppercase tracking-wider text-yellow">
            <KeyIcon className="h-4 w-4" />
            {t.label}
          </p>
          <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            {t.title} <Accent className="text-yellow">{t.titleAccent}</Accent>
          </h2>
          <p className="mt-5 max-w-xl leading-relaxed text-cream/80">{t.text}</p>

          <ol className="mt-8 flex flex-col gap-5">
            {t.steps.map((step, i) => (
              <li key={step.title} className="flex gap-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-orange font-bold text-navy">{i + 1}</span>
                <span>
                  <span className="block font-semibold">{step.title}</span>
                  <span className="mt-1 block text-[0.9rem] leading-relaxed text-cream/75">{step.text}</span>
                </span>
              </li>
            ))}
          </ol>

          <StoreBadges t={stores} className="mt-10" />
          <p className="mt-4 text-[0.95rem] text-cream/80">
            {t.web}{" "}
            <Link href={localizedPath(locale, "/login")} className="font-semibold text-cream underline underline-offset-4 hover:text-yellow">
              {t.webLink}
            </Link>
          </p>
        </div>

        <div className="flex flex-col justify-center gap-5">
          {/* Illustration: the code screen, then biometric unlock */}
          <div className="rounded-3xl bg-cream p-6 text-navy shadow-xl" aria-hidden="true">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-yellow">
                <MailIcon className="h-5 w-5" />
              </span>
              <span>
                <span className="block font-semibold">{t.mock.codeTitle}</span>
                <span className="block text-[0.8rem] text-ink-muted">{t.mock.codeSent}</span>
              </span>
            </div>
          </div>

          <div className="rounded-3xl bg-white/10 p-6">
            <p className="font-semibold">{t.whyTitle}</p>
            <ul className="mt-3 flex flex-col gap-2.5">
              {t.why.map((w) => (
                <li key={w} className="flex items-start gap-3 text-[0.9rem] text-cream/85">
                  <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-green text-[0.7rem] font-bold text-white">✓</span>
                  {w}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

function KeyIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke}>
      <circle cx="8" cy="15" r="4" />
      <path d="m10.8 12.2 8.7-8.7M16 7l3 3M14 9l2 2" />
    </svg>
  );
}

function MailIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" {...stroke}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="m3 7 9 6 9-6" />
    </svg>
  );
}