import Link from "next/link";
import { Suspense } from "react";
import { AssignButton } from "@/components/admin/actions";
import { ago, greeting, longToday, time } from "@/components/admin/format";
import { SearchIcon } from "@/components/admin/icons";
import { Empty, Initials, Panel, Pill, ScanPill, td, th, toneFor } from "@/components/admin/ui";
import { getViewer, requireStaff } from "@/server/auth/current-staff";
import { adminService, DOSSIER_STATUSES } from "@/server/modules/admin";

const STATUS_COLORS: Record<string, string> = {
  draft: "border-t-yellow",
  submitted: "border-t-orange",
  in_progress: "border-t-navy",
  completed: "border-t-green",
  cancelled: "border-t-[#a8a29a]",
};
const LABEL: Record<string, string> = { draft: "Draft", submitted: "Submitted", in_progress: "In progress", completed: "Completed", cancelled: "Cancelled" };
const PURPOSE: Record<string, string> = { tax_return: "tax return", mandate: "mandate", other: "document" };

export default function DashboardPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-navy/[0.04]" />}>
      <Dashboard />
    </Suspense>
  );
}

async function Dashboard() {
  const staff = await requireStaff();
  const viewer = await getViewer();
  const d = await adminService().dashboard(viewer);
  const now = new Date();
  const firstName = (staff.name ?? "").split(" ")[0];

  return (
    <div className="mx-auto max-w-7xl">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="font-serif text-lg italic">{longToday(now)}</p>
          <h1 className="text-[2.2rem] font-bold leading-tight tracking-tight">
            {greeting(now)}
            {firstName && `, ${firstName}`}
          </h1>
        </div>
        <form action="/dossiers" className="flex w-full max-w-sm items-center gap-2 rounded-xl bg-white px-4 shadow-sm sm:w-auto">
          <SearchIcon className="h-4 w-4 text-ink-muted" />
          <input name="q" placeholder="Search a client, e-mail or phone…" aria-label="Search dossiers" className="min-h-11 w-full bg-transparent text-[0.9rem] outline-none sm:w-72" />
        </form>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {DOSSIER_STATUSES.map((s) => (
          <Link key={s} href={`/dossiers?status=${s}`} className={`rounded-2xl border-t-4 bg-white p-4 shadow-sm hover:shadow-md ${STATUS_COLORS[s]}`}>
            <p className="text-3xl font-bold tabular-nums">{d.counts[s] ?? 0}</p>
            <p className="mt-1 text-[0.85rem] text-ink-muted">{LABEL[s]}</p>
          </Link>
        ))}
      </div>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[minmax(0,1fr)_22rem]">
        <Panel title="Documents to review" aside="checklist items marked “sent”">
          {d.review.length === 0 ? (
            <Empty>Nothing waiting for review.</Empty>
          ) : (
            <div className="-mx-2 overflow-x-auto">
              <table className="w-full min-w-[36rem] text-[0.9rem]">
                <thead>
                  <tr className="border-b border-navy/10">
                    <th className={th}>Client</th>
                    <th className={th}>Document</th>
                    <th className={th}>Virus scan</th>
                    <th className={th}>Sent</th>
                    <th className={th}><span className="sr-only">Open</span></th>
                  </tr>
                </thead>
                <tbody>
                  {d.review.map((r) => (
                    <tr key={r.itemId} className="border-b border-navy/5 last:border-0">
                      <td className={td}>
                        <p className="font-semibold">{r.clientName}</p>
                        <p className="text-[0.75rem] text-ink-muted">{[r.cantonCode, r.taxYear, r.advisorName ?? "Unassigned"].join(" · ")}</p>
                      </td>
                      <td className={td}>{r.label}</td>
                      <td className={td}><ScanPill status={r.scanStatus} /></td>
                      <td className={`${td} whitespace-nowrap`}>{ago(r.sentAt, now)}</td>
                      <td className={`${td} text-right`}>
                        <Link href={`/dossiers/${r.dossierId}?item=${r.itemId}`} className="font-semibold underline underline-offset-4">Review</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <div className="flex flex-col gap-5">
          <Panel title="Unread messages">
            {d.unread.length === 0 ? (
              <Empty>No unread messages.</Empty>
            ) : (
              <ul className="flex flex-col divide-y divide-navy/5">
                {d.unread.map((m) => (
                  <li key={m.id}>
                    <Link href={`/dossiers/${m.dossierId}?tab=messages`} className="flex gap-3 py-2.5 hover:opacity-80">
                      <Initials name={m.clientName} tone={toneFor(m.clientName)} size={34} />
                      <span className="min-w-0">
                        <span className="block text-[0.85rem]">
                          <span className="font-semibold">{m.clientName}</span>
                          <span className="text-ink-muted"> · {time(m.createdAt)} · {m.language.toUpperCase()}</span>
                        </span>
                        <span className="line-clamp-2 text-[0.85rem]">{m.body}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          <Panel title="Waiting for a signature">
            {d.signatures.length === 0 ? (
              <Empty>No signatures pending.</Empty>
            ) : (
              <ul className="flex flex-col gap-2">
                {d.signatures.map((s) => (
                  <li key={s.id}>
                    <Link href={`/dossiers/${s.dossierId}?tab=signatures`} className="flex items-center justify-between gap-3 text-[0.9rem] hover:underline">
                      <span>{s.firstName} {s.lastName} · {PURPOSE[s.purpose]}</span>
                      <Pill status={s.status}>{s.status === "sent" ? "Sent" : "Expired"}</Pill>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Panel>

          {d.workload && (
            <Panel title="Advisor workload" aside="open dossiers">
              <Workload staff={d.workload.staff} unassigned={d.workload.unassigned} />
            </Panel>
          )}
        </div>
      </div>
    </div>
  );
}

function Workload({ staff, unassigned }: { staff: { id: string; name: string | null; email: string | null; open: number }[]; unassigned: number }) {
  const max = Math.max(1, unassigned, ...staff.map((s) => s.open));
  const bar = (n: number, cls: string) => (
    <span className="mt-1 block h-2 overflow-hidden rounded-full bg-[#ece7df]">
      <span className={`block h-full rounded-full ${cls}`} style={{ width: `${(n / max) * 100}%` }} />
    </span>
  );
  return (
    <div className="flex flex-col gap-3">
      {staff.length === 0 && <Empty>No advisors yet. Add one under Clients &amp; staff.</Empty>}
      {staff.map((s) => (
        <Link key={s.id} href={`/dossiers?advisor=${s.id}`} className="block text-[0.9rem] hover:opacity-80">
          <span className="flex justify-between font-semibold"><span>{s.name ?? s.email}</span><span className="tabular-nums">{s.open}</span></span>
          {bar(s.open, "bg-navy")}
        </Link>
      ))}
      <Link href="/dossiers?advisor=none" className="block text-[0.9rem] hover:opacity-80">
        <span className="flex justify-between font-semibold"><span>Unassigned</span><span className="tabular-nums">{unassigned}</span></span>
        {bar(unassigned, "bg-orange")}
      </Link>
      {unassigned > 0 && <AssignButton count={unassigned} />}
    </div>
  );
}
