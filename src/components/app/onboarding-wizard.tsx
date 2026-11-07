"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import type { AppDictionary } from "@/i18n/app/en";
import { localizedPath, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { Logo } from "@/components/home/ui";
import { api, ApiError } from "./api";
import { DateInput } from "./date-input";
import { Button, Choice, Field, Notice, Select, TextInput } from "./ui";

type T = AppDictionary;
type Civil = "single" | "married" | "separated" | "widowed" | "cohabiting";
export type SpouseWork = "employed" | "self_employed" | "retired" | "none";
type School = "preschool" | "compulsory" | "apprenticeship" | "higher" | "none";
type Custody = "me" | "shared" | "other";

export type WizardInitial = {
  step: number;
  taxYear: number;
  checklistCount: number;
  cantons: { code: string; name: string }[];
  dossier: { clientType: "new" | "returning" | null; cantonCode: string; street: string; zip: string; town: string; movedDuringYear: boolean };
  household: {
    self: { firstName: string; lastName: string; dateOfBirth: string | null };
    civilStatus: Civil | null;
    spouse: { firstName: string; lastName: string; dateOfBirth: string | null; work: SpouseWork | null } | null;
    children: { id?: string; firstName: string; dateOfBirth: string | null; school: School | null; custody: Custody | null }[];
    livesAlone: "alone" | "couple" | null;
  };
  situation: {
    work: string[];
    commute: string | null;
    housing: "tenant" | "owner" | null;
    owner: { rentsOut: boolean; renovation: boolean; boughtSold: boolean };
    finances: string[];
  };
  smsReminders: boolean;
};

export function OnboardingWizard({
  t,
  locale,
  initial,
  yearSwitcher,
}: {
  t: T;
  locale: Locale;
  initial: WizardInitial;
  /** Shown in the header when the client has dossiers for other years. */
  yearSwitcher?: ReactNode;
}) {
  const router = useRouter();
  const [step, setStep] = useState(initial.step);
  const [count, setCount] = useState(initial.checklistCount);
  const o = t.onboarding;

  const goNext = (newCount?: number) => {
    if (typeof newCount === "number") setCount(newCount);
    if (step < 4) {
      setStep(step + 1);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } else {
      router.replace(localizedPath(locale, "/dossier"));
      router.refresh();
    }
  };

  return (
    <div className="min-h-screen">
      <header className="border-b border-navy/10 bg-white">
        <div className="mx-auto flex min-h-16 max-w-6xl flex-wrap items-center gap-x-8 gap-y-3 px-4 py-3 sm:px-6">
          <Link href={localizedPath(locale)} aria-label="Fiskalis"><Logo /></Link>
          <ol className="flex flex-wrap items-center gap-x-5 gap-y-2" aria-label="Steps">
            {o.steps.map((label, i) => {
              const n = i + 1;
              const state = n === step ? "current" : n < step ? "done" : "todo";
              return (
                <li key={label}>
                  <button
                    type="button"
                    disabled={n > step}
                    onClick={() => setStep(n)}
                    aria-current={state === "current" ? "step" : undefined}
                    className="flex items-center gap-2 text-[0.95rem] font-semibold disabled:cursor-default"
                  >
                    <span className={`flex h-7 w-7 items-center justify-center rounded-full text-[0.8rem] ${state === "current" ? "bg-orange text-navy" : state === "done" ? "bg-navy text-white" : "bg-sand text-ink-muted"}`}>
                      {state === "done" ? "✓" : n}
                    </span>
                    <span className={state === "todo" ? "text-ink-muted" : ""}>{label}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <div className="ml-auto flex items-center gap-6">
            {yearSwitcher}
            <Link href={localizedPath(locale, "/dossier")} className="text-[0.9rem] font-semibold underline underline-offset-4">
              {o.saveLater}
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 lg:grid-cols-[1fr_21rem]">
        <main>
          {step === 1 && <DossierStep t={t} initial={initial} onDone={goNext} />}
          {step === 2 && <HouseholdStep t={t} initial={initial} onDone={goNext} />}
          {step === 3 && <SituationStep t={t} initial={initial} onDone={goNext} />}
          {step === 4 && <ConsentStep t={t} initial={initial} onDone={goNext} />}
          <p className="mt-10 text-center text-[0.85rem] text-ink-muted">{t.common.help}</p>
        </main>
        <aside className="flex flex-col gap-4 lg:sticky lg:top-6 lg:self-start">
          <div className="rounded-3xl bg-navy p-6 text-cream">
            <p className="text-[0.85rem] font-medium text-cream/80">{o.panelTitle}</p>
            <p className="mt-3 text-6xl font-bold" aria-live="polite">{count}</p>
            <p className="mt-3 max-w-[12rem] font-semibold">{o.panelUnit}</p>
          </div>
          <p className="rounded-2xl bg-white p-5 text-[0.9rem] text-ink-muted">{o.panelNote}</p>
        </aside>
      </div>
    </div>
  );
}

// ── Shared ───────────────────────────────────────────────────────────────────

function useSave(t: T) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save<R>(fn: () => Promise<R>): Promise<R | undefined> {
    setBusy(true);
    setError(null);
    try {
      return await fn();
    } catch (e) {
      setError(e instanceof ApiError && e.status < 500 ? e.message : t.common.error);
      return undefined;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, save };
}

function StepFooter({ t, busy, error }: { t: T; busy: boolean; error: string | null }) {
  return (
    <div className="mt-8 flex flex-col items-end gap-4">
      {error && <div className="w-full"><Notice>{error}</Notice></div>}
      <Button type="submit" disabled={busy} className="min-w-40">
        {busy ? t.common.saving : t.common.continue}
      </Button>
    </div>
  );
}

const missingMessage = (t: T, fields: string[]) => fmt(t.onboarding.stillMissing, { fields: fields.join(", ") });

// ── Step 1: dossier ──────────────────────────────────────────────────────────

function DossierStep({ t, initial, onDone }: { t: T; initial: WizardInitial; onDone: (count?: number) => void }) {
  const d = t.onboarding.dossier;
  const [v, setV] = useState(initial.dossier);
  const { busy, error, setError, save } = useSave(t);

  async function submit() {
    const missing = [
      !v.clientType && d.clientTypeQ.replace(/\?$/, ""),
      !v.cantonCode && d.canton,
      !v.street.trim() && d.street,
      !/^\d{4}$/.test(v.zip) && d.zipInvalid,
      !v.town.trim() && d.town,
    ].filter(Boolean) as string[];
    if (missing.length) return setError(missingMessage(t, missing));
    const res = await save(() => api<{ checklistCount: number }>("/api/me/dossier", { method: "PUT", json: v }));
    if (res) onDone(res.checklistCount);
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <h1 className="text-4xl font-bold tracking-tight">{fmt(d.title, { year: initial.taxYear })}</h1>
      <p className="mt-2 font-serif text-lg italic text-ink-muted">{fmt(d.subtitle, { year: initial.taxYear })}</p>

      <p className="mt-8 font-semibold">{d.clientTypeQ}</p>
      <div role="radiogroup" className="mt-3 grid gap-3 sm:grid-cols-2">
        <Choice selected={v.clientType === "new"} onClick={() => setV({ ...v, clientType: "new" })} title={d.newTitle} hint={d.newHint} />
        <Choice selected={v.clientType === "returning"} onClick={() => setV({ ...v, clientType: "returning" })} title={d.returningTitle} hint={d.returningHint} />
      </div>

      <div className="mt-6 grid gap-5 rounded-3xl bg-white p-6 shadow-sm">
        <div className="max-w-xs">
          <Field label={d.canton} htmlFor="canton">
            <Select id="canton" value={v.cantonCode} onChange={(e) => setV({ ...v, cantonCode: e.target.value })}>
              <option value="">{d.cantonPlaceholder}</option>
              {initial.cantons.map((c) => <option key={c.code} value={c.code}>{c.name}</option>)}
            </Select>
          </Field>
        </div>
        <Field label={d.street} htmlFor="street">
          <TextInput id="street" autoComplete="street-address" value={v.street} onChange={(e) => setV({ ...v, street: e.target.value })} />
        </Field>
        <div className="grid gap-5 sm:grid-cols-[8rem_1fr_auto] sm:items-end">
          <Field label={d.zip} htmlFor="zip">
            <TextInput id="zip" inputMode="numeric" autoComplete="postal-code" maxLength={4} value={v.zip} onChange={(e) => setV({ ...v, zip: e.target.value.replace(/\D/g, "") })} />
          </Field>
          <Field label={d.town} htmlFor="town">
            <TextInput id="town" autoComplete="address-level2" value={v.town} onChange={(e) => setV({ ...v, town: e.target.value })} />
          </Field>
          <label className="flex min-h-12 cursor-pointer items-center gap-3 font-semibold">
            <input type="checkbox" className="h-5 w-5 accent-navy" checked={v.movedDuringYear} onChange={(e) => setV({ ...v, movedDuringYear: e.target.checked })} />
            {fmt(d.moved, { year: initial.taxYear })}
          </label>
        </div>
      </div>
      <StepFooter t={t} busy={busy} error={error} />
    </form>
  );
}

// ── Step 2: household ────────────────────────────────────────────────────────

function HouseholdStep({ t, initial, onDone }: { t: T; initial: WizardInitial; onDone: (count?: number) => void }) {
  const h = t.onboarding.household;
  const [v, setV] = useState(initial.household);
  const [hasChildren, setHasChildren] = useState<boolean | null>(initial.household.children.length > 0 ? true : initial.household.civilStatus ? false : null);
  const { busy, error, setError, save } = useSave(t);
  const married = v.civilStatus === "married";
  const children = hasChildren ? v.children : [];

  async function submit() {
    const f = h.fieldNames;
    const missing = [
      !v.self.firstName.trim() && f.firstName,
      !v.self.lastName.trim() && f.lastName,
      !v.self.dateOfBirth && f.birthDate,
      !v.civilStatus && f.civil,
      married && (!v.spouse?.firstName.trim() || !v.spouse?.lastName.trim() || !v.spouse?.dateOfBirth || !v.spouse?.work) && f.spouse,
      hasChildren === null && h.childrenQ.replace(/\?$/, ""),
      hasChildren && children.some((c) => !c.firstName.trim() || !c.dateOfBirth || !c.school || !c.custody) && f.children,
      hasChildren && !married && !v.livesAlone && f.livesAlone,
    ].filter(Boolean) as string[];
    if (missing.length) return setError(missingMessage(t, missing));

    const res = await save(() =>
      api<{ checklistCount: number }>("/api/me/household", {
        method: "PUT",
        json: {
          self: v.self,
          civilStatus: v.civilStatus,
          spouse: married ? v.spouse : null,
          children,
          livesAlone: hasChildren && !married ? v.livesAlone : null,
        },
      }),
    );
    if (res) onDone(res.checklistCount);
  }

  const setChild = (i: number, patch: Partial<WizardInitial["household"]["children"][number]>) =>
    setV({ ...v, children: v.children.map((c, j) => (j === i ? { ...c, ...patch } : c)) });

  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="flex flex-col gap-8">
      <div>
        <h1 className="text-4xl font-bold tracking-tight">{h.title}</h1>
        <p className="mt-2 font-serif text-lg italic text-ink-muted">{fmt(h.subtitle, { year: initial.taxYear })}</p>
      </div>

      <section className="grid gap-5 rounded-3xl bg-white p-6 shadow-sm sm:grid-cols-2">
        <h2 className="text-lg font-bold sm:col-span-2">{h.you}</h2>
        <Field label={h.firstName} htmlFor="fn"><TextInput id="fn" autoComplete="given-name" value={v.self.firstName} onChange={(e) => setV({ ...v, self: { ...v.self, firstName: e.target.value } })} /></Field>
        <Field label={h.lastName} htmlFor="ln"><TextInput id="ln" autoComplete="family-name" value={v.self.lastName} onChange={(e) => setV({ ...v, self: { ...v.self, lastName: e.target.value } })} /></Field>
        <Field label={h.birthDate} htmlFor="dob"><DateInput id="dob" placeholder={t.common.datePlaceholder} value={v.self.dateOfBirth} onChange={(iso) => setV({ ...v, self: { ...v.self, dateOfBirth: iso } })} /></Field>
      </section>

      <section>
        <h2 className="mb-3 font-semibold">{h.civilQ}</h2>
        <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(h.civil) as Civil[]).map((k) => (
            <Choice key={k} selected={v.civilStatus === k} onClick={() => setV({ ...v, civilStatus: k })} title={h.civil[k]} hint={(h.civilHint as Record<string, string>)[k]} />
          ))}
        </div>
      </section>

      {married && (
        <section className="grid gap-5 rounded-3xl bg-white p-6 shadow-sm sm:grid-cols-2">
          <h2 className="text-lg font-bold sm:col-span-2">{h.spouseTitle}</h2>
          {(["firstName", "lastName"] as const).map((k) => (
            <Field key={k} label={h[k]} htmlFor={`sp-${k}`}>
              <TextInput id={`sp-${k}`} value={v.spouse?.[k] ?? ""} onChange={(e) => setV({ ...v, spouse: { firstName: "", lastName: v.self.lastName, dateOfBirth: null, work: null, ...v.spouse, [k]: e.target.value } })} />
            </Field>
          ))}
          <Field label={h.birthDate} htmlFor="sp-dob">
            <DateInput id="sp-dob" placeholder={t.common.datePlaceholder} value={v.spouse?.dateOfBirth ?? null} onChange={(iso) => setV({ ...v, spouse: { firstName: "", lastName: v.self.lastName, work: null, ...v.spouse, dateOfBirth: iso } })} />
          </Field>
          <div className="sm:col-span-2">
            <p className="mb-2 text-[0.9rem] font-semibold">{h.spouseWork}</p>
            <div role="radiogroup" className="grid gap-2 sm:grid-cols-2">
              {(Object.keys(h.spouseWorkOptions) as SpouseWork[]).map((k) => (
                <Choice key={k} selected={v.spouse?.work === k} onClick={() => setV({ ...v, spouse: { firstName: "", lastName: v.self.lastName, dateOfBirth: null, ...v.spouse, work: k } })} title={h.spouseWorkOptions[k]} />
              ))}
            </div>
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 font-semibold">{h.childrenQ}</h2>
        <div role="radiogroup" className="grid max-w-md grid-cols-2 gap-3">
          <Choice selected={hasChildren === true} onClick={() => { setHasChildren(true); if (!v.children.length) setV({ ...v, children: [{ firstName: "", dateOfBirth: null, school: null, custody: "me" }] }); }} title={t.common.yes} />
          <Choice selected={hasChildren === false} onClick={() => setHasChildren(false)} title={t.common.no} />
        </div>
      </section>

      {hasChildren && (
        <section className="flex flex-col gap-4">
          {v.children.map((c, i) => (
            <div key={c.id ?? `new-${i}`} className="grid gap-4 rounded-3xl bg-white p-6 shadow-sm sm:grid-cols-2">
              <div className="flex items-center justify-between sm:col-span-2">
                <h3 className="text-[0.8rem] font-semibold uppercase tracking-wider text-ink-muted">{fmt(h.child, { n: i + 1 })}</h3>
                {v.children.length > 1 && (
                  <Button type="button" variant="danger" onClick={() => setV({ ...v, children: v.children.filter((_, j) => j !== i) })}>{h.removeChild}</Button>
                )}
              </div>
              <Field label={h.firstName} htmlFor={`c-fn-${i}`}><TextInput id={`c-fn-${i}`} value={c.firstName} onChange={(e) => setChild(i, { firstName: e.target.value })} /></Field>
              <Field label={h.birthDate} htmlFor={`c-dob-${i}`}><DateInput id={`c-dob-${i}`} placeholder={t.common.datePlaceholder} value={c.dateOfBirth} onChange={(iso) => setChild(i, { dateOfBirth: iso })} /></Field>
              <Field label={h.school} htmlFor={`c-sc-${i}`}>
                <Select id={`c-sc-${i}`} value={c.school ?? ""} onChange={(e) => setChild(i, { school: (e.target.value || null) as School | null })}>
                  <option value="">—</option>
                  {(Object.keys(h.schoolOptions) as School[]).map((k) => <option key={k} value={k}>{h.schoolOptions[k]}</option>)}
                </Select>
              </Field>
              <Field label={h.custody} htmlFor={`c-cu-${i}`}>
                <Select id={`c-cu-${i}`} value={c.custody ?? ""} onChange={(e) => setChild(i, { custody: (e.target.value || null) as Custody | null })}>
                  {(Object.keys(h.custodyOptions) as Custody[]).map((k) => <option key={k} value={k}>{h.custodyOptions[k]}</option>)}
                </Select>
              </Field>
            </div>
          ))}
          {v.children.length < 12 && (
            <Button type="button" variant="secondary" className="self-start" onClick={() => setV({ ...v, children: [...v.children, { firstName: "", dateOfBirth: null, school: null, custody: "me" }] })}>
              + {h.addChild}
            </Button>
          )}
          {!married && v.civilStatus && (
            <div>
              <h2 className="mb-3 font-semibold">{h.livesAloneQ}</h2>
              <div role="radiogroup" className="grid max-w-md grid-cols-2 gap-3">
                <Choice selected={v.livesAlone === "alone"} onClick={() => setV({ ...v, livesAlone: "alone" })} title={h.livesAloneOptions.alone} />
                <Choice selected={v.livesAlone === "couple"} onClick={() => setV({ ...v, livesAlone: "couple" })} title={h.livesAloneOptions.couple} />
              </div>
            </div>
          )}
        </section>
      )}
      <StepFooter t={t} busy={busy} error={error} />
    </form>
  );
}

// ── Step 3: situations ───────────────────────────────────────────────────────

function SituationStep({ t, initial, onDone }: { t: T; initial: WizardInitial; onDone: (count?: number) => void }) {
  const s = t.onboarding.situation;
  const [v, setV] = useState(initial.situation);
  const { busy, error, setError, save } = useSave(t);
  const toggle = (list: string[], code: string) => (list.includes(code) ? list.filter((c) => c !== code) : [...list, code]);
  const employed = v.work.includes("employed");

  async function submit() {
    const missing = [
      v.work.length === 0 && s.fieldNames.work,
      employed && !v.commute && s.fieldNames.commute,
      !v.housing && s.housingQ,
    ].filter(Boolean) as string[];
    if (missing.length) return setError(missingMessage(t, missing));
    const res = await save(() =>
      api<{ checklistCount: number }>("/api/me/situation", {
        method: "PUT",
        json: { ...v, commute: employed ? v.commute : null },
      }),
    );
    if (res) onDone(res.checklistCount);
  }

  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="flex flex-col gap-8">
      <div>
        <h1 className="text-4xl font-bold tracking-tight">{s.title}</h1>
        <p className="mt-2 font-serif text-lg italic text-ink-muted">{fmt(s.subtitle, { year: initial.taxYear })}</p>
      </div>

      <section>
        <h2 className="mb-3 font-semibold">{s.workQ}</h2>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(s.work) as (keyof typeof s.work)[]).map((k) => (
            <Choice key={k} multi selected={v.work.includes(k)} onClick={() => setV({ ...v, work: toggle(v.work, k) })} title={s.work[k]} />
          ))}
        </div>
      </section>

      {employed && (
        <section>
          <h2 className="mb-3 font-semibold">{s.commuteQ}</h2>
          <div role="radiogroup" className="grid gap-3 sm:grid-cols-3">
            {(Object.keys(s.commute) as (keyof typeof s.commute)[]).map((k) => (
              <Choice key={k} selected={v.commute === k} onClick={() => setV({ ...v, commute: k })} title={s.commute[k]} />
            ))}
          </div>
        </section>
      )}

      <section>
        <h2 className="mb-3 font-semibold">{s.housingQ}</h2>
        <div role="radiogroup" className="grid gap-3 sm:grid-cols-2">
          <Choice selected={v.housing === "tenant"} onClick={() => setV({ ...v, housing: "tenant" })} title={s.housing.tenant} hint={s.housing.tenantHint} />
          <Choice selected={v.housing === "owner"} onClick={() => setV({ ...v, housing: "owner" })} title={s.housing.owner} hint={s.housing.ownerHint} />
        </div>
        {v.housing === "owner" && (
          <div className="mt-3 grid gap-3 sm:grid-cols-3">
            {(Object.keys(s.owner) as (keyof typeof s.owner)[]).map((k) => (
              <Choice key={k} multi selected={v.owner[k]} onClick={() => setV({ ...v, owner: { ...v.owner, [k]: !v.owner[k] } })} title={s.owner[k]} />
            ))}
          </div>
        )}
      </section>

      <section>
        <h2 className="font-semibold">{s.financesQ}</h2>
        <p className="mb-3 text-[0.9rem] text-ink-muted">{s.financesHint}</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {(Object.keys(s.finance) as (keyof typeof s.finance)[]).map((k) => (
            <Choice key={k} multi selected={v.finances.includes(k)} onClick={() => setV({ ...v, finances: toggle(v.finances, k) })} title={s.finance[k]} />
          ))}
        </div>
      </section>
      <StepFooter t={t} busy={busy} error={error} />
    </form>
  );
}

// ── Step 4: consent ──────────────────────────────────────────────────────────

function ConsentStep({ t, initial, onDone }: { t: T; initial: WizardInitial; onDone: (count?: number) => void }) {
  const c = t.onboarding.consent;
  // Unticked by default (nLPD: explicit consent).
  const [terms, setTerms] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [sms, setSms] = useState(initial.smsReminders);
  const { busy, error, setError, save } = useSave(t);

  async function submit() {
    if (!terms || !privacy) return setError(c.required);
    const res = await save(() => api("/api/me/consent", { method: "POST", json: { terms, privacy, smsReminders: sms } }));
    if (res !== undefined) onDone();
  }


  return (
    <form onSubmit={(e) => { e.preventDefault(); void submit(); }} className="flex flex-col gap-6">
      <div>
        <h1 className="text-4xl font-bold tracking-tight">{c.title}</h1>
        <p className="mt-2 text-ink-muted">{c.intro}</p>
      </div>
      <div className="flex flex-col gap-3">
        <ConsentBox checked={terms} onChange={setTerms} label={c.terms} />
        <ConsentBox checked={privacy} onChange={setPrivacy} label={c.privacy} />
        <ConsentBox checked={sms} onChange={setSms} label={c.sms} hint={c.smsHint} />
      </div>
      <div className="flex flex-col items-end gap-4">
        {error && <div className="w-full"><Notice>{error}</Notice></div>}
        <Button type="submit" variant="orange" disabled={busy} className="min-w-48">
          {busy ? t.common.saving : c.finish}
        </Button>
      </div>
    </form>
  );
}

function ConsentBox({ checked, onChange, label, hint }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string }) {
  return (
    <label className="flex cursor-pointer items-start gap-4 rounded-2xl bg-white p-5 shadow-sm">
      <input type="checkbox" className="mt-1 h-6 w-6 shrink-0 accent-navy" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        <span className="font-semibold">{label}</span>
        {hint && <span className="mt-0.5 block text-[0.85rem] text-ink-muted">{hint}</span>}
      </span>
    </label>
  );
}
