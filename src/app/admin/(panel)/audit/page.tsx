import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionButton, FilterForm } from "@/components/admin/actions";
import { date, lastSeen, when } from "@/components/admin/format";
import { Empty, LinkButton, PageTitle, Panel, Tabs, td, th } from "@/components/admin/ui";
import type { Viewer } from "@/server/modules/admin";
import { getAdminViewer } from "@/server/auth/current-staff";
import { STAFF_IDLE_MINUTES, STAFF_SESSION_HOURS } from "@/server/auth/session";
import { adminService, auditQuerySchema } from "@/server/modules/admin";

export const metadata: Metadata = { title: "Audit & security" };

type Search = Record<string, string | string[] | undefined>;

const TONE: [RegExp, string][] = [
  [/(blocked|refunded|role_changed|deleted|failed|2fa_reset|revoked)/, "bg-[#fde0d8] text-orange-deep"],
  [/(redo|signature|advisor_changed|exported|price)/, "bg-[#fff1cf] text-[#7a5a00]"],
  [/(upload|paid|validated|sign_in$|2fa_enabled|created)/, "bg-green-soft text-green"],
];
const tone = (a: string) => TONE.find(([re]) => re.test(a))?.[1] ?? "bg-[#e3e8f3] text-navy";

export default function AuditPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-navy/[0.04]" />}>
      <Audit searchParams={searchParams} />
    </Suspense>
  );
}

async function Audit({ searchParams }: { searchParams: Promise<Search> }) {
  const viewer = await getAdminViewer();
  const sp = await searchParams;
  const tab = sp.tab === "security" ? "security" : "log";
  const tabs = <Tabs active={tab} items={[{ key: "log", label: "Access log", href: "/audit" }, { key: "security", label: "Sign-in security", href: "/audit?tab=security" }]} />;
  return (
    <div className="mx-auto max-w-7xl">
      <PageTitle actions={tabs}>Audit &amp; security</PageTitle>
      {tab === "log" ? <AccessLog viewer={viewer} sp={sp} /> : <Security viewer={viewer} />}
    </div>
  );
}

async function AccessLog({ viewer, sp }: { viewer: Viewer; sp: Search }) {
  const f = auditQuerySchema.parse({ who: sp.who, action: sp.action, from: sp.from });
  const data = await adminService().auditLog(viewer, f);
  const q = new URLSearchParams(Object.entries(f).filter((e): e is [string, string] => Boolean(e[1])));
  const sel = "min-h-10 rounded-xl border border-navy/15 bg-white px-3 text-[0.9rem]";
  return (
    <>
      <FilterForm className="flex flex-wrap items-center gap-3 rounded-2xl bg-white p-3 shadow-sm">
        <label className="flex items-center gap-2 text-[0.85rem] font-semibold">
          Who
          <select name="who" defaultValue={f.who ?? ""} className={sel}>
            <option value="">Everyone</option>
            {data.actors.map((a) => <option key={a.id} value={a.id}>{a.name ?? a.email} ({a.role})</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-[0.85rem] font-semibold">
          Action
          <select name="action" defaultValue={f.action ?? ""} className={sel}>
            <option value="">All</option>
            {data.actions.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        </label>
        <label className="flex items-center gap-2 text-[0.85rem] font-semibold">
          From
          <input type="date" name="from" defaultValue={f.from} className={sel} />
        </label>
        <button type="submit" className="min-h-10 rounded-xl px-3 text-[0.85rem] font-semibold underline">Apply</button>
        <span className="ml-auto">
          <LinkButton href={`/api/admin/audit/export${q.size ? `?${q}` : ""}`} variant="secondary" download>Export</LinkButton>
        </span>
      </FilterForm>

      <section className="mt-4 overflow-x-auto rounded-2xl bg-white p-2 shadow-sm">
        {data.rows.length === 0 ? (
          <div className="p-4"><Empty>Nothing recorded for these filters.</Empty></div>
        ) : (
          <table className="w-full min-w-[56rem] text-[0.9rem]">
            <thead>
              <tr className="border-b border-navy/10"><th className={th}>When</th><th className={th}>Who</th><th className={th}>Action</th><th className={th}>Dossier</th><th className={th}>IP</th></tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.id} className="border-b border-navy/5 last:border-0">
                  <td className={`${td} whitespace-nowrap`}>{when(r.createdAt)}</td>
                  <td className={td}>
                    <p className="font-semibold">{r.actorName ?? "System"}</p>
                    <p className="text-[0.75rem] capitalize text-ink-muted">{r.actorRole ?? "—"}</p>
                  </td>
                  <td className={td}><code className={`rounded px-1.5 py-0.5 text-[0.78rem] font-semibold ${tone(r.action)}`}>{r.action}</code> {r.detail}</td>
                  <td className={td}>{r.dossierId ? <Link href={`/dossiers/${r.dossierId}`} className="font-semibold underline underline-offset-4">{r.dossierClient} {r.dossierYear}</Link> : "—"}</td>
                  <td className={`${td} font-mono text-[0.75rem] text-ink-muted`}>{r.ip ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <p className="mt-3 text-[0.8rem] text-ink-muted">
        The log can&apos;t be edited or deleted (enforced by the database). Every view, download and change of a client&apos;s file is recorded. Showing the latest 200 entries; Export gives everything that matches.
      </p>
    </>
  );
}

async function Security({ viewer }: { viewer: Viewer }) {
  const data = await adminService().security(viewer);
  const rules = [
    "The admin panel only answers on its own address (ADMIN_HOST). Everywhere else /admin is a 404.",
    "Sign-in needs a one-time code by e-mail and a code from an authenticator app, for every advisor and admin.",
    `Sessions end after ${STAFF_IDLE_MINUTES} minutes without activity and after ${STAFF_SESSION_HOURS} hours at most.`,
    "Staff cookies are httpOnly, Secure and SameSite=Strict, and changes must come from the admin panel itself (CSRF check).",
    "Advisors only reach the dossiers assigned to them. This is enforced in every database query, not just hidden in the menu.",
    "Client files are never public: each view or download uses a 60-second link and is logged. Files that fail the virus scan are refused.",
  ];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1fr)_24rem]">
      <div className="flex flex-col gap-5">
        <Panel title="Staff accounts">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] text-[0.9rem]">
              <thead>
                <tr className="border-b border-navy/10"><th className={th}>Name</th><th className={th}>Role</th><th className={th}>Two-step sign-in</th><th className={th}>Last sign-in</th><th className={th}>Sessions</th><th className={th} /></tr>
              </thead>
              <tbody>
                {data.staff.map((s) => (
                  <tr key={s.id} className="border-b border-navy/5 last:border-0">
                    <td className={td}><Link href={`/clients?tab=${s.role}&id=${s.id}`} className="font-semibold hover:underline">{s.name ?? s.email}</Link></td>
                    <td className={`${td} capitalize`}>{s.role}</td>
                    <td className={td}>
                      {s.totpEnabledAt ? <span className="font-semibold text-green">On since {date(s.totpEnabledAt)}</span> : <span className="font-semibold text-orange-deep">Not set up</span>}
                    </td>
                    <td className={td}>{lastSeen(s.lastLoginAt)}</td>
                    <td className={td}>{s.activeSessions}</td>
                    <td className={td}>
                      {s.totpEnabledAt && s.id !== viewer.id && (
                        <ActionButton path={`/api/admin/users/${s.id}/reset-2fa`} label="Reset 2FA" variant="danger" confirm={`Reset two-step sign-in for ${s.name ?? s.email}? They will be signed out.`} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
        <Panel title="Recent sign-in events">
          {data.events.length === 0 ? (
            <Empty>No events yet.</Empty>
          ) : (
            <ul className="flex flex-col divide-y divide-navy/5 text-[0.9rem]">
              {data.events.map((e) => (
                <li key={e.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                  <span className="w-32 shrink-0 text-ink-muted">{when(e.createdAt)}</span>
                  <span className="font-semibold">{e.actorName ?? "—"}</span>
                  <code className={`rounded px-1.5 py-0.5 text-[0.78rem] font-semibold ${tone(e.action)}`}>{e.action}</code>
                  <span className="text-ink-muted">{e.detail}</span>
                  <span className="ml-auto font-mono text-[0.75rem] text-ink-muted">{e.ip}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      <Panel title="How the admin panel is protected">
        <ul className="flex flex-col gap-3 text-[0.88rem]">
          {rules.map((r) => (
            <li key={r} className="flex gap-2"><span className="mt-0.5 text-green">✓</span><span>{r}</span></li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}
