import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FilterForm } from "@/components/admin/actions";
import { ago, chf } from "@/components/admin/format";
import { SearchIcon } from "@/components/admin/icons";
import { Empty, LinkButton, PageTitle, Pill, Progress, td, th } from "@/components/admin/ui";
import { getViewer } from "@/server/auth/current-staff";
import { adminService, DOSSIER_STATUSES } from "@/server/modules/admin";
import { dossierFiltersFrom } from "@/server/modules/admin/filters";

export const metadata: Metadata = { title: "Dossiers" };

const LABEL: Record<string, string> = { draft: "Draft", submitted: "Submitted", in_progress: "In progress", completed: "Completed", cancelled: "Cancelled" };
type Search = Record<string, string | string[] | undefined>;

export default function DossiersPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-navy/[0.04]" />}>
      <Dossiers searchParams={searchParams} />
    </Suspense>
  );
}

async function Dossiers({ searchParams }: { searchParams: Promise<Search> }) {
  const viewer = await getViewer();
  const sp = await searchParams;
  const f = dossierFiltersFrom(sp);
  const page = Math.max(1, Number(sp.page) || 1);
  const data = await adminService().dossiers(viewer, f, page);
  const total = Object.values(data.counts).reduce((a, b) => a + (b ?? 0), 0);

  // Same filters, other status / page.
  const link = (patch: Record<string, string | undefined>) => {
    const q = new URLSearchParams();
    const merged = { q: f.q, year: f.year?.toString(), canton: f.canton, advisor: f.advisor, type: f.clientType, status: f.status, ...patch };
    for (const [k, v] of Object.entries(merged)) if (v) q.set(k, v);
    const s = q.toString();
    return s ? `?${s}` : "?";
  };
  const exportHref = `/api/admin/dossiers/export${link({ page: undefined }).replace(/^\?$/, "")}`;

  const select = "min-h-10 rounded-xl border border-navy/15 bg-white px-3 text-[0.9rem]";
  return (
    <div className="mx-auto max-w-7xl">
      <PageTitle
        actions={
          <>
            <LinkButton href={exportHref} variant="secondary" download>Export CSV</LinkButton>
            {viewer.role === "admin" && <LinkButton href="/dossiers/new">+ New dossier for a client</LinkButton>}
          </>
        }
      >
        Dossiers
      </PageTitle>

      <FilterForm className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
        <label className="flex min-w-60 flex-1 items-center gap-2 rounded-xl border border-navy/15 px-3">
          <SearchIcon className="h-4 w-4 text-ink-muted" />
          <input name="q" defaultValue={f.q} placeholder="Name, e-mail or phone" aria-label="Search" className="min-h-10 w-full bg-transparent text-[0.9rem] outline-none" />
        </label>
        {f.status && <input type="hidden" name="status" value={f.status} />}
        <label className="flex items-center gap-2 text-[0.85rem] font-semibold">Year
          <select name="year" defaultValue={f.year ?? ""} className={select}>
            <option value="">All</option>
            {data.years.map((y) => <option key={y} value={y}>{y}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-[0.85rem] font-semibold">Canton
          <select name="canton" defaultValue={f.canton ?? ""} className={select}>
            <option value="">All</option>
            {data.cantons.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
        </label>
        {!viewer.ownOnly && (
          <label className="flex items-center gap-2 text-[0.85rem] font-semibold">Advisor
            <select name="advisor" defaultValue={f.advisor ?? ""} className={select}>
              <option value="">Everyone</option>
              <option value="none">Unassigned</option>
              {data.staff.map((s) => <option key={s.id} value={s.id}>{s.name ?? s.email}</option>)}
            </select>
          </label>
        )}
        <label className="flex items-center gap-2 text-[0.85rem] font-semibold">Client
          <select name="type" defaultValue={f.clientType ?? ""} className={select}>
            <option value="">New &amp; returning</option>
            <option value="new">New</option>
            <option value="returning">Returning</option>
          </select>
        </label>
        <button type="submit" className="sr-only">Filter</button>
      </FilterForm>

      <nav className="mt-4 flex flex-wrap gap-2">
        {[undefined, ...DOSSIER_STATUSES].map((s) => {
          const n = s ? (data.counts[s] ?? 0) : total;
          const active = f.status === s;
          return (
            <Link key={s ?? "all"} href={link({ status: s, page: undefined })} aria-current={active ? "page" : undefined} className={`rounded-full px-4 py-2 text-[0.9rem] font-semibold shadow-sm ${active ? "bg-navy text-white" : "bg-white hover:bg-sand"}`}>
              {s ? LABEL[s] : "All"} · {n}
            </Link>
          );
        })}
      </nav>

      <section className="mt-4 overflow-x-auto rounded-2xl bg-white p-2 shadow-sm">
        {data.rows.length === 0 ? (
          <div className="p-4"><Empty>No dossiers match these filters.</Empty></div>
        ) : (
          <table className="w-full min-w-[60rem] text-[0.9rem]">
            <thead>
              <tr className="border-b border-navy/10">
                {["Client", "Year", "Canton", "Type", "Status", "Checklist", "Advisor", "Price", "Updated"].map((h) => <th key={h} className={th}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.id} className="border-b border-navy/5 last:border-0 hover:bg-[#faf7f2]">
                  <td className={td}>
                    <Link href={`/dossiers/${r.id}`} className="font-semibold hover:underline">{r.clientName}</Link>
                    <p className="text-[0.75rem] text-ink-muted">{[r.clientPhone ?? r.clientEmail, r.clientLanguage.toUpperCase()].join(" · ")}</p>
                  </td>
                  <td className={td}>{r.taxYear}</td>
                  <td className={td}>{r.cantonCode}</td>
                  <td className={td}>{r.clientType === "new" ? "New" : "Returning"}</td>
                  <td className={td}><Pill status={r.status} /></td>
                  <td className={td}><Progress done={r.received} total={r.total} /></td>
                  <td className={td}>{r.advisorName ?? <span className="rounded-lg border border-dashed border-orange-deep px-2 py-0.5 text-[0.8rem] font-semibold text-orange-deep">Unassigned</span>}</td>
                  <td className={`${td} whitespace-nowrap`}>{r.agreedPriceChf ?? r.planPriceChf ? `${chf(r.agreedPriceChf ?? r.planPriceChf)}${r.paid ? " · paid" : ""}` : "—"}</td>
                  <td className={`${td} whitespace-nowrap`}>{ago(r.updatedAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <div className="mt-3 flex items-center justify-between text-[0.8rem] text-ink-muted">
        <p>One dossier per client and tax year. {viewer.ownOnly ? "You only see the dossiers assigned to you." : "Advisors only see the dossiers assigned to them."}</p>
        <p className="flex gap-4">
          {page > 1 && <Link href={link({ page: String(page - 1) })} className="font-semibold underline">← Previous</Link>}
          {data.hasMore && <Link href={link({ page: String(page + 1) })} className="font-semibold underline">Next →</Link>}
        </p>
      </div>
    </div>
  );
}
