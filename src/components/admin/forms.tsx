"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent, type ReactNode } from "react";
import { api } from "@/components/app/api";
import { btn, errorText } from "./actions";

export const input = "min-h-11 w-full rounded-xl border border-navy/15 bg-white px-3 text-[0.95rem] outline-none focus:border-navy focus:ring-2 focus:ring-navy/10";
export const labelCls = "text-[0.75rem] font-bold uppercase tracking-wider text-ink-muted";

export function useSubmit() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  async function run(fn: () => Promise<unknown>, after?: { redirect?: string; message?: string }) {
    setBusy(true);
    setError(null);
    setDone(null);
    try {
      await fn();
      if (after?.message) setDone(after.message);
      if (after?.redirect) router.push(after.redirect);
      router.refresh();
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  }
  return { busy, error, done, run };
}

export function Feedback({ error, done }: { error: string | null; done?: string | null }) {
  if (error) return <p role="alert" className="text-[0.85rem] font-medium text-orange-deep">{error}</p>;
  if (done) return <p role="status" className="text-[0.85rem] font-medium text-green">{done}</p>;
  return null;
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className={labelCls}>{label}</span>
      {children}
    </label>
  );
}

// ── New dossier ─────────────────────────────────────────────────────────────

export function NewDossierForm({ clients, staff, cantons, years }: {
  clients: { id: string; name: string | null; email: string | null }[];
  staff: { id: string; name: string | null; email: string | null }[];
  cantons: { code: string; name: string }[];
  years: number[];
}) {
  const { busy, error, run } = useSubmit();
  const router = useRouter();
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    await run(async () => {
      const res = await api<{ id: string }>("/api/admin/dossiers", {
        method: "POST",
        json: {
          clientEmail: f.get("clientEmail"),
          taxYear: Number(f.get("taxYear")),
          cantonCode: f.get("cantonCode"),
          clientType: f.get("clientType"),
          advisorId: f.get("advisorId") || null,
        },
      });
      router.push(`/dossiers/${res.id}`);
    });
  }
  return (
    <form onSubmit={submit} className="grid max-w-2xl gap-4 rounded-2xl bg-white p-6 shadow-sm sm:grid-cols-2">
      <div className="sm:col-span-2">
        <Field label="Client e-mail">
          <input name="clientEmail" type="email" required list="client-emails" className={input} placeholder="name@example.ch" />
          <datalist id="client-emails">
            {clients.map((c) => c.email && <option key={c.id} value={c.email}>{c.name ?? ""}</option>)}
          </datalist>
        </Field>
        <p className="mt-1 text-[0.8rem] text-ink-muted">The client must have signed in once (that creates their account).</p>
      </div>
      <Field label="Tax year">
        <select name="taxYear" className={input} defaultValue={years[years.length - 1]}>
          {years.map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
      </Field>
      <Field label="Canton">
        <select name="cantonCode" required className={input} defaultValue="">
          <option value="" disabled>Choose…</option>
          {cantons.map((c) => <option key={c.code} value={c.code}>{c.code} · {c.name}</option>)}
        </select>
      </Field>
      <Field label="Client type">
        <select name="clientType" className={input} defaultValue="returning">
          <option value="new">New client</option>
          <option value="returning">Returning client</option>
        </select>
      </Field>
      <Field label="Advisor">
        <select name="advisorId" className={input} defaultValue="">
          <option value="">Least busy advisor</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.name ?? s.email}</option>)}
        </select>
      </Field>
      <div className="flex items-center gap-4 sm:col-span-2">
        <button disabled={busy} className={`min-h-11 rounded-xl px-6 font-semibold ${btn.primary} disabled:opacity-50`}>{busy ? "Creating…" : "Create dossier"}</button>
        <Feedback error={error} />
      </div>
    </form>
  );
}

// ── Dossier header (status, advisor, plan, price) ───────────────────────────

export function DossierControls({ id, status, advisorId, price, unpaid, staff, canAssign }: {
  id: string;
  status: string;
  advisorId: string | null;
  price: { total: string; agreed: boolean };
  /** Something is still due: warn before completing. */
  unpaid: boolean;
  staff: { id: string; name: string | null; email: string | null }[];
  canAssign: boolean;
}) {
  const { busy, error, run } = useSubmit();
  const patch = (json: Record<string, unknown>) => run(() => api(`/api/admin/dossiers/${id}`, { method: "PATCH", json }));
  const statusTone: Record<string, string> = { draft: "bg-[#fff1cf]", submitted: "bg-[#fde0d8]", in_progress: "bg-[#e3e8f3]", completed: "bg-green-soft", cancelled: "bg-[#ece7df]" };
  const sel = "min-h-11 rounded-xl border border-navy/15 px-3 text-[0.9rem] font-semibold disabled:opacity-60";
  return (
    <div className="flex flex-wrap items-end gap-3">
      <Field label="Status">
        <select
          disabled={busy || status === "cancelled"}
          title={status === "cancelled" ? "A cancelled dossier can't be reopened" : undefined}
          value={status}
          onChange={(e) => {
            if (e.target.value === "completed" && unpaid && !window.confirm("This dossier isn't paid yet. Complete it anyway?")) return;
            patch({ status: e.target.value });
          }}
          className={`${sel} ${statusTone[status] ?? "bg-white"}`}>
          {[["draft", "Draft"], ["submitted", "Submitted"], ["in_progress", "In progress"], ["completed", "Completed"], ...(status === "cancelled" ? [["cancelled", "Cancelled"]] : [])].map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
      </Field>
      <Field label="Advisor">
        <select disabled={busy || !canAssign} value={advisorId ?? ""} onChange={(e) => patch({ advisorId: e.target.value || null })} className={`${sel} bg-white`} title={canAssign ? undefined : "Only admins can reassign dossiers"}>
          <option value="">Unassigned</option>
          {staff.map((s) => <option key={s.id} value={s.id}>{s.name ?? s.email}</option>)}
        </select>
      </Field>
      <div className="flex flex-col gap-1.5">
        <span className={labelCls}>{price.agreed ? "Agreed price" : "Price (not agreed)"}</span>
        <Link href={`/dossiers/${id}?tab=payments`} className={`${sel} inline-flex items-center bg-white hover:border-navy`}>
          {price.total} CHF
        </Link>
      </div>
      <Feedback error={error} />
    </div>
  );
}

// ── Checklist review ────────────────────────────────────────────────────────

export function ReviewActions({ itemId, status, hasDocuments, blocked }: { itemId: string; status: string; hasDocuments: boolean; blocked: boolean }) {
  const { busy, error, run } = useSubmit();
  const [redo, setRedo] = useState(false);
  const [note, setNote] = useState("");
  const post = (json: unknown) => run(() => api(`/api/admin/checklist-items/${itemId}`, { method: "POST", json }), {});
  const b = "min-h-11 rounded-xl px-5 text-[0.95rem] font-semibold disabled:opacity-50";

  if (status === "validated" || status === "not_needed") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <p className="text-[0.9rem] text-ink-muted">{status === "validated" ? "Validated." : "Marked as not needed this year."}</p>
        <button disabled={busy} onClick={() => post({ action: "reopen" })} className={`${b} ${btn.outline}`}>Reopen</button>
        <Feedback error={error} />
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-3">
        <button disabled={busy || !hasDocuments || blocked} title={blocked ? "A file failed the virus scan" : !hasDocuments ? "Nothing uploaded yet" : undefined} onClick={() => post({ action: "validate" })} className={`${b} ${btn.green}`}>Validate</button>
        <button disabled={busy} onClick={() => setRedo((v) => !v)} className={`${b} ${btn.redSoft}`} aria-expanded={redo}>Ask to redo</button>
        <button disabled={busy} onClick={() => post({ action: "not_needed" })} className={`${b} ${btn.outline}`}>Not needed this year</button>
      </div>
      {redo && (
        <form
          onSubmit={(e) => { e.preventDefault(); post({ action: "redo", note }).then(() => { setRedo(false); setNote(""); }); }}
          className="flex flex-col gap-2"
        >
          <label className={labelCls} htmlFor={`note-${itemId}`}>What should the client redo? (they see this note)</label>
          <textarea id={`note-${itemId}`} required minLength={3} maxLength={1000} value={note} onChange={(e) => setNote(e.target.value)} rows={3} className={`${input} py-2`} placeholder="e.g. Page 2 is missing, please photograph both sides." />
          <button disabled={busy} className={`${b} ${btn.primary} self-start`}>Send to the client</button>
        </form>
      )}
      <Feedback error={error} />
    </div>
  );
}

export function RequestDocument({ dossierId, types, persons }: { dossierId: string; types: { id: string; label: string }[]; persons: { id: string; firstName: string }[] }) {
  const { busy, error, run } = useSubmit();
  const [open, setOpen] = useState(false);
  if (!open) return <button onClick={() => setOpen(true)} className="text-[0.85rem] font-semibold hover:underline">+ Request a document</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        run(() => api(`/api/admin/dossiers/${dossierId}/checklist`, { method: "POST", json: { documentTypeId: f.get("type"), personId: f.get("person") || null, note: String(f.get("note") ?? "") || undefined } })).then(() => setOpen(false));
      }}
      className="mt-2 flex w-full flex-col gap-2 rounded-xl bg-[#f7f3ec] p-3"
    >
      <select name="type" required className={input} defaultValue="">
        <option value="" disabled>Document type…</option>
        {types.map((t) => <option key={t.id} value={t.id}>{t.label.replaceAll("{firstName}", "…")}</option>)}
      </select>
      <select name="person" className={input} defaultValue="">
        <option value="">Whole household</option>
        {persons.map((p) => <option key={p.id} value={p.id}>{p.firstName}</option>)}
      </select>
      <input name="note" maxLength={1000} className={input} placeholder="Note for the client (optional)" />
      <div className="flex items-center gap-3">
        <button disabled={busy} className={`min-h-10 rounded-xl px-4 text-[0.9rem] font-semibold ${btn.primary} disabled:opacity-50`}>Add to checklist</button>
        <button type="button" onClick={() => setOpen(false)} className="text-[0.85rem] font-semibold underline">Cancel</button>
      </div>
      <Feedback error={error} />
    </form>
  );
}

// ── Messages, signatures, payments ──────────────────────────────────────────

export function ReplyForm({ dossierId, placeholder }: { dossierId: string; placeholder: string }) {
  const { busy, error, run } = useSubmit();
  const [body, setBody] = useState("");
  return (
    <form
      onSubmit={(e) => { e.preventDefault(); if (body.trim()) run(() => api(`/api/admin/dossiers/${dossierId}/messages`, { method: "POST", json: { body } })).then(() => setBody("")); }}
      className="flex flex-col gap-2"
    >
      <div className="flex gap-2">
        <input value={body} onChange={(e) => setBody(e.target.value)} maxLength={4000} placeholder={placeholder} aria-label="Reply" className={input} />
        <button disabled={busy || !body.trim()} className={`min-h-11 rounded-xl px-5 font-semibold ${btn.primary} disabled:opacity-50`}>Send</button>
      </div>
      <Feedback error={error} />
    </form>
  );
}

export function SignatureUpload({ dossierId, signers }: { dossierId: string; signers: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [purpose, setPurpose] = useState("tax_return");
  async function upload(file: File) {
    setBusy(true);
    setError(null);
    setDone(null);
    const form = new FormData();
    form.set("file", file);
    form.set("purpose", purpose);
    try {
      const res = await fetch(`/api/admin/dossiers/${dossierId}/signatures`, { method: "POST", body: form, credentials: "same-origin" });
      const body = await res.json().catch(() => null);
      if (!res.ok) throw new Error(body?.error?.message ?? "Upload failed");
      setDone(`Sent to ${body.data.signers.join(" and ")}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Upload failed");
    }
    setBusy(false);
  }
  return (
    <div className="flex flex-col gap-3">
      <select value={purpose} onChange={(e) => setPurpose(e.target.value)} aria-label="Document" className="min-h-10 rounded-xl border-0 bg-white/15 px-3 text-[0.9rem] font-semibold text-cream [&>option]:text-navy">
        <option value="tax_return">Tax return</option>
        <option value="mandate">Mandate</option>
        <option value="other">Other document</option>
      </select>
      <label className={`flex min-h-12 cursor-pointer items-center justify-center rounded-xl px-5 text-center font-semibold ${btn.yellow} ${busy ? "pointer-events-none opacity-60" : ""}`}>
        {busy ? "Uploading…" : "Upload PDF and send for signature"}
        <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); e.target.value = ""; }} />
      </label>
      <p className="text-[0.8rem] text-cream/70">Goes to {signers} for e-signature.</p>
      {error && <p role="alert" className="text-[0.85rem] font-medium text-orange">{error}</p>}
      {done && <p role="status" className="text-[0.85rem] font-medium text-yellow">{done}</p>}
    </div>
  );
}

export function PaymentForm({ dossierId, suggested }: { dossierId: string; suggested: string | null }) {
  const { busy, error, run } = useSubmit();
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        run(() => api(`/api/admin/dossiers/${dossierId}/payments`, { method: "POST", json: { amountChf: f.get("amount"), method: f.get("method"), providerReference: f.get("ref") || undefined } }));
      }}
      className="flex flex-wrap items-end gap-3"
    >
      <Field label="Amount (CHF)"><input name="amount" required defaultValue={suggested ?? ""} inputMode="decimal" className={`${input} w-32`} /></Field>
      <Field label="Method">
        <select name="method" className={`${input} w-36`} defaultValue="twint">
          <option value="twint">TWINT</option>
          <option value="card">Card</option>
          <option value="invoice">Invoice</option>
        </select>
      </Field>
      <Field label="Reference"><input name="ref" maxLength={200} className={`${input} w-48`} placeholder="optional" /></Field>
      <button disabled={busy} className={`min-h-11 rounded-xl px-5 font-semibold ${btn.primary} disabled:opacity-50`}>Record payment</button>
      <Feedback error={error} />
    </form>
  );
}

// ── Clients & staff ─────────────────────────────────────────────────────────

export function RoleSelect({ userId, role, disabled }: { userId: string; role: string; disabled?: boolean }) {
  const { busy, error, run } = useSubmit();
  return (
    <div className="flex flex-col gap-1">
      <select
        disabled={busy || disabled}
        value={role}
        title={disabled ? "You can't change your own role" : undefined}
        onChange={(e) => {
          const next = e.target.value;
          if (window.confirm(`Change the role to ${next}? They will be signed out of the admin panel.`)) run(() => api(`/api/admin/users/${userId}`, { method: "PATCH", json: { role: next } }));
        }}
        className={input}
      >
        <option value="client">Client</option>
        <option value="advisor">Advisor</option>
        <option value="admin">Admin</option>
      </select>
      <Feedback error={error} />
    </div>
  );
}

export function AddStaffForm() {
  const { busy, error, done, run } = useSubmit();
  const [open, setOpen] = useState(false);
  if (!open) return <button onClick={() => setOpen(true)} className={`min-h-11 rounded-xl px-5 font-semibold ${btn.primary}`}>+ Add an advisor</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        run(() => api("/api/admin/users", { method: "POST", json: { email: f.get("email"), name: f.get("name"), role: f.get("role") } }), { message: "Added. They sign in at this address and set up their authenticator app." }).then(() => form.reset());
      }}
      className="flex w-full flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-sm"
    >
      <Field label="Name"><input name="name" required minLength={2} className={`${input} w-52`} /></Field>
      <Field label="Work e-mail"><input name="email" type="email" required className={`${input} w-64`} /></Field>
      <Field label="Role">
        <select name="role" className={`${input} w-36`} defaultValue="advisor">
          <option value="advisor">Advisor</option>
          <option value="admin">Admin</option>
        </select>
      </Field>
      <button disabled={busy} className={`min-h-11 rounded-xl px-5 font-semibold ${btn.primary} disabled:opacity-50`}>Add</button>
      <button type="button" onClick={() => setOpen(false)} className="min-h-11 text-[0.9rem] font-semibold underline">Close</button>
      <div className="w-full"><Feedback error={error} done={done} /></div>
    </form>
  );
}

// ── Price plans ─────────────────────────────────────────────────────────────

export type PriceKind = "base" | "addon" | "discount" | "adjustment";
export const PRICE_KINDS: [PriceKind, string][] = [["base", "Base"], ["addon", "Add-on"], ["discount", "Discount"], ["adjustment", "Adjustment"]];

export function PricePlanRow({ plan, dossiers }: { plan: { id: string; code: string; nameFr: string; nameEn: string; nameDe: string | null; nameIt: string | null; kind: PriceKind; priceChf: string; isActive: boolean }; dossiers: number }) {
  const { busy, error, run } = useSubmit();
  const [v, setV] = useState(plan);
  const dirty = v.nameFr !== plan.nameFr || v.nameEn !== plan.nameEn || (v.nameDe ?? "") !== (plan.nameDe ?? "") || (v.nameIt ?? "") !== (plan.nameIt ?? "") || v.kind !== plan.kind || v.priceChf !== plan.priceChf;
  const save = (next = v) => run(() => api(`/api/admin/price-plans/${plan.id}`, { method: "PUT", json: { nameFr: next.nameFr, nameEn: next.nameEn, nameDe: next.nameDe, nameIt: next.nameIt, kind: next.kind, priceChf: next.priceChf, isActive: next.isActive } }));
  const cell = "min-h-10 w-full rounded-lg border border-transparent bg-transparent px-2 hover:border-navy/15 focus:border-navy focus:bg-white outline-none";
  return (
    <tr className="border-b border-navy/5 last:border-0">
      <td className="px-3 py-2 font-mono text-[0.85rem]">{plan.code}</td>
      <td className="px-1 py-2"><input aria-label="Name in French" value={v.nameFr} onChange={(e) => setV({ ...v, nameFr: e.target.value })} className={cell} /></td>
      <td className="px-1 py-2"><input aria-label="Name in English" value={v.nameEn} onChange={(e) => setV({ ...v, nameEn: e.target.value })} className={cell} /></td>
      <td className="px-1 py-2"><input aria-label="Name in German" value={v.nameDe ?? ""} onChange={(e) => setV({ ...v, nameDe: e.target.value })} className={cell} /></td>
      <td className="px-1 py-2"><input aria-label="Name in Italian" value={v.nameIt ?? ""} onChange={(e) => setV({ ...v, nameIt: e.target.value })} className={cell} /></td>
      <td className="px-1 py-2">
        <select aria-label="Type" value={v.kind} onChange={(e) => setV({ ...v, kind: e.target.value as PriceKind })} className={cell}>
          {PRICE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </td>
      <td className="px-1 py-2"><input aria-label="Price in CHF" value={v.priceChf} inputMode="decimal" onChange={(e) => setV({ ...v, priceChf: e.target.value })} className={`${cell} w-28 font-bold`} /></td>
      <td className="px-3 py-2 tabular-nums">{dossiers}</td>
      <td className="px-3 py-2">
        <button
          type="button"
          role="switch"
          aria-checked={v.isActive}
          aria-label={`${plan.code} active`}
          disabled={busy}
          onClick={() => { const next = { ...v, isActive: !v.isActive }; setV(next); save(next); }}
          className={`relative h-7 w-12 rounded-full transition ${v.isActive ? "bg-green" : "bg-[#d9d1c5]"}`}
        >
          <span className={`absolute top-1 h-5 w-5 rounded-full bg-white shadow transition ${v.isActive ? "left-6" : "left-1"}`} />
        </button>
      </td>
      <td className="px-3 py-2">
        {dirty && <button disabled={busy} onClick={() => save()} className={`min-h-9 rounded-lg px-3 text-[0.85rem] font-semibold ${btn.primary}`}>Save</button>}
        <Feedback error={error} />
      </td>
    </tr>
  );
}

export function NewPricePlanForm() {
  const { busy, error, run } = useSubmit();
  const [open, setOpen] = useState(false);
  if (!open) return <button onClick={() => setOpen(true)} className={`min-h-11 rounded-xl px-5 font-semibold ${btn.primary}`}>+ New price plan</button>;
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        run(() => api("/api/admin/price-plans", { method: "POST", json: { code: f.get("code"), nameFr: f.get("nameFr"), nameEn: f.get("nameEn"), nameDe: f.get("nameDe"), nameIt: f.get("nameIt"), kind: f.get("kind"), priceChf: f.get("price"), isActive: true } })).then(() => setOpen(false));
      }}
      className="flex flex-wrap items-end gap-3 rounded-2xl bg-white p-4 shadow-sm"
    >
      <Field label="Code"><input name="code" required pattern="[a-z][a-z0-9_]{1,39}" placeholder="couple_kids" className={`${input} w-40 font-mono`} /></Field>
      <Field label="Name · French"><input name="nameFr" required className={`${input} w-48`} /></Field>
      <Field label="Name · English"><input name="nameEn" required className={`${input} w-48`} /></Field>
      <Field label="Name · German"><input name="nameDe" className={`${input} w-48`} /></Field>
      <Field label="Name · Italian"><input name="nameIt" className={`${input} w-48`} /></Field>
      <Field label="Type">
        <select name="kind" className={`${input} w-36`}>{PRICE_KINDS.map(([k, l]) => <option key={k} value={k}>{l}</option>)}</select>
      </Field>
      <Field label="Price (CHF)"><input name="price" required inputMode="decimal" className={`${input} w-28`} /></Field>
      <button disabled={busy} className={`min-h-11 rounded-xl px-5 font-semibold ${btn.primary} disabled:opacity-50`}>Create</button>
      <button type="button" onClick={() => setOpen(false)} className="min-h-11 text-[0.9rem] font-semibold underline">Cancel</button>
      <div className="w-full"><Feedback error={error} /></div>
    </form>
  );
}
