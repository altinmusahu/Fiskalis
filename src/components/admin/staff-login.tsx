"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { api, ApiError } from "@/components/app/api";
import { Logo } from "@/components/home/ui";

type Step = { kind: "email" } | { kind: "code"; email: string } | { kind: "totp" } | { kind: "enroll"; secret: string; qr: string };

/** Staff sign-in: e-mail code, then authenticator app (set up on the first sign-in). */
export function StaffLogin() {
  const router = useRouter();
  const [step, setStep] = useState<Step>({ kind: "email" });
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      if (step.kind === "email") {
        const email = value.trim().toLowerCase();
        await api("/api/admin/auth/otp", { method: "POST", json: { email } });
        setStep({ kind: "code", email });
        setInfo(`If ${email} is a staff account, a 6-digit code is on its way.`);
        setValue("");
      } else if (step.kind === "code") {
        const res = await api<{ step: "totp" } | { step: "enroll"; secret: string; qr: string }>("/api/admin/auth/verify", {
          method: "POST",
          json: { email: step.email, code: value.trim() },
        });
        setInfo(null);
        setValue("");
        setStep(res.step === "totp" ? { kind: "totp" } : { kind: "enroll", secret: res.secret, qr: res.qr });
      } else {
        await api("/api/admin/auth/totp", { method: "POST", json: { code: value.trim() } });
        router.replace("/");
        router.refresh();
        return;
      }
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        setStep({ kind: "email" });
        setValue("");
      }
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    }
    setBusy(false);
  }

  const codeStep = step.kind !== "email";
  const title = {
    email: "Staff sign-in",
    code: "Check your e-mail",
    totp: "Authenticator code",
    enroll: "Set up two-step sign-in",
  }[step.kind];

  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <form onSubmit={submit} className="w-full max-w-md rounded-3xl bg-white p-8 shadow-sm">
        <div className="flex items-center gap-2">
          <Logo />
          <span className="rounded-md bg-[#e3e8f3] px-2 py-0.5 text-[0.7rem] font-semibold">Staff</span>
        </div>
        <h1 className="mt-6 text-2xl font-bold">{title}</h1>

        {step.kind === "email" && <p className="mt-2 text-[0.95rem] text-ink-muted">For Fiskalis advisors and admins. Sign-in takes an e-mail code and a code from your authenticator app.</p>}
        {info && <p className="mt-2 text-[0.95rem] text-ink-muted">{info}</p>}
        {step.kind === "totp" && <p className="mt-2 text-[0.95rem] text-ink-muted">Open your authenticator app and enter the 6-digit code for Fiskalis Staff.</p>}
        {step.kind === "enroll" && (
          <div className="mt-3 flex flex-col gap-3 text-[0.95rem] text-ink-muted">
            <p>Scan this code with an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password…). You’ll need it every time you sign in.</p>
            {/* eslint-disable-next-line @next/next/no-img-element -- data: URL generated on the server */}
            <img src={step.qr} alt="QR code for your authenticator app" width={220} height={220} className="mx-auto rounded-xl border border-navy/10" />
            <p className="text-[0.8rem]">
              Can’t scan? Enter this key: <code className="break-all rounded bg-sand px-1.5 py-0.5 font-mono text-navy">{step.secret.match(/.{1,4}/g)?.join(" ")}</code>
            </p>
            <p>Then enter the 6-digit code the app shows.</p>
          </div>
        )}

        <label className="mt-6 block text-[0.9rem] font-semibold" htmlFor="staff-input">
          {codeStep ? "6-digit code" : "Work e-mail"}
        </label>
        <input
          id="staff-input"
          key={step.kind}
          autoFocus
          required
          value={value}
          onChange={(e) => setValue(e.target.value)}
          type={codeStep ? "text" : "email"}
          inputMode={codeStep ? "numeric" : "email"}
          autoComplete={codeStep ? "one-time-code" : "username"}
          pattern={codeStep ? "\\d{6}" : undefined}
          maxLength={codeStep ? 6 : 254}
          className="mt-1.5 min-h-12 w-full rounded-xl border border-navy/25 px-4 text-[1.05rem] tracking-wide outline-none focus:border-navy focus:ring-2 focus:ring-navy/15"
        />
        {error && (
          <p role="alert" className="mt-3 rounded-xl bg-[#fde0d8] px-4 py-2.5 text-[0.9rem] text-[#7a2a17]">
            {error}
          </p>
        )}
        <button type="submit" disabled={busy} className="mt-5 min-h-12 w-full rounded-xl bg-navy font-semibold text-white hover:bg-navy-soft disabled:opacity-60">
          {busy ? "Checking…" : step.kind === "email" ? "Send code" : step.kind === "enroll" ? "Turn on and sign in" : "Continue"}
        </button>
        {codeStep && (
          <button type="button" onClick={() => { setStep({ kind: "email" }); setValue(""); setError(null); setInfo(null); }} className="mt-3 w-full text-[0.9rem] font-semibold underline underline-offset-4">
            Start again
          </button>
        )}
        <p className="mt-6 text-[0.75rem] text-ink-muted">Sessions end after 30 minutes without activity and after 12 hours at most. Every action is recorded.</p>
      </form>
    </main>
  );
}
