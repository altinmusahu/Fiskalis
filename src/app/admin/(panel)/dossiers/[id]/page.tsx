import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ago, chf, date, RELATION, shortDate, when } from "@/components/admin/format";
import { DossierControls, PaymentForm, ReplyForm, RequestDocument, ReviewActions, SignatureUpload } from "@/components/admin/forms";
import { CancellationForm } from "@/components/admin/cancellation-form";
import { PaymentTable, remainingCents } from "@/components/admin/payment-table";
import { fromCents } from "@/lib/money";
import { PriceEditor } from "@/components/admin/price-editor";
import { ArrowLeftIcon } from "@/components/admin/icons";
import { Empty, Initials, LineTabs, Panel, Pill, ScanPill, td, th, toneFor } from "@/components/admin/ui";
import { getAppDictionary } from "@/i18n/app";
import { isPaidStatus, locksPrice } from "@/lib/payment-status";
import { planName, type PriceLine } from "@/lib/price-lines";
import { getViewer } from "@/server/auth/current-staff";
import { NotFoundError } from "@/server/lib/errors";
import { adminService } from "@/server/modules/admin";
import { cancellationPolicy } from "@/server/modules/cancellations/policy";
import { PAYMENT_RULES } from "@/server/modules/payments/payments.config";

export const metadata: Metadata = { title: "Dossier" };

const TABS = ["checklist", "household", "messages", "signatures", "payments", "activity"] as const;
type Tab = (typeof TABS)[number];
type Search = Record<string, string | string[] | undefined>;
type Detail = Awaited<ReturnType<ReturnType<typeof adminService>["dossier"]>>;

const SITUATION: Record<string, string> = {
  employed: "employed", self_employed: "self-employed", retired: "retired", benefits: "benefits", none: "no activity",
  public_transport: "public transport", car: "car", walk_bike: "walk / bike",
  tenant: "tenant", owner: "owner", rents_out: "rents out", renovation: "renovation", bought_sold: "bought / sold",
  securities: "securities", pillar3a: "pillar 3a", lpp_buyin: "LPP buy-in", life_insurance: "life insurance", lump_sum: "lump sum",
  debts: "debts", alimony: "alimony", medical: "medical costs", donations: "donations", training: "training", inheritance: "inheritance",
  lottery: "lottery", vehicle: "vehicle", abroad: "abroad",
};
const CIVIL: Record<string, string> = { single: "Single", married: "Married", separated: "Separated", widowed: "Widowed", cohabiting: "Cohabiting" };

export default function DossierPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<div className="h-[36rem] animate-pulse rounded-2xl bg-navy/[0.04]" />}>
      <Dossier params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Dossier({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  const viewer = await getViewer();
  const { id } = await params;
  const sp = await searchParams;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const tab: Tab = TABS.find((t) => t === sp.tab) ?? "checklist";

  let d: Detail;
  try {
    d = await adminService().dossier(viewer, id, tab);
  } catch (err) {
    if (err instanceof NotFoundError) notFound(); // also: not assigned to this advisor
    throw err;
  }

  const clientName = d.client.name ?? d.client.email ?? "Client";
  const self = d.persons.find((p) => p.relationship === "self");
  const children = d.persons.filter((p) => p.relationship === "child").length;
  const unread = d.messages.filter((m) => m.senderId === d.client.id && !m.readAt).length;
  const tabs = [
    { key: "checklist", label: `Checklist & documents · ${d.progress.received}/${d.progress.total}` },
    { key: "household", label: "Household & situations" },
    { key: "messages", label: `Messages${unread ? ` · ${unread}` : ""}` },
    { key: "signatures", label: "Signatures" },
    { key: "payments", label: "Payments" },
    { key: "activity", label: "Activity log" },
  ].map((t) => ({ ...t, href: `/dossiers/${id}${t.key === "checklist" ? "" : `?tab=${t.key}`}` }));

  return (
    <div className="-mx-4 -my-6 sm:-mx-6 lg:-mx-9 lg:-my-8">
      <header className="border-b border-navy/10 bg-white px-4 pt-5 sm:px-6 lg:px-9">
        <div className="flex flex-wrap items-start justify-between gap-5 pb-4">
          <div className="flex items-start gap-4">
            <Link href="/dossiers" className="mt-2.5 inline-flex items-center gap-1 text-[0.9rem] font-semibold hover:underline"><ArrowLeftIcon className="h-4 w-4" />Dossiers</Link>
            <Initials name={clientName} tone="orange" size={48} />
            <div>
              <h1 className="text-2xl font-bold">{self ? `${self.firstName} ${self.lastName}` : clientName} · {d.dossier.taxYear}</h1>
              <div className="mt-1.5 flex flex-wrap gap-1.5 text-[0.8rem] font-semibold">
                {[
                  `${d.cantonCode}${d.dossier.town ? ` · ${d.dossier.town}` : ""}`,
                  d.dossier.clientType === "new" ? "New client" : "Returning client",
                  d.dossier.civilStatus ? `${CIVIL[d.dossier.civilStatus]}${children ? ` · ${children} child${children > 1 ? "ren" : ""}` : ""}` : "Household not filled in",
                  [d.client.phone ?? d.client.email, d.client.language.toUpperCase()].join(" · "),
                ].map((c) => <span key={c} className="rounded-full bg-[#f1ebe2] px-2.5 py-1">{c}</span>)}
              </div>
            </div>
          </div>
          <DossierControls
            id={id}
            status={d.dossier.status}
            advisorId={d.dossier.advisorId}
            price={{ total: d.price.total.toFixed(2), agreed: d.price.source === "agreed" }}
            unpaid={d.price.total > 0 && !d.payments.some((p) => isPaidStatus(p.status) || p.status === "refunded")}
            staff={d.staff}
            canAssign={viewer.role === "admin"}
          />
        </div>
        <LineTabs items={tabs} active={tab} />
      </header>

      {d.openCancellation && tab !== "payments" && (
        <p className="border-b border-navy/10 bg-[#fde0d8] px-4 py-3 text-[0.95rem] sm:px-6 lg:px-9">
          <strong>The client asked to cancel this dossier</strong> ({date(d.openCancellation.createdAt)}).{" "}
          <Link href={`/dossiers/${id}?tab=payments`} className="font-semibold underline underline-offset-4">Decide</Link>
        </p>
      )}

      <div className="px-4 py-6 sm:px-6 lg:px-9">
        {tab === "checklist" && <ChecklistTab d={d} itemId={typeof sp.item === "string" ? sp.item : undefined} pageId={typeof sp.page === "string" ? sp.page : undefined} />}
        {tab === "household" && <HouseholdTab d={d} />}
        {tab === "messages" && <MessagesTab d={d} />}
        {tab === "signatures" && <SignaturesTab d={d} />}
        {tab === "payments" && <PaymentsTab d={d} isAdmin={viewer.role === "admin"} canRefund={PAYMENT_RULES.refundRoles.includes(viewer.role)} clientName={self ? `${self.firstName} ${self.lastName}` : clientName} />}
        {tab === "activity" && <ActivityTab d={d} />}
      </div>
    </div>
  );
}

// ── Checklist & documents ───────────────────────────────────────────────────

function ChecklistTab({ d, itemId, pageId }: { d: Detail; itemId?: string; pageId?: string }) {
  const id = d.dossier.id;
  const groups = new Map<string, Detail["checklist"]>();
  for (const item of d.checklist) {
    const key = item.person ? item.person.firstName.toUpperCase() : "HOUSEHOLD";
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  // Default: the first item waiting for review, else the first item.
  const selected = d.checklist.find((i) => i.id === itemId) ?? d.checklist.find((i) => i.status === "sent") ?? d.checklist[0];
  const dot: Record<string, string> = { validated: "bg-green", sent: "bg-orange", redo: "bg-orange-deep", missing: "bg-[#cfc6b8]", not_needed: "bg-[#e6e0d6]" };
  const mandate = d.signatures.filter((s) => s.request.purpose === "mandate");
  const signers = d.persons.filter((p) => p.relationship === "self" || (d.dossier.civilStatus === "married" && (p.relationship === "spouse" || p.relationship === "registered_partner")));

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[20rem_minmax(0,1fr)_19rem]">
      <Panel title="Checklist" aside={<RequestDocument dossierId={id} types={d.documentTypes} persons={d.persons.map((p) => ({ id: p.id, firstName: p.firstName }))} />}>
        {d.checklist.length === 0 ? (
          <Empty>No checklist yet. It appears once the client fills in their situation.</Empty>
        ) : (
          [...groups].map(([group, items]) => (
            <div key={group} className="mb-3">
              <p className="px-2 pb-1 pt-2 text-[0.72rem] font-bold tracking-wider text-ink-muted">{group}</p>
              <ul>
                {items.map((i) => (
                  <li key={i.id}>
                    <Link
                      href={`/dossiers/${id}?item=${i.id}`}
                      scroll={false}
                      aria-current={selected?.id === i.id ? "true" : undefined}
                      className={`flex items-center gap-2.5 rounded-xl px-2 py-2 text-[0.88rem] ${selected?.id === i.id ? "bg-[#f1ebe2]" : "hover:bg-[#f7f3ec]"} ${i.status === "not_needed" ? "text-ink-muted line-through" : ""}`}
                    >
                      <span className={`h-2 w-2 shrink-0 rounded-full ${dot[i.status]}`} />
                      <span className="flex-1">{i.label}{i.isManual && <span className="ml-1 text-[0.7rem] text-ink-muted">(requested)</span>}</span>
                      <Pill status={i.status} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </Panel>

      {selected ? <DocumentPanel d={d} item={selected} pageId={pageId} /> : <Panel><Empty>Select a checklist item.</Empty></Panel>}

      <div className="flex flex-col gap-5">
        <section className="rounded-2xl bg-navy p-5 text-cream shadow-sm">
          <h2 className="text-[1.05rem] font-bold">Tax return</h2>
          <p className="mb-4 mt-1 text-[0.85rem] text-cream/80">Upload the return from the cantonal software for e-signature.</p>
          {signers.length ? <SignatureUpload dossierId={id} signers={signers.map((s) => s.firstName).join(" and ")} /> : <p className="text-[0.85rem] text-cream/80">The client hasn’t entered their household yet.</p>}
        </section>

        <Panel title="Messages" aside={<Link href={`/dossiers/${id}?tab=messages`} className="font-semibold underline">All</Link>}>
          <ul className="mb-3 flex flex-col gap-2">
            {d.messages.slice(-3).map((m) => (
              <li key={m.id} className={`rounded-xl px-3 py-2 text-[0.88rem] ${m.senderId === d.client.id ? "bg-[#f1ebe2]" : "ml-6 bg-[#e3e8f3]"}`}>{m.body}</li>
            ))}
            {d.messages.length === 0 && <Empty>No messages yet.</Empty>}
          </ul>
          <ReplyForm dossierId={id} placeholder="Reply…" />
        </Panel>

        <Panel title="Situations">
          <Situations d={d} />
          <p className="mt-3 text-[0.85rem] text-ink-muted">
            Mandate:{" "}
            {mandate.length === 0
              ? "not sent"
              : mandate.map((s) => `${s.firstName} ${s.request.status === "signed" && s.request.signedAt ? `signed ${shortDate(s.request.signedAt)}` : s.request.status}`).join(" · ")}
          </p>
        </Panel>
      </div>
    </div>
  );
}

function DocumentPanel({ d, item, pageId }: { d: Detail; item: Detail["checklist"][number]; pageId?: string }) {
  const pages = item.documents.flatMap((doc) => doc.pages.map((p, i) => ({ ...p, doc, n: i + 1 })));
  const page = pages.find((p) => p.fileId === pageId) ?? pages[0];
  const blocked = item.documents.some((doc) => doc.scanStatus === "infected" || doc.scanStatus === "failed");
  const base = `/dossiers/${d.dossier.id}?item=${item.id}`;
  const who = item.person ? `${item.person.firstName} (${RELATION[item.person.relationship].toLowerCase()})` : "Household";

  return (
    <Panel>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{item.label}</h2>
          <p className="text-[0.85rem] text-ink-muted">
            {who}
            {item.documents[0] && ` · uploaded ${ago(item.documents[0].createdAt)} · ${item.documents.length} upload${item.documents.length > 1 ? "s" : ""}`}
          </p>
        </div>
        <Pill status={item.status} />
      </div>
      {item.advisorNote && <p className="mt-3 rounded-xl bg-[#fde0d8] px-3 py-2 text-[0.85rem] text-[#7a2a17]">Note to the client: {item.advisorNote}</p>}

      {pages.length === 0 ? (
        <div className="mt-4"><Empty>Nothing uploaded yet.</Empty></div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-[4.5rem_minmax(0,1fr)] gap-3 rounded-2xl bg-[#f1ebe2] p-3">
            <ol className="flex max-h-[30rem] flex-col gap-2 overflow-y-auto">
              {pages.map((p) => (
                <li key={p.fileId}>
                  <Link
                    href={`${base}&page=${p.fileId}`}
                    scroll={false}
                    aria-current={p.fileId === page?.fileId ? "true" : undefined}
                    className={`flex h-20 flex-col items-center justify-center rounded-lg bg-white text-[0.75rem] font-semibold ${p.fileId === page?.fileId ? "ring-2 ring-navy" : "hover:ring-1 hover:ring-navy/30"}`}
                  >
                    <span>Page</span>
                    <span className="text-lg">{pages.indexOf(p) + 1}</span>
                  </Link>
                </li>
              ))}
            </ol>
            <div className="flex min-h-[30rem] items-center justify-center overflow-hidden rounded-xl bg-white">
              {page && <Preview page={page} blocked={page.doc.scanStatus === "infected" || page.doc.scanStatus === "failed"} />}
            </div>
          </div>
          {page && (
            <p className="mt-3 flex flex-wrap items-center gap-2 text-[0.85rem]">
              <ScanPill status={page.doc.scanStatus} />
              <span className="text-ink-muted">{page.name} · {(page.size / 1024 / 1024).toFixed(1)} MB</span>
              {!(page.doc.scanStatus === "infected" || page.doc.scanStatus === "failed") && (
                <a href={`/api/admin/files/${page.fileId}?download=1`} className="font-semibold underline underline-offset-4">Download</a>
              )}
            </p>
          )}
        </>
      )}

      <div className="mt-4">
        <ReviewActions itemId={item.id} status={item.status} hasDocuments={pages.length > 0} blocked={blocked} />
      </div>
    </Panel>
  );
}

function Preview({ page, blocked }: { page: { fileId: string; mimeType: string; name: string }; blocked: boolean }) {
  if (blocked) return <p className="p-6 text-center font-semibold text-orange-deep">This file failed the virus scan and is quarantined.</p>;
  const src = `/api/admin/files/${page.fileId}`;
  if (page.mimeType === "application/pdf") return <iframe src={src} title={page.name} className="h-[30rem] w-full" />;
  if (page.mimeType === "image/jpeg" || page.mimeType === "image/png") {
    // eslint-disable-next-line @next/next/no-img-element -- short-lived private link, not optimisable
    return <img src={src} alt={page.name} className="max-h-[30rem] w-auto object-contain" />;
  }
  return (
    <p className="p-6 text-center text-[0.9rem] text-ink-muted">
      No preview for this format (HEIC). <a href={`${src}?download=1`} className="font-semibold text-navy underline">Download</a> to open it.
    </p>
  );
}

function Situations({ d }: { d: Detail }) {
  const byPerson = (pid: string, cats: string[]) => d.situations.filter((s) => s.personId === pid && cats.includes(s.category)).map((s) => SITUATION[s.code] ?? s.code);
  const self = d.persons.find((p) => p.relationship === "self");
  const lines: [string, string[]][] = [];
  for (const p of d.persons.filter((x) => x.relationship === "self" || x.relationship === "spouse" || x.relationship === "registered_partner")) {
    lines.push([p.firstName, byPerson(p.id, ["work", "commute"])]);
  }
  if (self) {
    lines.push(["Home", byPerson(self.id, ["housing"])]);
    lines.push(["Money", byPerson(self.id, ["finance"])]);
  }
  const shown = lines.filter(([, v]) => v.length);
  if (!shown.length) return <Empty>Not filled in yet.</Empty>;
  return (
    <ul className="flex flex-col gap-1.5 text-[0.9rem]">
      {shown.map(([k, v]) => <li key={k}><span className="font-semibold">{k}</span> · {v.join(" · ")}</li>)}
    </ul>
  );
}

// ── Other tabs ──────────────────────────────────────────────────────────────

function HouseholdTab({ d }: { d: Detail }) {
  const x = d.dossier;
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-2">
      <Panel title="Household">
        {d.persons.length === 0 ? <Empty>Not filled in yet.</Empty> : (
          <table className="w-full text-[0.9rem]">
            <thead><tr className="border-b border-navy/10"><th className={th}>Name</th><th className={th}>Role</th><th className={th}>Born</th><th className={th}>Details</th></tr></thead>
            <tbody>
              {d.persons.map((p) => (
                <tr key={p.id} className="border-b border-navy/5 last:border-0">
                  <td className={`${td} font-semibold`}>{p.firstName} {p.lastName}</td>
                  <td className={td}>{RELATION[p.relationship]}</td>
                  <td className={td}>{p.dateOfBirth ? date(p.dateOfBirth) : "—"}</td>
                  <td className={td}>{[p.school && `school: ${p.school}`, p.custody && `custody: ${p.custody}`].filter(Boolean).join(" · ") || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </Panel>
      <Panel title="Dossier">
        <dl className="grid grid-cols-[10rem_1fr] gap-y-2 text-[0.9rem]">
          <dt className="text-ink-muted">Civil status</dt><dd>{x.civilStatus ? CIVIL[x.civilStatus] : "—"}{x.livesAlone ? ` · raises children ${x.livesAlone === "alone" ? "alone" : "as a couple"}` : ""}</dd>
          <dt className="text-ink-muted">Address on 31.12</dt><dd>{[x.street, [x.zip, x.town].filter(Boolean).join(" ")].filter(Boolean).join(", ") || "—"} ({d.cantonName})</dd>
          <dt className="text-ink-muted">Moved during the year</dt><dd>{x.movedDuringYear ? "Yes" : "No"}</dd>
          <dt className="text-ink-muted">Submitted</dt><dd>{x.submittedAt ? date(x.submittedAt) : "—"}</dd>
          <dt className="text-ink-muted">Created</dt><dd>{date(x.createdAt)}</dd>
        </dl>
        <h3 className="mb-2 mt-5 font-bold">Situations</h3>
        <Situations d={d} />
      </Panel>
    </div>
  );
}

function MessagesTab({ d }: { d: Detail }) {
  return (
    <Panel title="Conversation with the client" className="mx-auto max-w-3xl">
      <ul className="mb-4 flex max-h-[34rem] flex-col gap-3 overflow-y-auto">
        {d.messages.length === 0 && <Empty>No messages yet.</Empty>}
        {d.messages.map((m) => {
          const fromClient = m.senderId === d.client.id;
          return (
            <li key={m.id} className={`flex flex-col ${fromClient ? "items-start" : "items-end"}`}>
              <span className={`max-w-[80%] whitespace-pre-wrap rounded-2xl px-4 py-2.5 text-[0.92rem] ${fromClient ? "bg-[#f1ebe2]" : "bg-navy text-white"}`}>{m.body}</span>
              <span className="mt-1 text-[0.72rem] text-ink-muted">{fromClient ? "Client" : (m.senderName ?? "Staff")} · {when(m.createdAt)}</span>
            </li>
          );
        })}
      </ul>
      <ReplyForm dossierId={d.dossier.id} placeholder="Write to the client…" />
    </Panel>
  );
}

function SignaturesTab({ d }: { d: Detail }) {
  return (
    <Panel title="Signature requests" className="max-w-4xl">
      {d.signatures.length === 0 ? <Empty>Nothing sent for signature yet. Use “Upload PDF and send for signature” on the checklist tab.</Empty> : (
        <table className="w-full text-[0.9rem]">
          <thead><tr className="border-b border-navy/10"><th className={th}>Signer</th><th className={th}>Document</th><th className={th}>Status</th><th className={th}>Sent</th><th className={th}>Files</th></tr></thead>
          <tbody>
            {d.signatures.map((s) => (
              <tr key={s.request.id} className="border-b border-navy/5 last:border-0">
                <td className={`${td} font-semibold`}>{s.firstName} {s.lastName}</td>
                <td className={td}>{s.request.purpose === "tax_return" ? "Tax return" : s.request.purpose === "mandate" ? "Mandate" : "Other"}</td>
                <td className={td}><Pill status={s.request.status} />{s.request.signedAt && <span className="ml-2 text-[0.8rem] text-ink-muted">{date(s.request.signedAt)}</span>}</td>
                <td className={td}>{date(s.request.createdAt)}</td>
                <td className={`${td} flex gap-3`}>
                  {s.request.unsignedFileId && <a className="font-semibold underline" href={`/api/admin/files/${s.request.unsignedFileId}`} target="_blank" rel="noreferrer">Sent PDF</a>}
                  {s.request.signedFileId && <a className="font-semibold underline" href={`/api/admin/files/${s.request.signedFileId}`} target="_blank" rel="noreferrer">Signed PDF</a>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}

const QUOTE_KIND = { single: "base", family: "base", property: "addon", avsAiDiscount: "discount" } as const;

/** Saved lines; before a price is agreed, a suggestion in the client's language that staff check and save. */
async function priceLines(d: Detail): Promise<PriceLine[]> {
  if (d.priceItems.length) return d.priceItems;
  const { price } = d;
  if (price.source === "quote") {
    const { lines } = (await getAppDictionary(d.client.language)).sign;
    return price.lines.map((l) => ({ pricePlanId: null, kind: QUOTE_KIND[l.kind], label: lines[l.kind], quantity: l.quantity, unitPriceChf: l.unitAmount.toFixed(2) }));
  }
  const plan = d.plans.find((p) => p.id === d.dossier.pricePlanId);
  const total = price.source === "agreed" ? d.dossier.agreedPriceChf! : plan!.priceChf;
  return [{ pricePlanId: plan?.id ?? null, kind: plan?.kind ?? "base", label: plan ? planName(plan, d.client.language) : `Tax return ${d.dossier.taxYear}`, quantity: 1, unitPriceChf: total }];
}
const REVIEW: Record<string, string> = {
  securities: "securities / crypto (tariff pending)",
  abroad: "foreign income or assets (tariff not defined)",
  selfEmployed: "self-employed (tariff to confirm)",
  familyDiscount: "AHV / IV discount on a family return (eligibility to confirm, not applied)",
  propertyCount: "rents out a home: confirm the number of properties",
};

async function PaymentsTab({ d, isAdmin, canRefund, clientName }: { d: Detail; isAdmin: boolean; canRefund: boolean; clientName: string }) {
  const price = d.price;
  const total = price.total.toFixed(2);
  return (
    <div className="flex max-w-4xl flex-col gap-5">
      <Panel title="Price" aside={price.source === "agreed" ? "agreed: this is what the client pays" : "not agreed yet: the client sees an estimate"}>
        {price.source === "quote" && price.review.length > 0 && (
          <div className="mb-4 rounded-xl bg-[#fff1cf] px-4 py-3 text-[0.85rem] text-[#7a5a00]">
            <p className="font-semibold">Check before you save the price:</p>
            <ul className="mt-1 list-disc pl-5">{price.review.map((r) => <li key={r}>{REVIEW[r]}</li>)}</ul>
          </div>
        )}
        {price.source === "agreed" && d.priceItems.length === 0 && (
          <p className="mb-4 rounded-xl bg-[#fff1cf] px-4 py-3 text-[0.85rem] text-[#7a5a00]">
            The old price of {chf(d.dossier.agreedPriceChf)} isn&apos;t a multiple of CHF 0.05. Correct and save it before the client can pay.
          </p>
        )}
        <PriceEditor
          key={d.dossier.updatedAt.toISOString()}
          dossierId={d.dossier.id}
          language={d.client.language}
          agreed={price.source === "agreed"}
          initial={await priceLines(d)}
          plans={d.plans}
          locked={
            d.dossier.status === "cancelled"
              ? "This dossier is cancelled."
              : d.payments.some((p) => p.status === "pending")
                ? "A payment is open. Cancel it before you change the price."
                : d.payments.some((p) => locksPrice(p.status))
                  ? "This dossier is already paid."
                  : null
          }
        />
      </Panel>
      <Panel title="Payments" aside={`Price: ${chf(total)}`}>
        {d.payments.length === 0 ? <Empty>No payments yet.</Empty> : (
          <PaymentTable rows={d.payments.map((payment) => ({ payment, clientName, label: null, reasons: [] }))} refunds={d.refunds} canRefund={canRefund} />
        )}
      </Panel>
      {isAdmin && (
        <Panel title="Record a payment" aside="received outside the app (bank transfer, TWINT, …)">
          <PaymentForm dossierId={d.dossier.id} suggested={total} />
        </Panel>
      )}
      <Cancellation d={d} canRefund={canRefund} clientName={clientName} />
    </div>
  );
}

function Cancellation({ d, canRefund, clientName }: { d: Detail; canRefund: boolean; clientName: string }) {
  const open = d.openCancellation;
  const { status } = d.dossier;
  const refundable = d.payments.map((p) => ({ id: p.id, cents: remainingCents(p, d.refunds) })).filter((p) => p.cents > 0);
  const paid = d.payments.some((p) => isPaidStatus(p.status));
  const { likelyRefund } = cancellationPolicy(status, paid);
  const past = d.cancellations.filter((c) => c !== open);
  return (
    <Panel title="Cancellation">
      {open && (
        <div className="mb-4 rounded-xl bg-[#fde0d8] px-4 py-3 text-[0.9rem]">
          <p className="font-semibold">The client asked to cancel on {date(open.createdAt)}.</p>
          <p className="mt-1 whitespace-pre-line">{open.reason ? `“${open.reason}”` : "No reason given."}</p>
        </div>
      )}
      {status !== "cancelled" && status !== "completed" && (
        <CancellationForm
          dossierId={d.dossier.id}
          clientName={clientName}
          requested={open !== null}
          paid={paid}
          refund={canRefund && refundable.length > 0 ? { paymentId: refundable[0].id, max: fromCents(refundable[0].cents), suggestFull: likelyRefund === "full", others: refundable.length - 1 } : null}
        />
      )}
      {status === "completed" && !open && <p className="text-[0.9rem] text-ink-muted">A completed dossier can&apos;t be cancelled. To correct a billing error, refund the payment.</p>}
      {status === "cancelled" && past.length === 0 && <p className="text-[0.9rem] text-ink-muted">This dossier is cancelled.</p>}
      {past.length > 0 && (
        <ul className="mt-4 flex flex-col divide-y divide-navy/10 text-[0.9rem]">
          {past.map((c) => (
            <li key={c.id} className="flex flex-col gap-1 py-3">
              <span className="flex flex-wrap items-center gap-3"><Pill status={c.status} />{date(c.decidedAt ?? c.updatedAt)}{c.decidedByName && ` · ${c.decidedByName}`}</span>
              {c.reason && <span className="text-ink-muted">Client: “{c.reason}”</span>}
              {c.decisionNote && <span>Note to the client: “{c.decisionNote}”</span>}
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function ActivityTab({ d }: { d: Detail }) {
  return (
    <Panel title="Activity log" aside="every view, download and change of this dossier" className="max-w-5xl">
      {d.activity.length === 0 ? <Empty>No activity recorded yet.</Empty> : (
        <table className="w-full text-[0.9rem]">
          <thead><tr className="border-b border-navy/10"><th className={th}>When</th><th className={th}>Who</th><th className={th}>Action</th></tr></thead>
          <tbody>
            {d.activity.map((a) => (
              <tr key={a.id} className="border-b border-navy/5 last:border-0">
                <td className={`${td} whitespace-nowrap`}>{when(a.createdAt)}</td>
                <td className={td}><span className="flex items-center gap-2"><Initials name={a.actorName ?? "System"} tone={toneFor(a.actorName ?? "s")} size={28} />{a.actorName ?? "System"}<span className="text-[0.75rem] capitalize text-ink-muted">{a.actorRole}</span></span></td>
                <td className={td}><code className="rounded bg-[#e3e8f3] px-1.5 py-0.5 text-[0.78rem]">{a.action}</code> {a.detail}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </Panel>
  );
}
