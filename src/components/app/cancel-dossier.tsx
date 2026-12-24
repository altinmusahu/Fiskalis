"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import type { AppDictionary } from "@/i18n/app";
import { fmt } from "@/i18n/format";
import type { CancellationOverview } from "@/server/modules/cancellations";
import { api } from "./api";
import { Button, Notice } from "./ui";

type T = AppDictionary["cancel"];
/** Dates are formatted on the server. */
type Dates = { sent: string | null; decided: string | null };
const link = "font-semibold underline underline-offset-4 hover:opacity-70";

/** The quiet "Cancel this dossier" link, an open request, or the advisor's answer. */
export function CancelDossier({ data, dates, t, messagesPath }: { data: CancellationOverview; dates: Dates; t: T; messagesPath: string }) {
  const { request } = data;
  if (data.action === "none") return null;
  if (request?.status === "requested") return <OpenRequest dossierId={data.dossierId} sentOn={dates.sent ?? ""} t={t} />;
  return (
    <div className="flex flex-col gap-3">
      {request?.status === "declined" && (
        <div className="rounded-3xl bg-white p-5 shadow-sm">
          <p className="font-bold">{fmt(t.declinedOn, { date: dates.decided ?? "" })}</p>
          {request.decisionNote && <p className="mt-2 whitespace-pre-line text-[0.95rem]">{fmt(t.note, { note: request.decisionNote })}</p>}
          <Link href={messagesPath} className={`mt-2 inline-block ${link}`}>{t.contact}</Link>
        </div>
      )}
      {data.action === "contact_advisor" ? (
        <p className="px-2 text-[0.9rem] text-ink-muted">{t.completed} <Link href={messagesPath} className={link}>{t.contact}</Link></p>
      ) : (
        <CancelDialog data={data} t={t} />
      )}
    </div>
  );
}

function OpenRequest({ dossierId, sentOn, t }: { dossierId: string; sentOn: string; t: T }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  return (
    <div className="flex flex-col items-start gap-2 rounded-3xl bg-white p-5 shadow-sm">
      <p className="font-bold">{fmt(t.sentOn, { date: sentOn })}</p>
      <p className="text-[0.95rem]">{t.sentHint}</p>
      <Button
        type="button"
        variant="ghost"
        className="-ml-2 underline"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          setError(false);
          await api(`/api/me/dossiers/${dossierId}/cancellation`, { method: "DELETE" }).catch(() => setError(true));
          setBusy(false);
          router.refresh();
        }}
      >
        {t.withdraw}
      </Button>
      {error && <Notice>{t.error}</Notice>}
    </div>
  );
}

function CancelDialog({ data, t }: { data: CancellationOverview; t: T }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const immediate = data.action === "immediate";

  async function send() {
    setBusy(true);
    setError(false);
    try {
      await api(`/api/me/dossiers/${data.dossierId}/cancellation`, { method: "POST", json: { reason: reason.trim() || undefined } });
      ref.current?.close();
    } catch {
      setError(true);
    }
    setBusy(false);
    router.refresh(); // also after an error: the status may have changed
  }

  return (
    <>
      <button type="button" onClick={() => { setError(false); ref.current?.showModal(); }} className="min-h-11 self-start px-2 text-[0.9rem] text-ink-muted underline underline-offset-4 hover:text-navy">
        {t.link}
      </button>
      <dialog
        ref={ref}
        aria-labelledby={`${id}-title`}
        onCancel={(e) => busy && e.preventDefault()}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(32rem,calc(100vw-2rem))] overflow-y-auto rounded-3xl bg-white p-6 text-navy shadow-xl backdrop:bg-navy/40"
      >
        <h2 id={`${id}-title`} className="text-2xl font-bold">{fmt(t.title, { year: data.taxYear })}</h2>
        <dl className="mt-4 flex flex-col gap-3 text-[0.95rem]">
          <div><dt className="font-semibold">{t.workTitle}</dt><dd>{immediate ? t.work.immediate : t.work.request}</dd></div>
          <div><dt className="font-semibold">{t.documentsTitle}</dt><dd>{t.documents}</dd></div>
          <div><dt className="font-semibold">{t.moneyTitle}</dt><dd>{data.likelyRefund === "none" ? t.money.staff_decides : t.money[data.likelyRefund]}</dd></div>
        </dl>
        <label htmlFor={`${id}-reason`} className="mt-5 block text-[0.9rem] font-semibold">{t.reason}</label>
        <textarea id={`${id}-reason`} value={reason} onChange={(e) => setReason(e.target.value)} maxLength={1000} rows={3} className="mt-1.5 w-full rounded-xl border border-navy/25 px-4 py-3 text-[1rem] outline-none focus:border-navy focus:ring-2 focus:ring-navy/15" />
        {error && <div className="mt-3"><Notice>{t.error}</Notice></div>}
        <div className="mt-5 flex flex-col gap-3 sm:flex-row-reverse">
          <Button type="button" className="flex-1" disabled={busy} aria-busy={busy} onClick={send}>{busy ? t.sending : immediate ? t.confirm : t.send}</Button>
          <Button type="button" variant="secondary" className="flex-1" disabled={busy} onClick={() => ref.current?.close()}>{t.keep}</Button>
        </div>
      </dialog>
    </>
  );
}

/** Shown instead of the progress of a cancelled dossier. */
export function CancelledDossier({ data, dates, t, onboardingPath, messagesPath }: { data: CancellationOverview; dates: Dates; t: T; onboardingPath: string; messagesPath: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const approved = data.request?.status === "approved" ? data.request : null;
  return (
    <section className="flex flex-col items-start gap-3 rounded-3xl bg-white p-6 shadow-sm">
      <h2 className="text-xl font-bold">{approved && dates.decided ? fmt(t.cancelledOn, { date: dates.decided }) : t.cancelled}</h2>
      {approved?.decisionNote && <p className="whitespace-pre-line">{fmt(t.note, { note: approved.decisionNote })}</p>}
      <p className="text-ink-muted">{t.cancelledText} <Link href={messagesPath} className={link}>{t.contact}</Link></p>
      {data.canStartNewDossier && (
        <>
          <Button
            type="button"
            variant="orange"
            disabled={busy}
            aria-busy={busy}
            onClick={async () => {
              setBusy(true);
              setError(false);
              try {
                await api(`/api/me/dossiers/${data.dossierId}/restart`, { method: "POST" });
                router.push(onboardingPath);
              } catch {
                setError(true);
                setBusy(false);
              }
              router.refresh();
            }}
          >
            {fmt(t.restart, { year: data.taxYear })}
          </Button>
          <p className="text-[0.85rem] text-ink-muted">{t.restartHint}</p>
        </>
      )}
      {error && <Notice>{t.error}</Notice>}
    </section>
  );
}
