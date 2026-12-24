import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { chf } from "@/components/admin/format";
import { NewPricePlanForm, PricePlanRow } from "@/components/admin/forms";
import { PaymentTable } from "@/components/admin/payment-table";
import { Empty, PageTitle, Pill, Tabs, td, th } from "@/components/admin/ui";
import { TARIFF } from "@/lib/pricing";
import { getAdminViewer } from "@/server/auth/current-staff";
import { adminService, type Viewer } from "@/server/modules/admin";
import { PAYMENT_RULES } from "@/server/modules/payments/payments.config";

export const metadata: Metadata = { title: "Pricing & payments" };

type Search = Record<string, string | string[] | undefined>;

export default function PricingPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-navy/[0.04]" />}>
      <Pricing searchParams={searchParams} />
    </Suspense>
  );
}

async function Pricing({ searchParams }: { searchParams: Promise<Search> }) {
  const viewer = await getAdminViewer();
  const sp = await searchParams;
  const tab = sp.tab === "payments" ? "payments" : "plans";
  const data = await adminService().pricing(viewer);

  return (
    <div className="mx-auto max-w-7xl">
      <PageTitle actions={<Tabs active={tab} items={[{ key: "plans", label: "Price plans", href: "/pricing" }, { key: "payments", label: "Payments", href: "/pricing?tab=payments" }]} />}>
        Pricing &amp; payments
      </PageTitle>

      {tab === "plans" ? (
        <>
          <section className="mb-5 rounded-2xl bg-white p-5 text-[0.9rem] shadow-sm">
            <h2 className="font-bold">Published tariff (incl. VAT)</h2>
            <p className="mt-1 text-ink-muted">
              Single person {chf(String(TARIFF.base.single))} · Family {chf(String(TARIFF.base.family))} · + {chf(String(TARIFF.perProperty))} per property · − {chf(String(TARIFF.avsAiDiscount))} for AHV / IV
            </p>
            <p className="mt-2 text-ink-muted">
              Every dossier gets an automatic quote from this tariff (defined in <code>src/lib/pricing.ts</code>). Securities / crypto, foreign income,
              self-employed and family AHV / IV discounts are flagged for manual review. The client pays the price saved in the dossier&apos;s price editor.
            </p>
          </section>
          <section className="overflow-x-auto rounded-2xl bg-white p-2 shadow-sm">
            {data.plans.length === 0 ? (
              <div className="p-4"><Empty>No price plans. Dossiers use the published tariff above; add a plan for a fixed price, an add-on or a discount you use often.</Empty></div>
            ) : (
              <table className="w-full min-w-[76rem] text-[0.9rem]">
                <thead>
                  <tr className="border-b border-navy/10">
                    {["Code", "Name · French", "Name · English", "Name · German", "Name · Italian", "Type", "Price (CHF)", "Dossiers", "Active", ""].map((h) => <th key={h} className={th}>{h}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {data.plans.map((p) => <PricePlanRow key={p.plan.id} plan={p.plan} dossiers={p.dossiers} />)}
                </tbody>
              </table>
            )}
          </section>
          <div className="mt-4 flex flex-wrap items-center gap-4">
            <NewPricePlanForm />
            <p className="text-[0.85rem] text-ink-muted">A plan&apos;s price is a default: each dossier keeps its own price lines. Inactive plans stay on existing dossiers.</p>
          </div>
        </>
      ) : (
        <Payments viewer={viewer} filter={FILTERS.find((f) => f.key === sp.filter)?.key ?? "all"} />
      )}
    </div>
  );
}

const FILTERS = [
  { key: "all", label: "All" },
  { key: "unpaid", label: "Unpaid" },
  { key: "paid", label: "Paid" },
  { key: "failed", label: "Failed" },
  { key: "refunded", label: "Refunded" },
  { key: "attention", label: "Needs attention" },
] as const;

async function Payments({ viewer, filter }: { viewer: Viewer; filter: (typeof FILTERS)[number]["key"] }) {
  const tabs = <Tabs active={filter} items={FILTERS.map((f) => ({ ...f, href: `/pricing?tab=payments${f.key === "all" ? "" : `&filter=${f.key}`}` }))} />;
  if (filter === "unpaid") {
    const dossiers = await adminService().unpaidDossiers(viewer);
    return (
      <div className="flex flex-col items-start gap-4">
        {tabs}
        <section className="w-full overflow-x-auto rounded-2xl bg-white p-2 shadow-sm">
          {dossiers.length === 0 ? <div className="p-4"><Empty>Every dossier with an agreed price is paid.</Empty></div> : (
            <table className="w-full min-w-[44rem] text-[0.9rem]">
              <thead><tr className="border-b border-navy/10">{["Client", "Agreed price", "Dossier", "Advisor", "Payment"].map((h) => <th key={h} className={th}>{h}</th>)}</tr></thead>
              <tbody>
                {dossiers.map((d) => (
                  <tr key={d.dossierId} className="border-b border-navy/5 last:border-0">
                    <td className={td}><Link href={`/dossiers/${d.dossierId}?tab=payments`} className="font-semibold hover:underline">{d.clientName} {d.taxYear}</Link></td>
                    <td className={`${td} font-semibold`}>{chf(d.agreedPriceChf)}</td>
                    <td className={td}><Pill status={d.status} /></td>
                    <td className={td}>{d.advisorName ?? "Unassigned"}</td>
                    <td className={td}>{d.paymentOpen ? "Payment page open" : "Not started"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </div>
    );
  }
  const { rows, refunds } = await adminService().paymentList(viewer, filter === "all" ? undefined : filter);
  return (
    <div className="flex flex-col items-start gap-4">
      {tabs}
      <section className="w-full overflow-x-auto rounded-2xl bg-white p-2 shadow-sm">
        {rows.length === 0 ? <div className="p-4"><Empty>{filter === "attention" ? "Nothing needs attention." : "No payments here."}</Empty></div> : (
          <PaymentTable
            rows={rows.map((r) => ({ payment: r.payment, clientName: r.clientName, reasons: r.reasons, label: <Link href={`/dossiers/${r.dossierId}?tab=payments`} className="font-semibold hover:underline">{r.clientName} {r.taxYear}</Link> }))}
            refunds={refunds}
            canRefund={PAYMENT_RULES.refundRoles.includes(viewer.role)}
            canHandle
          />
        )}
      </section>
    </div>
  );
}
