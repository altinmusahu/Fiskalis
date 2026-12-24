import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ActionButton } from "@/components/admin/actions";
import { chf, date } from "@/components/admin/format";
import { NewPricePlanForm, PricePlanRow } from "@/components/admin/forms";
import { Empty, PageTitle, Pill, Tabs, td, th } from "@/components/admin/ui";
import { TARIFF } from "@/lib/pricing";
import { getAdminViewer } from "@/server/auth/current-staff";
import { adminService } from "@/server/modules/admin";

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
  const tab = (await searchParams).tab === "payments" ? "payments" : "plans";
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
        <section className="overflow-x-auto rounded-2xl bg-white p-2 shadow-sm">
          {data.payments.length === 0 ? (
            <div className="p-4"><Empty>No payments yet.</Empty></div>
          ) : (
            <table className="w-full min-w-[52rem] text-[0.9rem]">
              <thead>
                <tr className="border-b border-navy/10">
                  {["Date", "Client", "Amount", "Method", "Status", "Reference", ""].map((h) => <th key={h} className={th}>{h}</th>)}
                </tr>
              </thead>
              <tbody>
                {data.payments.map(({ payment: p, dossierId, taxYear, clientName }) => (
                  <tr key={p.id} className="border-b border-navy/5 last:border-0">
                    <td className={td}>{date(p.paidAt ?? p.createdAt)}</td>
                    <td className={td}><Link href={`/dossiers/${dossierId}?tab=payments`} className="font-semibold hover:underline">{clientName} {taxYear}</Link></td>
                    <td className={`${td} font-semibold`}>{chf(p.amountChf)}</td>
                    <td className={td}>{p.method?.toUpperCase() ?? "—"}</td>
                    <td className={td}><Pill status={p.status} /></td>
                    <td className={td}>{p.providerReference ?? "—"}</td>
                    <td className={td}>
                      {p.status === "pending" && <ActionButton path={`/api/admin/payments/${p.id}/cancel`} label="Cancel this payment" variant="danger" confirm="Close this open payment? The client can no longer use its link. The dossier isn't cancelled." />}
                      {p.status === "paid" && p.provider !== "payrexx" && (
                        <ActionButton path={`/api/admin/payments/${p.id}/refund`} label="Mark refunded" variant="danger" confirm={`Mark ${chf(p.amountChf)} as refunded? Do the actual refund with the payment provider.`} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      )}
    </div>
  );
}
