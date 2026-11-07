"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { api } from "@/components/app/api";
import type { ChecklistCondition, ChecklistPredicate } from "@/server/db/schema/checklist";
import { btn, errorText } from "./actions";
import { Feedback, input, labelCls } from "./forms";

type Rule = { cantonCode: string | null; condition: ChecklistCondition };
type TypeRow = { id: string; code: string; labelEn: string; rules: number };
type Selected = { id: string; code: string; labelFr: string; labelEn: string; labelDe: string | null; labelIt: string | null; rules: Rule[] } | null;

const SCOPES = [
  ["client", "Main client"],
  ["spouse", "Spouse"],
  ["child", "Each child"],
  ["dossier", "Household (once)"],
] as const;

const DOSSIER_VALUES: Record<string, string[]> = {
  clientType: ["new", "returning"],
  civilStatus: ["single", "married", "separated", "widowed", "cohabiting"],
  livesAlone: ["alone", "couple"],
};
const PERSON_VALUES: Record<string, string[]> = {
  school: ["preschool", "compulsory", "apprenticeship", "higher", "none"],
  custody: ["me", "shared", "other"],
};

export function TypeList({ types, selectedId }: { types: TypeRow[]; selectedId: string | null }) {
  const [q, setQ] = useState("");
  const shown = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? types.filter((t) => t.labelEn.toLowerCase().includes(s) || t.code.includes(s)) : types;
  }, [q, types]);
  return (
    <section className="flex flex-col gap-2 rounded-2xl bg-white p-3 shadow-sm">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search types" aria-label="Search document types" className={input} />
      <ul className="flex max-h-[70vh] flex-col gap-0.5 overflow-y-auto">
        {shown.map((t) => (
          <li key={t.id}>
            <Link href={`/rules?type=${t.id}`} scroll={false} aria-current={t.id === selectedId ? "true" : undefined} className={`block rounded-xl px-3 py-2.5 ${t.id === selectedId ? "bg-navy text-white" : "hover:bg-[#f7f3ec]"}`}>
              <span className="block text-[0.9rem] font-semibold leading-snug">{t.labelEn}</span>
              <span className={`block font-mono text-[0.72rem] ${t.id === selectedId ? "text-white/70" : "text-ink-muted"}`}>
                {t.code}{t.rules === 0 && " · manual only"}
              </span>
            </Link>
          </li>
        ))}
        {shown.length === 0 && <li className="px-3 py-4 text-[0.9rem] text-ink-muted">No match.</li>}
      </ul>
    </section>
  );
}

export function RulesEditor({ selected, cantons, recent, situationCodes, isNew }: {
  selected: Selected;
  cantons: { code: string; name: string }[];
  recent: { id: string; taxYear: number; clientName: string }[];
  situationCodes: Record<string, readonly string[]>;
  isNew: boolean;
}) {
  const router = useRouter();
  const [code, setCode] = useState(isNew ? "" : (selected?.code ?? ""));
  const [labels, setLabels] = useState({
    labelFr: isNew ? "" : (selected?.labelFr ?? ""),
    labelEn: isNew ? "" : (selected?.labelEn ?? ""),
    labelDe: isNew ? "" : (selected?.labelDe ?? ""),
    labelIt: isNew ? "" : (selected?.labelIt ?? ""),
  });
  const [rules, setRules] = useState<Rule[]>(isNew || !selected ? [] : selected.rules);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [testId, setTestId] = useState(recent[0]?.id ?? "");
  const [test, setTest] = useState<string | null>(null);

  const setRule = (i: number, r: Rule) => setRules(rules.map((x, j) => (j === i ? r : x)));

  async function call(fn: () => Promise<unknown>, message: string) {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      await fn();
      setDone(message);
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  }

  const body = { ...labels, labelDe: labels.labelDe || null, labelIt: labels.labelIt || null, rules };
  const save = () =>
    isNew
      ? call(async () => {
          const res = await api<{ id: string }>("/api/admin/document-types", { method: "POST", json: { ...body, code } });
          router.push(`/rules?type=${res.id}`);
        }, "Created.")
      : call(() => api(`/api/admin/document-types/${selected!.id}`, { method: "PUT", json: body }), "Saved. Use “Apply to open dossiers” to update existing checklists.");

  async function runTest() {
    setTest(null);
    setError(null);
    try {
      const r = await api<{ dossier: string; appears: boolean; for: string[] }>("/api/admin/document-types/test", { method: "POST", json: { dossierId: testId, rules } });
      setTest(r.appears ? `${r.dossier} → appears on the checklist (${r.for.join(", ")})` : `${r.dossier} → doesn’t appear`);
    } catch (err) {
      setError(errorText(err));
    }
  }

  if (!selected && !isNew) return <section className="rounded-2xl bg-white p-6 shadow-sm">No document types yet.</section>;

  return (
    <div className="flex flex-col gap-4">
      <section className="grid gap-4 rounded-2xl bg-white p-5 shadow-sm sm:grid-cols-2">
        <label className="flex flex-col gap-1.5">
          <span className={labelCls}>Code</span>
          <input value={code} onChange={(e) => setCode(e.target.value)} readOnly={!isNew} placeholder="new_document_type" className={`${input} font-mono ${isNew ? "" : "bg-[#f1ebe2]"}`} />
        </label>
        {(
          [
            ["labelFr", "Label · French"],
            ["labelEn", "Label · English"],
            ["labelDe", "Label · German"],
            ["labelIt", "Label · Italian"],
          ] as const
        ).map(([k, l]) => (
          <label key={k} className="flex flex-col gap-1.5">
            <span className={labelCls}>{l}{(k === "labelDe" || k === "labelIt") && " (optional, falls back to English)"}</span>
            <input value={labels[k]} onChange={(e) => setLabels({ ...labels, [k]: e.target.value })} className={input} />
          </label>
        ))}
        <p className="text-[0.8rem] text-ink-muted sm:col-span-2">Use <code className="rounded bg-sand px-1">{"{firstName}"}</code> for the spouse’s or child’s first name.</p>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="text-lg font-bold">When does it appear?</h2>
        {rules.length === 0 && <p className="mt-2 text-[0.9rem] text-ink-muted">No rule: this document is only added by hand (“Request a document”).</p>}
        <div className="mt-3 flex flex-col gap-4">
          {rules.map((r, i) => (
            <RuleCard key={i} rule={r} index={i} total={rules.length} cantons={cantons} situationCodes={situationCodes} onChange={(x) => setRule(i, x)} onRemove={() => setRules(rules.filter((_, j) => j !== i))} />
          ))}
        </div>
        <button type="button" onClick={() => setRules([...rules, { cantonCode: null, condition: { scope: "client", all: [] } }])} className="mt-4 min-h-10 rounded-xl border-2 border-dashed border-navy/20 px-4 text-[0.9rem] font-semibold hover:border-navy/50">
          + Add {rules.length ? "another rule (OR)" : "a rule"}
        </button>
      </section>

      <section className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
        <div className="flex flex-1 flex-wrap items-center gap-2 text-[0.9rem]">
          <span className="font-semibold">Test on a dossier</span>
          <select value={testId} onChange={(e) => setTestId(e.target.value)} className="min-h-10 rounded-xl border border-navy/15 px-2 text-[0.85rem]">
            {recent.map((d) => <option key={d.id} value={d.id}>{d.clientName} {d.taxYear}</option>)}
          </select>
          <button type="button" disabled={!testId} onClick={runTest} className="font-semibold underline underline-offset-4">Test</button>
          {test && <span className={`font-semibold ${test.includes("appears on") ? "text-green" : "text-orange-deep"}`}>{test}</span>}
        </div>
        {!isNew && (
          <button
            type="button"
            disabled={busy}
            onClick={() => { if (window.confirm("Re-run the saved rules on every open dossier? New items are added; untouched items that no longer apply are removed.")) call(async () => { const r = await api<{ dossiers: number }>("/api/admin/checklist/apply", { method: "POST" }); setDone(`Applied to ${r.dossiers} open dossiers.`); }, "Applied."); }}
            className={`min-h-11 rounded-xl px-5 font-semibold ${btn.outlineStrong} disabled:opacity-50`}
          >
            Apply to open dossiers
          </button>
        )}
        <button type="button" disabled={busy} onClick={save} className={`min-h-11 rounded-xl px-5 font-semibold ${btn.primary} disabled:opacity-50`}>{isNew ? "Create document type" : "Save rule"}</button>
        <div className="w-full"><Feedback error={error} done={done} /></div>
      </section>
    </div>
  );
}

function RuleCard({ rule, index, total, cantons, situationCodes, onChange, onRemove }: {
  rule: Rule;
  index: number;
  total: number;
  cantons: { code: string; name: string }[];
  situationCodes: Record<string, readonly string[]>;
  onChange: (r: Rule) => void;
  onRemove: () => void;
}) {
  const c = rule.condition;
  const complex = Boolean(c.all?.length && c.any?.length);
  const [json, setJson] = useState(false);
  const [text, setText] = useState(() => JSON.stringify(rule, null, 2));
  const [jsonError, setJsonError] = useState<string | null>(null);
  const match: "all" | "any" = c.any?.length && !c.all?.length ? "any" : "all";
  const preds = (match === "all" ? c.all : c.any) ?? [];
  const setPreds = (p: ChecklistPredicate[]) => onChange({ ...rule, condition: { scope: c.scope, [match]: p } });
  const sel = "min-h-10 w-full rounded-xl border border-navy/15 bg-white px-2 text-[0.88rem]";

  return (
    <div className="rounded-2xl border border-navy/10 p-4">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-[0.8rem] font-bold text-ink-muted">{total > 1 ? `RULE ${index + 1}` : "RULE"}</p>
        <div className="flex gap-3 text-[0.85rem] font-semibold">
          <button type="button" onClick={() => { setText(JSON.stringify(rule, null, 2)); setJson((v) => !v); setJsonError(null); }} className="rounded-lg border border-navy/15 px-3 py-1 hover:bg-sand">{json ? "Hide JSON" : "Show JSON"}</button>
          <button type="button" onClick={onRemove} className="text-orange-deep hover:underline">Remove</button>
        </div>
      </div>

      {json || complex ? (
        <div className="flex flex-col gap-2">
          {complex && !json && <p className="text-[0.85rem] text-ink-muted">This rule combines AND and OR conditions; edit it as JSON.</p>}
          <textarea
            value={text}
            rows={10}
            spellCheck={false}
            onChange={(e) => {
              setText(e.target.value);
              try {
                const parsed = JSON.parse(e.target.value) as Rule;
                if (!parsed?.condition?.scope) throw new Error("Missing condition.scope");
                setJsonError(null);
                onChange({ cantonCode: parsed.cantonCode ?? null, condition: parsed.condition });
              } catch (err) {
                setJsonError(err instanceof Error ? err.message : "Invalid JSON");
              }
            }}
            className="w-full rounded-xl border border-navy/15 bg-[#fbf9f5] p-3 font-mono text-[0.8rem]"
          />
          {jsonError && <p className="text-[0.8rem] text-orange-deep">{jsonError}</p>}
        </div>
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1"><span className={labelCls}>Canton</span>
              <select value={rule.cantonCode ?? ""} onChange={(e) => onChange({ ...rule, cantonCode: e.target.value || null })} className={sel}>
                <option value="">All cantons</option>
                {cantons.map((x) => <option key={x.code} value={x.code}>{x.code} · {x.name}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1"><span className={labelCls}>One item per</span>
              <select value={c.scope} onChange={(e) => onChange({ ...rule, condition: { ...c, scope: e.target.value as ChecklistCondition["scope"] } })} className={sel}>
                {SCOPES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1"><span className={labelCls}>Match</span>
              <select value={match} onChange={(e) => onChange({ ...rule, condition: { scope: c.scope, [e.target.value]: preds } })} className={sel}>
                <option value="all">All conditions (AND)</option>
                <option value="any">Any condition (OR)</option>
              </select>
            </label>
          </div>
          <ul className="mt-3 flex flex-col gap-2">
            {preds.map((p, i) => (
              <li key={i}>
                <PredicateRow p={p} situationCodes={situationCodes} onChange={(x) => setPreds(preds.map((y, j) => (j === i ? x : y)))} onRemove={() => setPreds(preds.filter((_, j) => j !== i))} />
              </li>
            ))}
            {preds.length === 0 && <li className="text-[0.85rem] text-ink-muted">No condition: always applies{c.scope === "child" ? " (to every child)" : c.scope === "spouse" ? " (when married)" : ""}.</li>}
          </ul>
          <AddCondition onAdd={(p) => setPreds([...preds, p])} />
        </>
      )}
    </div>
  );
}

function PredicateRow({ p, situationCodes, onChange, onRemove }: { p: ChecklistPredicate; situationCodes: Record<string, readonly string[]>; onChange: (p: ChecklistPredicate) => void; onRemove: () => void }) {
  let kind: string;
  let field: string;
  let options: readonly string[] = [];
  if ("situation" in p) { kind = "Situation"; field = p.situation; options = situationCodes[p.situation] ?? []; }
  else if ("dossier" in p) { kind = "Dossier"; field = p.dossier; options = DOSSIER_VALUES[p.dossier]; }
  else if ("anyChild" in p) { kind = "Any child"; field = ""; }
  else if (p.person === "ageBelow") { kind = "Person"; field = "age below"; }
  else { kind = "Person"; field = p.person; options = PERSON_VALUES[p.person]; }

  const chip = (v: string, on: boolean, toggle: () => void) => (
    <button key={v} type="button" onClick={toggle} aria-pressed={on} className={`rounded-full border px-2.5 py-0.5 text-[0.8rem] font-semibold ${on ? "border-navy bg-white" : "border-dashed border-navy/25 text-ink-muted hover:border-navy/50"}`}>{v}</button>
  );

  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl bg-[#f7f3ec] px-3 py-2.5">
      <span className="rounded-md bg-navy px-2 py-0.5 text-[0.7rem] font-bold uppercase text-white">{kind}</span>
      {"anyChild" in p ? (
        <span className="text-[0.85rem]">at least one child matches {p.anyChild.length} condition{p.anyChild.length > 1 ? "s" : ""} (edit with Show JSON)</span>
      ) : "in" in p ? (
        <>
          <span className="font-semibold">{field}</span>
          <span className="text-[0.85rem] text-ink-muted">is one of</span>
          {options.map((v) => chip(v, p.in.includes(v), () => {
            const next = p.in.includes(v) ? p.in.filter((x) => x !== v) : [...p.in, v];
            if (next.length) onChange({ ...p, in: next } as ChecklistPredicate);
          }))}
        </>
      ) : (
        <>
          <span className="font-semibold">age on 31.12 below</span>
          <input type="number" min={0} max={120} value={p.value} onChange={(e) => onChange({ ...p, value: Number(e.target.value) })} className="h-8 w-16 rounded-lg border border-navy/15 px-2" aria-label="Age" />
          <label className="flex items-center gap-1.5 text-[0.85rem]"><input type="checkbox" checked={p.ifUnknown} onChange={(e) => onChange({ ...p, ifUnknown: e.target.checked })} /> also when no birth date</label>
        </>
      )}
      <button type="button" onClick={onRemove} aria-label="Remove condition" className="ml-auto font-bold text-orange-deep">×</button>
    </div>
  );
}

function AddCondition({ onAdd }: { onAdd: (p: ChecklistPredicate) => void }) {
  const [v, setV] = useState("");
  const choices: [string, string, ChecklistPredicate][] = [
    ["s:work", "Situation · work", { situation: "work", in: ["employed"] }],
    ["s:commute", "Situation · commute", { situation: "commute", in: ["public_transport"] }],
    ["s:housing", "Situation · housing", { situation: "housing", in: ["tenant"] }],
    ["s:finance", "Situation · finance", { situation: "finance", in: ["pillar3a"] }],
    ["d:clientType", "Dossier · client type", { dossier: "clientType", in: ["new"] }],
    ["d:civilStatus", "Dossier · civil status", { dossier: "civilStatus", in: ["married"] }],
    ["d:livesAlone", "Dossier · raises children", { dossier: "livesAlone", in: ["alone"] }],
    ["p:school", "Person · school", { person: "school", in: ["preschool"] }],
    ["p:custody", "Person · custody", { person: "custody", in: ["me"] }],
    ["p:age", "Person · age below", { person: "ageBelow", value: 14, ifUnknown: true }],
  ];
  return (
    <select
      value={v}
      onChange={(e) => { const c = choices.find((x) => x[0] === e.target.value); if (c) onAdd(c[2]); setV(""); }}
      className="mt-3 min-h-10 rounded-xl border-2 border-dashed border-navy/20 bg-white px-3 text-[0.88rem] font-semibold"
      aria-label="Add condition"
    >
      <option value="">+ Add condition</option>
      {choices.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
    </select>
  );
}
