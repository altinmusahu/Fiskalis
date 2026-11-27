import Link from "next/link";
import { localizedPath, type Locale } from "@/i18n/config";
import { fmt, formatChf } from "@/i18n/format";
import type { Dictionary } from "@/i18n/types";
import { TARIFF } from "@/lib/pricing";
import { Avatar, CheckIcon, DocIcon, HomeIcon, LockIcon, PenIcon, ShieldIcon, Tag } from "./ui";

const trustIcons = [LockIcon, PenIcon, ShieldIcon];

export function Hero({ t, locale }: { t: Dictionary["hero"]; locale: Locale }) {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 pb-20 pt-10 sm:px-6 lg:grid-cols-[1.05fr_1fr] lg:pb-28 lg:pt-14">
      <div>
        <p className="inline-flex items-center gap-2 rounded-full bg-white py-1.5 pl-1.5 pr-4 text-[0.8rem] font-medium shadow-sm">
          <span className="rounded-full bg-yellow px-2 py-0.5 text-[0.7rem] font-bold">{t.badgeSeason}</span>
          {t.badge}
        </p>

        <h1 className="mt-7 text-[2.7rem] font-bold leading-[1.02] tracking-tight sm:text-6xl lg:text-[4.1rem]">
          {t.titleLine1}
          <br />
          {t.titleBefore}
          <span className="relative inline-block font-serif font-normal italic">
            {t.titleAccent}
            <svg
              viewBox="0 0 300 12"
              preserveAspectRatio="none"
              className="absolute -bottom-1 left-0 h-2.5 w-full text-orange"
              aria-hidden="true"
            >
              <path d="M2 8 Q 150 1 298 7" stroke="currentColor" strokeWidth="4" fill="none" strokeLinecap="round" />
            </svg>
          </span>
          {t.titleAfter}
        </h1>

        {t.lead.map((p, i) => (
          <p key={i} className={`${i === 0 ? "mt-7" : "mt-3"} max-w-xl text-[1.05rem] leading-relaxed text-ink-muted`}>
            {p}
          </p>
        ))}
        <p className="mt-4 max-w-xl text-[1.05rem] font-semibold leading-relaxed text-navy">
          {fmt(t.priceLine, { price: formatChf(TARIFF.base.single) })}
        </p>

        <ul className="mt-4 flex max-w-xl flex-wrap gap-x-2 gap-y-1 text-[0.9rem] font-medium text-navy [&>li+li]:before:mr-2 [&>li+li]:before:text-orange [&>li+li]:before:content-['·']">
          {t.benefits.map((b) => <li key={b}>{b}</li>)}
        </ul>

        <Link
          href={localizedPath(locale, "/login")}
          className="mt-8 inline-flex min-h-13 items-center justify-center rounded-xl bg-navy px-7 py-3.5 text-base font-semibold text-white shadow-sm hover:bg-navy-soft"
        >
          {t.cta}
        </Link>

        <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[0.8rem] text-ink-muted">
          {t.trust.map((label, i) => {
            const Icon = trustIcons[i];
            return (
              <li key={label} className="inline-flex items-center gap-1.5">
                <Icon className="h-3.5 w-3.5" />
                {label}
              </li>
            );
          })}
        </ul>
      </div>

      <PhoneMockup t={t.phone} />
    </section>
  );
}

function PhoneMockup({ t }: { t: Dictionary["hero"]["phone"] }) {
  const remaining = t.items.filter((i) => !i.done).length;
  return (
    <div className="relative mx-auto h-[500px] w-full max-w-[420px] sm:h-[540px]" aria-hidden="true">
      {/* Sun */}
      <div className="absolute right-0 top-[18%] h-64 w-64 rounded-full bg-yellow sm:h-72 sm:w-72" />

      {/* Phone */}
      <div className="absolute left-1/2 top-2 h-[470px] w-[250px] -translate-x-[38%] rotate-[5deg] rounded-[2.6rem] border-[7px] border-navy bg-cream p-5 shadow-2xl sm:h-[500px] sm:w-[270px]">
        <p className="font-serif italic">{t.greeting}</p>
        <p className="mt-1 text-xl font-bold leading-tight">{t.title}</p>
        <div className="mt-4 flex gap-1.5">
          {t.items.map((i) => (
            <span key={i.label} className={`h-1.5 flex-1 rounded-full ${i.done ? "bg-orange" : "bg-navy/10"}`} />
          ))}
        </div>
        <ul className="mt-5 space-y-3">
          {t.items.map((i) => (
            <li
              key={i.label}
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-[0.8rem] font-semibold ${
                i.done ? "bg-white shadow-sm" : "border border-navy/10 bg-sand"
              }`}
            >
              <span
                className={`flex h-7 w-7 items-center justify-center rounded-lg ${
                  i.done ? "bg-green-soft text-green" : "bg-white text-navy/60"
                }`}
              >
                {i.done ? <CheckIcon /> : i.icon === "home" ? <HomeIcon /> : <DocIcon />}
              </span>
              {i.label}
            </li>
          ))}
        </ul>
        <span className="sr-only">{remaining} {t.remaining}</span>
        <div className="absolute inset-x-5 bottom-7 rounded-xl bg-navy py-3 text-center text-sm font-semibold text-white">
          {t.cta}
        </div>
      </div>

      {/* Advisor message */}
      <div className="absolute left-0 top-[27%] w-56 -rotate-[4deg] rounded-xl bg-white p-3 shadow-xl sm:-left-6 sm:w-60">
        <div className="flex gap-2.5">
          <Avatar name={t.chatName} size={30} />
          <div className="text-[0.75rem] leading-snug">
            <p className="font-semibold">{t.chatName}</p>
            <p className="text-ink-muted">{t.chat}</p>
          </div>
        </div>
      </div>

      {/* Tag */}
      <Tag className="absolute bottom-[22%] right-0 rotate-[5deg] sm:-right-4">{t.tag}</Tag>
    </div>
  );
}
