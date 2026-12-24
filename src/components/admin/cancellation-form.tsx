"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/components/app/api";
import { btn, errorText } from "./actions";
import { Feedback, Field, input } from "./forms";
import { amountError, money } from "./refund-dialog";
import { refundMessage, type RefundOutcome } from "./refund-text";

const button = "min-h-11 rounded-xl px-5 text-[0.95rem] font-semibold disabled:opacity-50";

/** Answers a client's request, or cancels a dossier without one. The note goes to the client. */
export function CancellationForm({ dossierId, clientName, requested, paid, refund }: {
  dossierId: string;
  clientName: string;
  requested: boolean;
  paid: boolean;
  /** Null when nothing can be refunded, or this person can't refund. */
  refund: { paymentId: string; max: string; suggestFull: boolean; others: number } | null;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(requested);
  const [confirming, setConfirming] = useState<"approve" | "decline" | null>(null);
  const [note, setNote] = useState("");
  // No default when staff must choose the amount.
  const [choice, setChoice] = useState<"full" | "part" | "none" | null>(refund?.suggestFull ? "full" : null);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ text: string; failed: boolean } | null>(null);
  const amount = !refund || choice === "none" || choice === null ? null : choice === "full" ? refund.max : money(typed.trim());

  function next(decision: "approve" | "decline") {
    let problem: string | null = null;
    if (note.trim().length < 3) problem = "Write a note to the client";
    else if (decision === "approve" && refund && !choice) problem = "Choose what to refund";
    else if (decision === "approve" && refund && choice === "part") problem = amountError(typed, refund.max);
    setError(problem);
    if (!problem) setConfirming(decision);
  }

  async function send() {
    setBusy(true);
    setError(null);
    try {
      const json = { decision: confirming, note: note.trim(), ...(confirming === "approve" && refund && amount ? { refund: { paymentId: refund.paymentId, amountChf: amount } } : {}) };
      const r = await api<{ refund: RefundOutcome | null }>(`/api/admin/dossiers/${dossierId}/cancellation`, { method: "POST", json });
      if (r.refund && r.refund.status !== "succeeded") setResult({ text: `The dossier is cancelled. ${refundMessage(r.refund, amount!)}`, failed: r.refund.status === "failed" });
      else router.refresh();
    } catch (err) {
      setError(errorText(err));
      setConfirming(null);
    }
    setBusy(false);
  }

  // Refreshing removes this form, so staff read the message first.
  if (result) {
    return (
      <div className="flex flex-col items-start gap-3">
        <p role="status" className={`text-[0.95rem] ${result.failed ? "font-semibold text-orange-deep" : ""}`}>{result.text}</p>
        <button type="button" onClick={() => router.refresh()} className={`${button} ${btn.primary}`}>OK</button>
      </div>
    );
  }
  if (!open) return <button type="button" onClick={() => setOpen(true)} className={`font-semibold ${btn.danger}`}>Cancel this dossier…</button>;

  if (confirming) {
    return (
      <div className="flex flex-col gap-4">
        <p>
          {confirming === "decline" ? <>Decline the request of <strong>{clientName}</strong>? The dossier continues.</> : (
            <>Cancel the dossier of <strong>{clientName}</strong>{amount ? <> and refund <strong>{amount} CHF</strong></> : paid ? <> <strong>without a refund</strong></> : null}? A cancelled dossier can&apos;t be reopened.</>
          )}
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" disabled={busy} onClick={send} className={`${button} ${btn.redSoft}`}>{busy ? "Working…" : confirming === "decline" ? "Decline the request" : amount ? `Cancel and refund ${amount} CHF` : "Cancel the dossier"}</button>
          <button type="button" disabled={busy} onClick={() => setConfirming(null)} className={`${button} ${btn.outline}`}>Back</button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex max-w-2xl flex-col gap-4">
      <Field label="Note to the client"><textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={3} className={`${input} py-2`} /></Field>
      {refund ? (
        <fieldset className="flex flex-col gap-2 text-[0.95rem]">
          <legend className="mb-1 font-semibold">Refund if you cancel</legend>
          {([["full", `Everything: ${refund.max} CHF`], ["part", "A part of it"], ["none", "No refund"]] as const).map(([k, l]) => (
            <label key={k} className="flex min-h-9 items-center gap-2"><input type="radio" name={`refund-${dossierId}`} checked={choice === k} onChange={() => setChoice(k)} />{l}</label>
          ))}
          {choice === "part" && <Field label="Amount (CHF)"><input value={typed} onChange={(e) => setTyped(e.target.value)} inputMode="decimal" className={input} /></Field>}
          {refund.others > 0 && <p className="text-ink-muted">This dossier was paid more than once. Refund the other payments in the table above.</p>}
        </fieldset>
      ) : (
        <p className="text-[0.9rem] text-ink-muted">{paid ? "This dossier is paid. An admin decides about the refund after you cancel it." : "Nothing was paid."}</p>
      )}
      <Feedback error={error} />
      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={() => next("approve")} className={`${button} ${btn.primary}`}>{requested ? "Approve: cancel the dossier" : "Cancel the dossier"}</button>
        {requested
          ? <button type="button" onClick={() => next("decline")} className={`${button} ${btn.outline}`}>Decline</button>
          : <button type="button" onClick={() => setOpen(false)} className={`${button} ${btn.outline}`}>Close</button>}
      </div>
    </div>
  );
}
