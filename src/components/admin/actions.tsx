"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, useTransition, type ReactNode } from "react";
import { api, ApiError } from "@/components/app/api";

export const btn = {
  primary: "bg-navy text-white hover:bg-navy-soft",
  orange: "bg-orange text-navy hover:brightness-105",
  yellow: "bg-yellow text-navy hover:brightness-105",
  green: "bg-green text-white hover:brightness-110",
  redSoft: "bg-[#fde0d8] text-orange-deep hover:brightness-95",
  outline: "border-2 border-navy/15 bg-white hover:border-navy/40",
  outlineStrong: "border-2 border-navy bg-white hover:bg-sand",
  link: "text-navy underline underline-offset-4 hover:opacity-70",
  danger: "text-orange-deep underline underline-offset-4 hover:opacity-70",
} as const;

export function errorText(err: unknown) {
  return err instanceof ApiError ? err.message : "Something went wrong. Try again.";
}

/**
 * Calls an admin API endpoint, then refreshes the page (or navigates).
 * `confirm` asks first; `typeToConfirm` makes the user type a word (deletions).
 */
export function ActionButton({
  path,
  method = "POST",
  json,
  label,
  busyLabel,
  variant = "primary",
  confirm,
  typeToConfirm,
  redirectTo,
  className = "",
  small = false,
}: {
  path: string;
  method?: "POST" | "PUT" | "PATCH" | "DELETE";
  json?: unknown;
  label: ReactNode;
  busyLabel?: string;
  variant?: keyof typeof btn;
  confirm?: string;
  typeToConfirm?: string;
  redirectTo?: string;
  className?: string;
  small?: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [, start] = useTransition();

  async function run() {
    if (typeToConfirm) {
      const typed = window.prompt(`${confirm ?? "Are you sure?"}\n\nType "${typeToConfirm}" to confirm.`);
      if (typed?.trim() !== typeToConfirm) return;
    } else if (confirm && !window.confirm(confirm)) return;
    setBusy(true);
    setError(null);
    try {
      await api(path, { method, json });
      start(() => {
        if (redirectTo) router.push(redirectTo);
        router.refresh();
      });
    } catch (err) {
      setError(errorText(err));
    }
    setBusy(false);
  }

  const size = variant === "link" || variant === "danger" ? "" : small ? "min-h-9 px-3 text-[0.85rem]" : "min-h-11 px-5 text-[0.95rem]";
  return (
    <span className="inline-flex flex-col gap-1">
      <button type="button" onClick={run} disabled={busy} className={`inline-flex items-center justify-center rounded-xl font-semibold transition disabled:opacity-50 ${size} ${btn[variant]} ${className}`}>
        {busy ? (busyLabel ?? "Working…") : label}
      </button>
      {error && <span role="alert" className="text-[0.8rem] font-medium text-orange-deep">{error}</span>}
    </span>
  );
}

export function AssignButton({ count }: { count: number }) {
  return (
    <ActionButton
      path="/api/admin/dossiers/assign"
      label={`Assign ${count} unassigned dossier${count === 1 ? "" : "s"}`}
      busyLabel="Assigning…"
      variant="orange"
      className="w-full"
      confirm={`Give ${count} unassigned dossier${count === 1 ? "" : "s"} to the advisors with the fewest open dossiers?`}
    />
  );
}

/** GET filter form that submits when a select changes (search submits on Enter). */
export function FilterForm({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLFormElement>(null);
  return (
    <form ref={ref} className={className} onChange={(e) => { if ((e.target as HTMLElement).tagName === "SELECT") ref.current?.requestSubmit(); }}>
      {children}
    </form>
  );
}
