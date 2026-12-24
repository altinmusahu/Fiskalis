"use client";

import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { api } from "@/components/app/api";
import { btn, errorText } from "./actions";
import { Feedback, Field, input } from "./forms";
import { refundMessage, type RefundOutcome } from "./refund-text";

const button = "min-h-11 rounded-xl px-5 text-[0.95rem] font-semibold disabled:opacity-50";
export const money = (v: string) => Number(v.replace(",", ".")).toFixed(2);
/** Null if `v` is a valid refund, otherwise what's wrong. */
export function amountError(v: string, max: string): string | null {
  if (!/^\d{1,9}([.,]\d{1,2})?$/.test(v.trim())) return "Enter an amount in CHF, e.g. 49.90";
  const cents = Math.round(Number(money(v)) * 100);
  if (cents <= 0 || cents > Math.round(Number(max) * 100)) return `Enter an amount up to ${max} CHF`;
  return null;
}

/** Full or partial refund: amount and reason, then a confirmation that repeats both the amount and the client. */
export function RefundDialog({ paymentId, clientName, paid, remaining, online }: { paymentId: string; clientName: string; paid: string; remaining: string; online: boolean }) {
  const router = useRouter();
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [step, setStep] = useState<"form" | "confirm" | "done">("form");
  const [partial, setPartial] = useState(false);
  const [typed, setTyped] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [outcome, setOutcome] = useState<RefundOutcome | null>(null);
  const amount = partial ? (amountError(typed, remaining) ? "" : money(typed.trim())) : remaining;

  function next() {
    const problem = partial ? amountError(typed, remaining) : null;
    setError(problem ?? (reason.trim().length < 3 ? "Enter a reason" : null));
    if (!problem && reason.trim().length >= 3) setStep("confirm");
  }

  async function refund() {
    setBusy(true);
    setError(null);
    try {
      setOutcome(await api<RefundOutcome>(`/api/admin/payments/${paymentId}/refund`, { method: "POST", json: { amountChf: amount, reason: reason.trim() } }));
      setStep("done");
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  }

  return (
    <>
      <button
        type="button"
        className={`font-semibold ${btn.danger}`}
        onClick={() => {
          setStep("form");
          setError(null);
          ref.current?.showModal();
        }}
      >
        Refund…
      </button>
      <dialog
        ref={ref}
        aria-labelledby={titleId}
        onCancel={(e) => busy && e.preventDefault()}
        onClose={() => step === "done" && router.refresh()}
        className="m-auto w-[min(30rem,calc(100vw-2rem))] rounded-2xl bg-white p-6 text-navy shadow-xl backdrop:bg-navy/40"
      >
        <h2 id={titleId} className="text-xl font-bold">{step === "confirm" ? "Confirm the refund" : "Refund"}</h2>
        {step === "form" && (
          <div className="mt-4 flex flex-col gap-4">
            <p className="text-[0.95rem]">{clientName} paid {paid} CHF. <strong>{remaining} CHF</strong> can still be refunded.</p>
            <fieldset className="flex flex-col gap-2">
              <legend className="sr-only">Amount</legend>
              <label className="flex min-h-9 items-center gap-2"><input type="radio" name={`${titleId}-kind`} checked={!partial} onChange={() => setPartial(false)} />Everything: {remaining} CHF</label>
              <label className="flex min-h-9 items-center gap-2"><input type="radio" name={`${titleId}-kind`} checked={partial} onChange={() => setPartial(true)} />A part of it</label>
            </fieldset>
            {partial && <Field label="Amount (CHF)"><input value={typed} onChange={(e) => setTyped(e.target.value)} inputMode="decimal" className={input} /></Field>}
            <Field label="Reason (internal)"><textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} rows={3} className={`${input} py-2`} /></Field>
            <Feedback error={error} />
            <div className="flex flex-wrap gap-3">
              <button type="button" onClick={next} className={`${button} ${btn.primary}`}>Continue</button>
              <button type="button" onClick={() => ref.current?.close()} className={`${button} ${btn.outline}`}>Close</button>
            </div>
          </div>
        )}
        {step === "confirm" && (
          <div className="mt-4 flex flex-col gap-4">
            <p>Refund <strong>{amount} CHF</strong> to <strong>{clientName}</strong>?</p>
            <p className="text-[0.9rem] text-ink-muted">
              {online ? "Payrexx returns the money to the card or TWINT account used. This can't be undone." : "This only records the refund. Return the money yourself, the way it was paid."} The dossier isn&apos;t cancelled.
            </p>
            <Feedback error={error} />
            <div className="flex flex-wrap gap-3">
              <button type="button" disabled={busy} onClick={refund} className={`${button} ${btn.redSoft}`}>{busy ? "Refunding…" : `${online ? "Refund" : "Record refund of"} ${amount} CHF`}</button>
              <button type="button" disabled={busy} onClick={() => setStep("form")} className={`${button} ${btn.outline}`}>Back</button>
            </div>
          </div>
        )}
        {step === "done" && outcome && (
          <div className="mt-4 flex flex-col gap-4">
            <p role="status" className={outcome.status === "failed" ? "font-semibold text-orange-deep" : ""}>{refundMessage(outcome, amount)}</p>
            <button type="button" onClick={() => ref.current?.close()} className={`${button} ${btn.primary} self-start`}>Close</button>
          </div>
        )}
      </dialog>
    </>
  );
}
