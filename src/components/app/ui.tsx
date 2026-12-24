import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from "react";

/**
 * Building blocks of the signed-in app. Sized for the brief's accessibility
 * rules: large text, tall buttons and fields, strong contrast.
 */

export function Button({
  variant = "primary",
  className = "",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: "primary" | "secondary" | "ghost" | "danger" | "orange" }) {
  const styles = {
    primary: "bg-navy text-white hover:bg-navy-soft disabled:bg-navy/25 disabled:text-navy/60",
    orange: "bg-orange text-navy hover:brightness-105 disabled:bg-navy/15 disabled:text-navy/50",
    secondary: "border-2 border-navy bg-white text-navy hover:bg-sand disabled:opacity-50",
    ghost: "text-navy underline-offset-4 hover:underline disabled:opacity-50",
    danger: "text-orange-deep underline-offset-4 hover:underline disabled:opacity-50",
  }[variant];
  const size = variant === "ghost" || variant === "danger" ? "px-2 py-2" : "min-h-12 px-6 py-3";
  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-xl text-[1rem] font-semibold transition disabled:cursor-not-allowed ${size} ${styles} ${className}`}
    />
  );
}

export function Field({ label, hint, error, children, htmlFor }: { label: string; hint?: string; error?: string; children: ReactNode; htmlFor?: string }) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-[0.9rem] font-semibold">
        {label}
      </label>
      {children}
      {hint && !error && <p className="text-[0.8rem] text-ink-muted">{hint}</p>}
      {error && <p className="text-[0.85rem] font-medium text-orange-deep">{error}</p>}
    </div>
  );
}

export function TextInput({ className = "", ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={`min-h-12 w-full rounded-xl border border-navy/25 bg-white px-4 text-[1.05rem] outline-none transition placeholder:text-navy/35 focus:border-navy focus:ring-2 focus:ring-navy/15 ${className}`}
    />
  );
}

export function Select({ className = "", children, ...props }: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`min-h-12 w-full rounded-xl border border-navy/25 bg-white px-4 text-[1.05rem] outline-none focus:border-navy focus:ring-2 focus:ring-navy/15 ${className}`}
    >
      {children}
    </select>
  );
}

/** Big choice button (single or multiple choice). */
export function Choice({
  selected,
  onClick,
  title,
  hint,
  multi = false,
}: {
  selected: boolean;
  onClick: () => void;
  title: string;
  hint?: string;
  multi?: boolean;
}) {
  return (
    <button
      type="button"
      role={multi ? "checkbox" : "radio"}
      aria-checked={selected}
      onClick={onClick}
      className={`flex min-h-14 w-full flex-col justify-center rounded-2xl border px-5 py-3 text-left transition ${
        selected ? "border-navy bg-navy text-white" : "border-navy/20 bg-white hover:border-navy/50"
      }`}
    >
      <span className="font-semibold">
        {multi && <span aria-hidden="true" className="mr-2">{selected ? "✓" : "○"}</span>}
        {title}
      </span>
      {hint && <span className={`mt-0.5 text-[0.85rem] ${selected ? "text-white/75" : "text-ink-muted"}`}>{hint}</span>}
    </button>
  );
}

export function Card({ className = "", children }: { className?: string; children: ReactNode }) {
  return <section className={`rounded-3xl bg-white p-6 shadow-sm ${className}`}>{children}</section>;
}

const BADGE: Record<string, string> = {
  missing: "bg-sand text-navy",
  sent: "bg-[#e3e8f3] text-navy",
  validated: "bg-green-soft text-green",
  redo: "bg-[#fde0d8] text-orange-deep",
  draft: "bg-yellow/70 text-navy",
  submitted: "bg-[#e3e8f3] text-navy",
  in_progress: "bg-[#e3e8f3] text-navy",
  completed: "bg-green-soft text-green",
  cancelled: "bg-sand text-navy",
  signed: "bg-green-soft text-green",
  declined: "bg-[#fde0d8] text-orange-deep",
  expired: "bg-sand text-navy",
  paid: "bg-green-soft text-green",
  pending: "bg-yellow/70 text-navy",
  failed: "bg-[#fde0d8] text-orange-deep",
  partially_refunded: "bg-[#e3e8f3] text-navy",
  refunded: "bg-sand text-navy",
  disputed: "bg-[#fde0d8] text-orange-deep",
  charged_back: "bg-[#fde0d8] text-orange-deep",
};

export function Badge({ status, children }: { status: string; children: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-[0.75rem] font-semibold ${BADGE[status] ?? "bg-sand"}`}>
      {children}
    </span>
  );
}

/** Message shown when "Continue" is blocked: says exactly what's missing (brief §1). */
export function Notice({ tone = "error", children }: { tone?: "error" | "info" | "success"; children: ReactNode }) {
  const styles = {
    error: "bg-[#fde0d8] text-[#7a2a17]",
    info: "bg-[#dbe9f7] text-navy",
    success: "bg-green-soft text-green",
  }[tone];
  return (
    <p role={tone === "error" ? "alert" : "status"} className={`rounded-xl px-4 py-3 text-[0.95rem] ${styles}`}>
      {children}
    </p>
  );
}

export function Initials({ name, size = 40, tone = "orange" }: { name: string; size?: number; tone?: "orange" | "sand" | "yellow" }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
  const bg = { orange: "bg-orange", sand: "bg-[#e3e8f3]", yellow: "bg-yellow" }[tone];
  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-navy ${bg}`}
      style={{ width: size, height: size, fontSize: size * 0.36 }}
    >
      {letters || "?"}
    </span>
  );
}

export function Skeleton({ className = "" }: { className?: string }) {
  return <div aria-hidden="true" className={`animate-pulse rounded-2xl bg-navy/[0.06] ${className}`} />;
}
