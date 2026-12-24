import type { ReactNode } from "react";
import { fromCents, toCents } from "@/lib/money";
import type { Payment, Refund } from "@/server/db/schema";
import { ActionButton } from "./actions";
import { chf, date } from "./format";
import { RefundDialog } from "./refund-dialog";
import { refundFailure } from "./refund-text";
import { Pill, td, th } from "./ui";

/** What can still be refunded. Pending refunds count; a dispute blocks refunds. */
export function remainingCents(payment: Payment, refunds: Refund[]): number {
  if (payment.status !== "paid" && payment.status !== "partially_refunded") return 0;
  return toCents(payment.amountChf) - refunds.filter((r) => r.paymentId === payment.id && r.status !== "failed").reduce((sum, r) => sum + toCents(r.amountChf), 0);
}

type Row = { payment: Payment; clientName: string; /** Link to the dossier, in lists across dossiers. */ label: ReactNode; reasons: string[] };

export function PaymentTable({ rows, refunds, canRefund, canHandle = false }: { rows: Row[]; refunds: Refund[]; canRefund: boolean; canHandle?: boolean }) {
  const withClient = rows.some((r) => r.label);
  return (
    <table className="w-full min-w-[46rem] text-[0.9rem]">
      <thead>
        <tr className="border-b border-navy/10">
          {["Date", ...(withClient ? ["Client"] : []), "Amount", "Method", "Status", "Reference", "Actions"].map((h) => <th key={h} className={th}>{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map(({ payment: p, clientName, label, reasons }) => {
          const own = refunds.filter((r) => r.paymentId === p.id);
          const pending = own.some((r) => r.status === "pending");
          const remaining = remainingCents(p, refunds);
          return (
            <tr key={p.id} className="border-b border-navy/5 align-top last:border-0">
              <td className={td}>{date(p.paidAt ?? p.createdAt)}</td>
              {withClient && <td className={td}>{label}</td>}
              <td className={`${td} font-semibold`}>{chf(p.amountChf)}</td>
              <td className={td}>{p.method?.toUpperCase() ?? "—"}</td>
              <td className={td}>
                <span className="flex flex-col items-start gap-1.5">
                  <Pill status={p.status} />
                  {reasons.map((r) => <span key={r} className="text-[0.8rem] font-semibold text-orange-deep">{r}</span>)}
                  {own.map((r) => (
                    <span key={r.id} className="max-w-72 text-[0.8rem] text-ink-muted" title={r.reason}>
                      {r.status === "succeeded" ? "Refunded" : r.status === "pending" ? "Refund in progress" : "Refund failed"}: {chf(r.amountChf)} · {date(r.completedAt ?? r.createdAt)}
                      {r.status === "failed" && <span className="block text-orange-deep">{refundFailure(r.failureCode)}</span>}
                    </span>
                  ))}
                </span>
              </td>
              <td className={`${td} max-w-44 break-all text-[0.8rem]`}>{p.providerReference ?? "—"}</td>
              <td className={td}>
                <span className="flex flex-col items-start gap-1.5">
                  {p.status === "pending" && <ActionButton path={`/api/admin/payments/${p.id}/cancel`} label="Cancel this payment" variant="danger" confirm="Close this open payment? The client can no longer use its link. The dossier isn't cancelled." />}
                  {canRefund && remaining > 0 && !pending && <RefundDialog paymentId={p.id} clientName={clientName} paid={p.amountChf} remaining={fromCents(remaining)} online={p.provider === "payrexx"} />}
                  {canRefund && p.provider === "payrexx" && p.providerReference && <ActionButton path={`/api/admin/payments/${p.id}/check`} label="Check with Payrexx" busyLabel="Checking…" variant="link" />}
                  {canHandle && reasons.some((r) => r !== "Refund not confirmed") && (
                    <ActionButton path={`/api/admin/payments/${p.id}/handled`} label="Mark as handled" variant="link" confirm="Take this off the list? It comes back if something changes." />
                  )}
                </span>
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
