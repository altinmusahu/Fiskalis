"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { LOCALE_NAMES, LOCALES, localizedPath, type Locale } from "@/i18n/config";
import { api, ApiError } from "./api";
import { Button, Notice, TextInput } from "./ui";

export function SignOutButton({ label, locale }: { label: string; locale: Locale }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <Button
      type="button"
      variant="secondary"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await api("/api/auth/logout", { method: "POST" }).catch(() => {});
        router.replace(localizedPath(locale, "/login"));
        router.refresh();
      }}
    >
      {label}
    </Button>
  );
}

/** Optional contact number (not used for sign-in). */
export function PhoneEditor({ phone, t }: { phone: string | null; t: { add: string; change: string; save: string; cancel: string; error: string; hint: string; invalid: string } }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(phone ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  if (!editing) {
    return (
      <div className="flex items-center justify-between gap-3">
        <span className={phone ? "text-lg font-semibold" : "text-ink-muted"}>{phone ?? t.hint}</span>
        <Button type="button" variant="ghost" className="font-semibold underline" onClick={() => setEditing(true)}>
          {phone ? t.change : t.add}
        </Button>
      </div>
    );
  }
  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        setBusy(true);
        setError(null);
        try {
          await api("/api/me/profile", { method: "PATCH", json: { phone: value } });
          setEditing(false);
          router.refresh();
        } catch (err) {
          setError(err instanceof ApiError && err.status === 400 ? t.invalid : t.error);
        } finally {
          setBusy(false);
        }
      }}
    >
      <div className="flex gap-2">
        <span className="flex min-h-12 items-center rounded-xl border border-navy/25 bg-white px-3 font-semibold">+41</span>
        <TextInput type="tel" inputMode="tel" autoComplete="tel-national" placeholder="79 123 45 67" value={value.replace(/^\+41\s?/, "")} onChange={(e) => setValue(e.target.value)} autoFocus />
      </div>
      {error && <Notice>{error}</Notice>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => setEditing(false)}>{t.cancel}</Button>
        <Button type="submit" disabled={busy}>{t.save}</Button>
      </div>
    </form>
  );
}

/** Saves the language on the account (SMS, advisor messages) and switches the site to it. */
export function LanguagePicker({ current }: { current: Locale }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <div role="radiogroup" className="grid grid-cols-2 gap-1 rounded-2xl bg-sand p-1">
      {LOCALES.map((l) => (
        <button
          key={l}
          type="button"
          role="radio"
          aria-checked={l === current}
          lang={l}
          disabled={busy}
          onClick={async () => {
            if (l === current) return;
            setBusy(true);
            await api("/api/me/profile", { method: "PATCH", json: { language: l } }).catch(() => {});
            router.replace(localizedPath(l, "/account"));
            router.refresh();
          }}
          className={`min-h-11 rounded-xl px-3 text-[0.95rem] font-semibold ${l === current ? "bg-white shadow-sm" : "text-ink-muted hover:text-navy"}`}
        >
          {LOCALE_NAMES[l]}
        </button>
      ))}
    </div>
  );
}

export function SmsToggle({ on, label }: { on: boolean; label: string }) {
  const [checked, setChecked] = useState(on);
  return (
    <input
      type="checkbox"
      aria-label={label}
      className="h-6 w-6 shrink-0 accent-green"
      checked={checked}
      onChange={async (e) => {
        const next = e.target.checked;
        setChecked(next);
        try {
          await api("/api/me/preferences", { method: "PUT", json: { smsReminders: next } });
        } catch {
          setChecked(!next);
        }
      }}
    />
  );
}

export function RevokeSessionButton({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await api(`/api/me/sessions/${id}`, { method: "DELETE" }).catch(() => {});
        router.refresh();
      }}
      className="rounded-xl bg-sand px-4 py-2 text-[0.9rem] font-semibold hover:bg-[#ece2d1] disabled:opacity-50"
    >
      {label}
    </button>
  );
}
