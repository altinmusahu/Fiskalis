import type { ReactNode } from "react";
import type { AppDictionary } from "@/i18n/app/en";
import { LOCALES, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import type { HowDictionary } from "@/i18n/how/en";
import { Avatar } from "@/components/home/ui";

/**
 * The mobile app's screens, rebuilt in HTML for the "How it works" page
 * (from "Fiskalis — Brand & Product Design"). Purely illustrative: each phone
 * is one image for assistive tech (role="img" + label); the same information
 * is in the text next to it.
 */

type S = HowDictionary["screens"];
type A = AppDictionary;
const EMAIL = "lea.rochat@example.ch";

export function Phone({ label, children, className = "" }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div
      role="img"
      aria-label={label}
      className={`relative h-[560px] w-[272px] shrink-0 overflow-hidden rounded-[2.6rem] border-[7px] border-navy bg-cream shadow-2xl ${className}`}
    >
      <div aria-hidden="true" className="flex h-full flex-col px-4 pb-4 pt-5 text-navy">
        {children}
      </div>
    </div>
  );
}

// ── Small pieces ─────────────────────────────────────────────────────────────

function LangPill({ locale, dark = false }: { locale: Locale; dark?: boolean }) {
  return (
    <span className={`flex items-center gap-0.5 rounded-full p-0.5 text-[8px] font-bold ${dark ? "bg-cream" : "bg-white"}`}>
      {LOCALES.map((l) => (
        <span key={l} className={`px-1.5 py-1 ${l === locale ? "rounded-full bg-navy text-white" : ""}`}>{l.toUpperCase()}</span>
      ))}
    </span>
  );
}

function Back() {
  return <span className="flex h-7 w-7 items-center justify-center rounded-full bg-white text-[11px] font-bold">←</span>;
}

function Progress({ step }: { step: number }) {
  return (
    <div className="flex items-center gap-2">
      <Back />
      <div className="flex flex-1 gap-1">
        {[1, 2, 3, 4].map((n) => (
          <span key={n} className={`h-1 flex-1 rounded-full ${n < step ? "bg-navy" : n === step ? "bg-orange" : "bg-[#e5dccd]"}`} />
        ))}
      </div>
      <span className="text-[9px] font-bold text-ink-muted">{step}/4</span>
    </div>
  );
}

const Title = ({ children }: { children: ReactNode }) => <p className="text-[20px] font-bold leading-[1.1] tracking-tight">{children}</p>;
const Label = ({ children }: { children: ReactNode }) => <p className="mb-1 text-[8.5px] font-semibold">{children}</p>;
const Input = ({ children, focus = false }: { children: ReactNode; focus?: boolean }) => (
  <div className={`flex h-7 items-center rounded-lg border bg-white px-2.5 text-[10px] ${focus ? "border-navy border-[1.5px]" : "border-[#ddd3c2]"}`}>{children}</div>
);
const Chip = ({ on = false, children }: { on?: boolean; children: ReactNode }) => (
  <span className={`rounded-full px-2.5 py-1.5 text-[8.5px] font-semibold leading-tight ${on ? "bg-navy text-white" : "bg-white"}`}>{children}</span>
);
const Primary = ({ children, muted = false }: { children: ReactNode; muted?: boolean }) => (
  <div className={`mt-auto flex h-9 items-center justify-center rounded-xl text-[11px] font-semibold ${muted ? "bg-[#e7e0d3] text-ink-muted" : "bg-navy text-white"}`}>{children}</div>
);
const Initials = ({ text, tone }: { text: string; tone: string }) => (
  <span className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[8.5px] font-bold ${tone}`}>{text}</span>
);
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

// ── Screens ──────────────────────────────────────────────────────────────────

export function WelcomeScreen({ s, locale }: { s: S; locale: Locale }) {
  return (
    <div className="-mx-4 -mb-4 -mt-5 flex h-[calc(100%+2.25rem)] flex-col bg-orange px-4 pb-4 pt-5">
      <div className="flex items-center justify-between">
        <span className="text-[17px] font-bold tracking-tight">fiskalis</span>
        <LangPill dark locale={locale} />
      </div>
      <div className="relative mt-3 h-[230px]">
        <div className="absolute left-3 top-14 h-28 w-24 -rotate-12 rounded-md bg-cream p-2 shadow-lg">
          <span className="block h-1 w-14 rounded bg-navy/15" />
          <span className="mt-1 block h-1 w-10 rounded bg-navy/15" />
          <span className="absolute bottom-3 left-2 text-[7px] font-semibold">{s.cardSalary}</span>
        </div>
        <div className="absolute right-2 top-10 h-28 w-24 rotate-12 rounded-md bg-yellow p-2 shadow-lg">
          <span className="block h-1 w-14 rounded bg-navy/15" />
          <span className="absolute bottom-6 left-2 text-[7px] font-semibold">{s.cardPillar}</span>
        </div>
        <div className="absolute left-0 top-0 z-10 max-w-[10.5rem] rounded-xl bg-white px-3 py-2 shadow-md">
          <p className="text-[9px] font-semibold leading-snug">{s.welcomeBubble}</p>
          <p className="font-serif text-[8px] italic text-ink-muted">{s.tapMe}</p>
        </div>
        <div className="absolute bottom-0 left-1/2 -translate-x-1/2">
          <Avatar name="Perica" size={130} />
        </div>
      </div>
      <p className="mt-5 text-[22px] font-bold leading-[1.05] tracking-tight">{s.welcomeTitle}</p>
      <p className="mt-2 font-serif text-[12px] italic">{s.welcomeSub}</p>
      <div className="mt-auto flex h-9 items-center justify-center rounded-xl bg-navy text-[11px] font-semibold text-white">{s.getStarted} →</div>
      <p className="mt-3 text-center text-[10px] font-semibold">{s.haveAccount}</p>
    </div>
  );
}

export function SignInScreen({ s, a, locale }: { s: S; a: A; locale: Locale }) {
  return (
    <>
      <div className="flex items-center justify-between">
        <Back />
        <LangPill locale={locale} />
      </div>
      <div className="mt-4 flex items-start gap-2">
        <Avatar name="Perica" size={34} />
        <p className="rounded-xl bg-white px-2.5 py-2 text-[8.5px] leading-snug">{s.signInBubble}</p>
      </div>
      <div className="mt-4"><Title>{a.auth.title}</Title></div>
      <p className="mt-2 text-[9.5px] leading-snug text-ink-muted">{a.auth.intro}</p>
      <div className="mt-4">
        <Label>{a.auth.emailLabel}</Label>
        <Input focus>
          <span className="font-semibold">{EMAIL}</span>
        </Input>
      </div>
      <div className="mt-auto flex h-9 items-center justify-center gap-1.5 rounded-xl bg-navy text-[11px] font-semibold text-white">✉ {a.auth.sendCode}</div>
      <p className="mt-3 text-center text-[7.5px] leading-snug text-ink-muted">{s.signInNote}</p>
    </>
  );
}

export function CodeScreen({ s, a }: { s: S; a: A }) {
  const keys = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "", "0", "⌫"];
  return (
    <>
      <Back />
      <div className="mt-4"><Title>{a.auth.codeTitle}</Title></div>
      <p className="mt-2 text-[9px] leading-snug text-ink-muted">
        {fmt(a.auth.codeIntro, { email: EMAIL })} <span className="font-semibold text-navy underline">{s.codeChange}</span>
      </p>
      <div className="mt-4 grid grid-cols-6 gap-1.5">
        {["4", "8", "", "", "", ""].map((d, i) => (
          <span key={i} className={`flex h-9 items-center justify-center rounded-lg bg-white text-[15px] font-bold ${i === 2 ? "border-[1.5px] border-navy" : "border border-[#ddd3c2]"}`}>
            {d}
          </span>
        ))}
      </div>
      <p className="mt-2 text-[8.5px] text-ink-muted">{fmt(a.auth.resendIn, { s: 42 })}</p>
      <div className="mt-auto grid grid-cols-3 gap-1.5">
        {keys.map((k, i) => (
          <span key={i} className={`flex h-8 items-center justify-center rounded-lg text-[13px] font-semibold ${k ? "bg-white" : ""}`}>{k}</span>
        ))}
      </div>
      <p className="mt-2 text-center text-[7.5px] leading-snug text-ink-muted">{s.codeFoot}</p>
    </>
  );
}

export function DossierScreen({ a, year }: { a: A; year: number }) {
  const d = a.onboarding.dossier;
  return (
    <>
      <Progress step={1} />
      <div className="mt-4"><Title>{fmt(d.title, { year })}</Title></div>
      <p className="mt-1 font-serif text-[10px] italic text-ink-muted">{fmt(d.subtitle, { year })}</p>
      <p className="mt-3 text-[8.5px] font-semibold">{d.clientTypeQ}</p>
      <div className="mt-1.5 grid grid-cols-2 gap-1.5">
        <div className="rounded-xl bg-navy p-2 text-white">
          <p className="text-[9.5px] font-semibold">{d.newTitle}</p>
          <p className="text-[7.5px] leading-snug text-white/75">{d.newHint}</p>
        </div>
        <div className="rounded-xl bg-white p-2">
          <p className="text-[9.5px] font-semibold">{d.returningTitle}</p>
          <p className="text-[7.5px] leading-snug text-ink-muted">{d.returningHint}</p>
        </div>
      </div>
      <div className="mt-3 flex flex-col gap-2">
        <div><Label>{d.canton}</Label><Input><span className="flex-1">Vaud</span>⌄</Input></div>
        <div><Label>{d.street}</Label><Input>Avenue de Cour 12</Input></div>
        <div className="grid grid-cols-[4.5rem_1fr] gap-1.5">
          <div><Label>{d.zip}</Label><Input>1007</Input></div>
          <div><Label>{d.town}</Label><Input>Lausanne</Input></div>
        </div>
        <div className="flex items-center justify-between rounded-xl bg-white p-2.5">
          <p className="text-[9.5px] font-semibold">{fmt(d.moved, { year })}</p>
          <span className="flex h-4 w-7 items-center rounded-full bg-[#d6cbb8] px-0.5"><span className="h-3 w-3 rounded-full bg-white" /></span>
        </div>
      </div>
      <Primary>{a.common.continue}</Primary>
    </>
  );
}

export function HouseholdScreen({ s, a }: { s: S; a: A }) {
  const h = a.onboarding.household;
  const rel = a.account.relationships;
  const livesWith = `${h.custody.replace(/…|\.\.\./, "").trim()} ${h.custodyOptions.me.toLowerCase()}`;
  return (
    <>
      <Progress step={2} />
      <div className="mt-4"><Title>{s.householdTitle}</Title></div>
      <p className="mt-3 text-[8.5px] font-semibold">{h.civilQ}</p>
      <div className="mt-1.5 flex flex-wrap gap-1">
        <Chip>{h.civil.single}</Chip>
        <Chip on>{h.civil.married}</Chip>
        <Chip>{h.civil.separated}</Chip>
        <Chip>{h.civil.widowed}</Chip>
      </div>
      <p className="mt-3 text-[8.5px] font-semibold">{s.people}</p>
      <div className="mt-1.5 flex flex-col gap-1.5">
        {[
          { i: "LR", tone: "bg-orange", name: "Léa Rochat", sub: `${cap(rel.self)} · ${fmt(s.born, { date: "14.03.1990" })}` },
          { i: "MR", tone: "bg-[#e3e8f3]", name: "Marc Rochat", sub: `${cap(rel.spouse)} · ${fmt(s.born, { date: "02.07.1988" })}`, edit: true },
          { i: "N", tone: "bg-yellow", name: "Noé", sub: `${cap(rel.child)} · ${fmt(s.born, { date: "2019" })}`, chips: [h.schoolOptions.compulsory, livesWith] },
          { i: "E", tone: "bg-yellow", name: "Emma", sub: `${cap(rel.child)} · ${fmt(s.born, { date: "2023" })}` },
        ].map((p) => (
          <div key={p.name} className="rounded-xl bg-white p-2">
            <div className="flex items-center gap-2">
              <Initials text={p.i} tone={p.tone} />
              <div className="min-w-0 flex-1">
                <p className="text-[9.5px] font-semibold">{p.name}</p>
                <p className="text-[7.5px] text-ink-muted">{p.sub}</p>
              </div>
              {p.edit && <span className="text-[8px] font-semibold underline">{s.edit}</span>}
            </div>
            {p.chips && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {p.chips.map((c) => <span key={c} className="rounded-full bg-cream px-2 py-1 text-[7px] font-semibold">{c}</span>)}
              </div>
            )}
          </div>
        ))}
      </div>
      <Primary>{a.common.continue}</Primary>
    </>
  );
}

export function SituationsScreen({ s, a, year }: { s: S; a: A; year: number }) {
  const sit = a.onboarding.situation;
  return (
    <>
      <Progress step={3} />
      <div className="mt-4"><Title>{fmt(s.situationsTitle, { year })}</Title></div>
      <div className="mt-3 grid grid-cols-3 gap-0.5 rounded-xl bg-[#ece3d4] p-0.5 text-center text-[8.5px] font-semibold">
        <span className="rounded-lg bg-white py-1.5 shadow-sm">Léa</span>
        <span className="py-1.5 text-ink-muted">Marc</span>
        <span className="py-1.5 leading-tight text-ink-muted">{s.homeMoney}</span>
      </div>
      <p className="mt-3 text-[8.5px] font-semibold">{sit.workQ}</p>
      <div className="mt-1.5 flex flex-wrap gap-1">
        <Chip on>{sit.work.employed}</Chip>
        <Chip>{sit.work.self_employed}</Chip>
        <Chip>{sit.work.retired}</Chip>
        <Chip>{sit.work.benefits}</Chip>
      </div>
      <p className="mt-3 text-[8.5px] font-semibold">{sit.commuteQ}</p>
      <div className="mt-1.5 flex flex-wrap gap-1">
        <Chip on>{sit.commute.public_transport}</Chip>
        <Chip>{sit.commute.car}</Chip>
        <Chip>{sit.commute.walk_bike}</Chip>
      </div>
      <div className="mt-auto flex items-center gap-2 rounded-xl bg-white p-2">
        <Avatar name="Perica" size={30} />
        <p className="text-[8.5px] leading-snug">
          {a.onboarding.panelTitle}: <span className="text-[11px] font-bold">11</span>
        </p>
      </div>
      <div className="mt-2 flex h-9 items-center justify-center rounded-xl bg-navy text-[11px] font-semibold text-white">{a.common.continue}</div>
    </>
  );
}

function CheckBox({ title, hint }: { title: string; hint: string }) {
  return (
    <div className="flex gap-2 rounded-xl bg-white p-2">
      <span className="mt-0.5 h-3 w-3 shrink-0 rounded-[3px] border border-navy/50" />
      <div>
        <p className="text-[9px] font-semibold">{title}</p>
        <p className="text-[7.5px] leading-snug text-ink-muted">{hint}</p>
      </div>
    </div>
  );
}

export function PaperworkScreen({ s, a }: { s: S; a: A }) {
  return (
    <>
      <Progress step={4} />
      <div className="mt-4"><Title>{s.paperworkTitle}</Title></div>
      <p className="mt-1 font-serif text-[9.5px] italic text-ink-muted">{s.paperworkSub}</p>
      <div className="mt-3 flex flex-col gap-1.5">
        <CheckBox title={a.account.terms} hint={`[VERSION] · ${a.onboarding.consent.read}`} />
        <CheckBox title={a.account.privacyPolicy} hint={s.privacyHint} />
        <CheckBox title={a.account.smsReminders} hint={s.remindersHint} />
      </div>
      <div className="mt-2 rounded-xl bg-white p-2.5">
        <p className="text-[9.5px] font-bold">{s.mandate}</p>
        <p className="mt-0.5 text-[7.5px] leading-snug text-ink-muted">{s.mandateText}</p>
        <div className="mt-2 flex items-center gap-2">
          <Initials text="LR" tone="bg-orange" />
          <span className="flex-1 text-[9px] font-semibold">Léa ({a.common.you})</span>
          <span className="rounded-lg bg-orange px-2 py-1 text-[8px] font-semibold">{s.signNow}</span>
        </div>
        <div className="mt-1.5 flex items-center gap-2">
          <Initials text="MR" tone="bg-[#e3e8f3]" />
          <span className="flex-1 text-[9px] font-semibold">Marc</span>
          <span className="rounded-lg border border-navy px-2 py-1 text-[8px] font-semibold">{s.sendLink}</span>
        </div>
      </div>
      <Primary muted>{s.blocked}</Primary>
    </>
  );
}
