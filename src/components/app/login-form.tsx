"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { localizedPath, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import type { AppDictionary } from "@/i18n/app/en";
import { api, ApiError } from "./api";
import { Button, Field, Notice, TextInput } from "./ui";

type T = AppDictionary["auth"];

const looksLikeEmail = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v.trim());

/** Sign in or sign up: e-mail address → 6-digit code sent by e-mail. */
export function LoginForm({ t, locale }: { t: T; locale: Locale }) {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "code">("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const id = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(id);
  }, [resendIn]);

  const normalized = email.trim().toLowerCase();

  function explain(e: unknown) {
    if (!(e instanceof ApiError)) return t.unavailable;
    const d = e.details ?? {};
    const reason = d.reason as string | undefined;
    if (reason === "wrong_code") return fmt(t.wrongCode, { n: Number(d.attemptsLeft ?? 0) });
    if (reason === "expired") return t.expired;
    if (reason === "locked") return fmt(t.locked, { min: Math.ceil(Number(d.retryAfterSeconds ?? 900) / 60) });
    if (reason === "resend_too_soon") return fmt(t.tooSoon, { s: Number(d.retryAfterSeconds ?? 30) });
    if (e.status === 429) return t.tooMany;
    if (e.status === 503) return t.unavailable;
    if (e.status === 400 && step === "email") return t.emailInvalid;
    return e.message;
  }

  async function sendCode() {
    if (!looksLikeEmail(normalized)) return setError(t.emailInvalid);
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ resendAfterSeconds: number }>("/api/auth/otp", {
        method: "POST",
        json: { email: normalized, language: locale },
      });
      setResendIn(res.resendAfterSeconds);
      setStep("code");
      setCode("");
    } catch (e) {
      setError(explain(e));
    } finally {
      setBusy(false);
    }
  }

  async function verify(value = code) {
    if (value.length !== 6) return setError(t.codeMissing);
    setBusy(true);
    setError(null);
    try {
      const res = await api<{ next: string }>("/api/auth/verify", {
        method: "POST",
        json: { email: normalized, code: value, language: locale },
      });
      router.replace(localizedPath(locale, res.next));
      router.refresh();
    } catch (e) {
      setError(explain(e));
      setBusy(false);
    }
  }

  if (step === "email") {
    return (
      <form
        className="flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          void sendCode();
        }}
      >
        <Field label={t.emailLabel} htmlFor="email">
          <TextInput
            id="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            autoCapitalize="none"
            spellCheck={false}
            placeholder={t.emailPlaceholder}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="min-h-14 text-[1.1rem]"
            autoFocus
          />
        </Field>
        {error && <Notice>{error}</Notice>}
        <Button type="submit" className="min-h-14" disabled={busy}>
          {t.sendCode}
        </Button>
      </form>
    );
  }

  return (
    <form
      className="flex flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        void verify();
      }}
    >
      <div>
        <h2 className="text-2xl font-bold">{t.codeTitle}</h2>
        <p className="mt-1 text-ink-muted">{fmt(t.codeIntro, { email: normalized })}</p>
      </div>
      <Field label={t.codeLabel} htmlFor="code">
        <TextInput
          id="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={7}
          value={code}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "").slice(0, 6);
            setCode(v);
            if (v.length === 6) void verify(v);
          }}
          className="min-h-16 text-center text-3xl font-bold tracking-[0.5em]"
          autoFocus
        />
      </Field>
      {error && <Notice>{error}</Notice>}
      <Button type="submit" className="min-h-14" disabled={busy}>
        {t.verify}
      </Button>
      <div className="flex flex-col items-center gap-1 text-[0.95rem]">
        {resendIn > 0 ? (
          <p className="py-2 text-ink-muted">{fmt(t.resendIn, { s: resendIn })}</p>
        ) : (
          <Button type="button" variant="ghost" disabled={busy} onClick={() => void sendCode()}>
            {t.resend}
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          onClick={() => {
            setStep("email");
            setError(null);
          }}
        >
          {t.changeEmail}
        </Button>
      </div>
    </form>
  );
}
