import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionButton } from "@/components/admin/actions";
import { date, lastSeen, STATUS_LABEL } from "@/components/admin/format";
import { AddStaffForm, RoleSelect } from "@/components/admin/forms";
import { SearchIcon } from "@/components/admin/icons";
import { Empty, Initials, LinkButton, PageTitle, Tabs, td, th, toneFor } from "@/components/admin/ui";
import { getAdminViewer } from "@/server/auth/current-staff";
import { adminService } from "@/server/modules/admin";

export const metadata: Metadata = { title: "Clients & staff" };

type Search = Record<string, string | string[] | undefined>;
const ROLES = ["client", "advisor", "admin"] as const;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

export default function ClientsPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-navy/[0.04]" />}>
      <People searchParams={searchParams} />
    </Suspense>
  );
}

async function People({ searchParams }: { searchParams: Promise<Search> }) {
  const viewer = await getAdminViewer();
  const sp = await searchParams;
  const role = ROLES.find((r) => r === one(sp.tab)) ?? "client";
  const q = one(sp.q)?.slice(0, 100);
  const id = one(sp.id);
  const data = await adminService().people(viewer, role, q, id && /^[0-9a-f-]{36}$/i.test(id) ? id : undefined);
  const href = (patch: Record<string, string | undefined>) => {
    const p = new URLSearchParams();
    for (const [k, v] of Object.entries({ tab: role, q, ...patch })) if (v) p.set(k, v);
    return `/clients?${p}`;
  };
  const label = { client: "Clients", advisor: "Advisors", admin: "Admins" };

  return (
    <div className="mx-auto max-w-7xl">
      <PageTitle actions={<AddStaffForm />}>Clients &amp; staff</PageTitle>
      <div className="flex flex-wrap items-center gap-3">
        <Tabs active={role} items={ROLES.map((r) => ({ key: r, label: `${label[r]} · ${data.counts[r] ?? 0}`, href: `/clients?tab=${r}` }))} />
        <form className="flex min-w-64 flex-1 items-center gap-2 rounded-2xl bg-white px-4 shadow-sm">
          <input type="hidden" name="tab" value={role} />
          <SearchIcon className="h-4 w-4 text-ink-muted" />
          <input name="q" defaultValue={q} placeholder="Name, phone or e-mail" aria-label="Search people" className="min-h-12 w-full bg-transparent text-[0.9rem] outline-none" />
        </form>
      </div>

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1fr)_25rem]">
        <section className="overflow-x-auto rounded-2xl bg-white p-2 shadow-sm">
          {data.rows.length === 0 ? <div className="p-4"><Empty>Nobody found.</Empty></div> : (
            <table className="w-full min-w-[44rem] text-[0.9rem]">
              <thead>
                <tr className="border-b border-navy/10">
                  <th className={th}>Name</th><th className={th}>Phone</th><th className={th}>Language</th>
                  <th className={th}>{role === "client" ? "Dossier" : "Two-step sign-in"}</th><th className={th}>Last sign-in</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((u) => {
                  const name = u.name ?? u.email ?? "—";
                  return (
                    <tr key={u.id} className={`border-b border-navy/5 last:border-0 ${data.selected?.user.id === u.id ? "bg-[#f7f3ec]" : "hover:bg-[#faf7f2]"}`}>
                      <td className={td}>
                        <Link href={href({ id: u.id })} scroll={false} className="flex items-center gap-3">
                          <Initials name={name} tone={toneFor(name)} size={34} />
                          <span>
                            <span className="block font-semibold">{u.name ?? "—"}</span>
                            <span className="block text-[0.75rem] text-ink-muted">{u.email ?? "no e-mail"}</span>
                          </span>
                        </Link>
                      </td>
                      <td className={td}>{u.phone ?? "—"}</td>
                      <td className={td}>{u.language.toUpperCase()}</td>
                      <td className={td}>
                        {role === "client"
                          ? (u.latestYear ? `${u.latestYear} · ${STATUS_LABEL[u.latestStatus ?? ""] ?? u.latestStatus}` : "—")
                          : (u.totpEnabledAt ? <span className="font-semibold text-green">On</span> : <span className="font-semibold text-orange-deep">Not set up</span>)}
                      </td>
                      <td className={`${td} whitespace-nowrap`}>{lastSeen(u.lastLoginAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </section>

        {data.selected ? <PersonPanel p={data.selected} self={viewer.id === data.selected.user.id} /> : (
          <section className="rounded-2xl bg-white p-5 shadow-sm"><Empty>Select a person to see their details.</Empty></section>
        )}
      </div>
    </div>
  );
}

type Person = NonNullable<Awaited<ReturnType<ReturnType<typeof adminService>["people"]>>["selected"]>;

function PersonPanel({ p, self }: { p: Person; self: boolean }) {
  const u = p.user;
  const name = u.name ?? u.email ?? "—";
  const isStaff = u.role !== "client";
  const consent = (label: string, c: Person["consents"]["terms"]) => (
    <li className="flex justify-between gap-3 text-[0.88rem]">
      <span>{label}{c ? ` v${c.policyVersion}` : ""}</span>
      {!c ? <span className="text-ink-muted">—</span> : c.withdrawnAt ? <span className="font-semibold text-orange-deep">withdrawn {date(c.withdrawnAt)}</span> : <span className="font-semibold text-green">{date(c.grantedAt)}</span>}
    </li>
  );
  const latest = p.dossiers[0];
  const h = "mb-2 mt-5 text-[0.72rem] font-bold uppercase tracking-wider text-ink-muted";

  return (
    <section className="h-fit rounded-2xl bg-white p-5 shadow-sm">
      <div className="flex items-center gap-3">
        <Initials name={name} tone={toneFor(name)} size={48} />
        <div className="min-w-0">
          <p className="truncate text-lg font-bold">{name}</p>
          <p className="truncate text-[0.82rem] text-ink-muted">{[u.email, u.emailVerifiedAt ? "verified" : "not verified", u.phone].filter(Boolean).join(" · ")}</p>
        </div>
      </div>

      <p className={h}>Role</p>
      <RoleSelect userId={u.id} role={u.role} disabled={self} />

      {isStaff && (
        <>
          <p className={h}>Two-step sign-in</p>
          <div className="flex items-center justify-between gap-3 text-[0.88rem]">
            <span>{u.totpEnabledAt ? `Authenticator app since ${date(u.totpEnabledAt)}` : "Not set up yet (asked on next sign-in)"}</span>
            {u.totpEnabledAt && !self && (
              <ActionButton path={`/api/admin/users/${u.id}/reset-2fa`} label="Reset" variant="danger" confirm={`Reset two-step sign-in for ${name}? Use this when they lost their phone. They will be signed out and set it up again on next sign-in.`} />
            )}
          </div>
        </>
      )}

      {!isStaff && (
        <>
          <p className={h}>Consents</p>
          <ul className="flex flex-col gap-1.5">
            {consent("Terms of service", p.consents.terms)}
            {consent("Privacy policy", p.consents.privacy)}
            {consent("SMS tips", p.consents.sms)}
          </ul>
        </>
      )}

      <p className={h}>Active sessions</p>
      {p.sessions.length === 0 ? <p className="text-[0.88rem] text-ink-muted">None.</p> : (
        <ul className="flex flex-col gap-1.5">
          {p.sessions.map((s, i) => (
            <li key={s.id} className="flex items-center justify-between gap-3 text-[0.88rem]">
              <span>{s.deviceLabel ?? `Session ${i + 1}`}{s.scope === "staff" && " · admin panel"} · expires {date(s.expiresAt)}</span>
              <ActionButton path={`/api/admin/users/${u.id}/sessions/${s.id}`} method="DELETE" label="Revoke" variant="danger" confirm="Sign this device out?" />
            </li>
          ))}
        </ul>
      )}

      <div className="mt-6 flex flex-col gap-2">
        {latest && <Link href={`/dossiers/${latest.id}`} className="flex min-h-11 items-center justify-center rounded-xl bg-[#f1ebe2] font-semibold hover:brightness-95">Open {latest.taxYear} dossier</Link>}
        <div className="grid grid-cols-2 gap-2">
          <LinkButton href={`/api/admin/users/${u.id}/export`} variant="secondary" download>Export data</LinkButton>
          {!self && (
            <ActionButton
              path={`/api/admin/users/${u.id}`}
              method="DELETE"
              label="Delete account"
              variant="redSoft"
              className="w-full"
              confirm={`Delete ${name}'s account, dossiers and all uploaded files? This can't be undone.`}
              typeToConfirm="DELETE"
              redirectTo="/clients"
            />
          )}
        </div>
      </div>
    </section>
  );
}
