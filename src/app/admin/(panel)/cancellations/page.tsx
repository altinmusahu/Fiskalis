import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { date } from "@/components/admin/format";
import { Empty, PageTitle, Pill, td, th } from "@/components/admin/ui";
import { getViewer } from "@/server/auth/current-staff";
import { adminService } from "@/server/modules/admin";

export const metadata: Metadata = { title: "Cancellations" };

export default function CancellationsPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-navy/[0.04]" />}>
      <Cancellations />
    </Suspense>
  );
}

async function Cancellations() {
  const viewer = await getViewer(); // first: nothing below may run while prerendering
  const rows = await adminService().cancellations(viewer);
  return (
    <div className="mx-auto max-w-7xl">
      <PageTitle sub="Requests from clients, oldest open request first. Decide in the dossier's Payments tab.">Cancellations</PageTitle>
      <section className="overflow-x-auto rounded-2xl bg-white p-2 shadow-sm">
        {rows.length === 0 ? <div className="p-4"><Empty>No cancellation requests.</Empty></div> : (
          <table className="w-full min-w-[52rem] text-[0.9rem]">
            <thead><tr className="border-b border-navy/10">{["Date", "Client", "Dossier", "Advisor", "Reason", "Request", ""].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
            <tbody>
              {rows.map(({ request: r, ...d }) => (
                <tr key={r.id} className="border-b border-navy/5 last:border-0">
                  <td className={td}>{date(r.createdAt)}</td>
                  <td className={`${td} font-semibold`}>{d.clientName} {d.taxYear}</td>
                  <td className={td}><Pill status={d.dossierStatus} /></td>
                  <td className={td}>{d.advisorName ?? "Unassigned"}</td>
                  <td className={`${td} max-w-80`}>{r.reason ?? "—"}</td>
                  <td className={td}><Pill status={r.status} /></td>
                  <td className={td}><Link href={`/dossiers/${d.dossierId}?tab=payments`} className="font-semibold underline underline-offset-4">{r.status === "requested" ? "Decide" : "Open"}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}
