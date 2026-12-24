import Link from "next/link";
import type { ReactNode } from "react";
import { STATUS_LABEL } from "./format";

/** Building blocks of the admin panel (server-safe). */

const PILL: Record<string, string> = {
  draft: "bg-[#fff1cf] text-[#7a5a00]",
  submitted: "bg-[#fde0d8] text-orange-deep",
  in_progress: "bg-[#e3e8f3] text-navy",
  completed: "bg-green-soft text-green",
  cancelled: "bg-[#ece7df] text-ink-muted",
  missing: "bg-[#fff1cf] text-[#7a5a00]",
  sent: "bg-[#e3e8f3] text-navy",
  validated: "bg-green-soft text-green",
  redo: "bg-[#fde0d8] text-orange-deep",
  not_needed: "bg-[#ece7df] text-ink-muted",
  signed: "bg-green-soft text-green",
  declined: "bg-[#fde0d8] text-orange-deep",
  expired: "bg-[#fde0d8] text-orange-deep",
  pending: "bg-[#fff1cf] text-[#7a5a00]",
  paid: "bg-green-soft text-green",
  failed: "bg-[#fde0d8] text-orange-deep",
  refunded: "bg-[#ece7df] text-ink-muted",
  partially_refunded: "bg-[#e3e8f3] text-navy",
  disputed: "bg-[#fde0d8] text-orange-deep",
  charged_back: "bg-[#fde0d8] text-orange-deep",
  requested: "bg-[#fde0d8] text-orange-deep",
  approved: "bg-green-soft text-green",
  withdrawn: "bg-[#ece7df] text-ink-muted",
  succeeded: "bg-green-soft text-green",
};

export function Pill({ status, children }: { status: string; children?: ReactNode }) {
  return (
    <span className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.75rem] font-semibold ${PILL[status] ?? "bg-sand text-navy"}`}>
      {children ?? STATUS_LABEL[status] ?? status}
    </span>
  );
}

/** Virus scan state of an upload. No scanner connected yet = "Not scanned". */
export function ScanPill({ status }: { status: string | null }) {
  const map: Record<string, [string, string]> = {
    clean: ["Clean", "bg-green-soft text-green"],
    pending: ["Not scanned", "bg-[#fff1cf] text-[#7a5a00]"],
    infected: ["Blocked", "bg-[#fde0d8] text-orange-deep"],
    failed: ["Blocked", "bg-[#fde0d8] text-orange-deep"],
  };
  const [label, cls] = map[status ?? "pending"] ?? map.pending;
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-[0.75rem] font-semibold ${cls}`}>{label}</span>;
}

export function Panel({ title, aside, children, className = "" }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-2xl bg-white p-5 shadow-sm ${className}`}>
      {(title || aside) && (
        <div className="mb-3 flex items-baseline justify-between gap-3">
          {title && <h2 className="text-[1.05rem] font-bold">{title}</h2>}
          {aside && <div className="text-[0.8rem] text-ink-muted">{aside}</div>}
        </div>
      )}
      {children}
    </section>
  );
}

export function PageTitle({ children, actions, sub }: { children: ReactNode; actions?: ReactNode; sub?: ReactNode }) {
  return (
    <header className="mb-6 flex flex-wrap items-start justify-between gap-4">
      <div>
        <h1 className="text-[2.2rem] font-bold leading-tight tracking-tight">{children}</h1>
        {sub && <p className="mt-1 text-[0.95rem] text-ink-muted">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-3">{actions}</div>}
    </header>
  );
}

/** Link tabs ("pill" segmented control). */
export function Tabs({ items, active }: { items: { key: string; label: ReactNode; href: string }[]; active: string }) {
  return (
    <nav className="inline-flex flex-wrap gap-1 rounded-2xl bg-white p-1.5 shadow-sm">
      {items.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === active ? "page" : undefined}
          className={`rounded-xl px-4 py-2 text-[0.9rem] font-semibold transition ${t.key === active ? "bg-navy text-white" : "hover:bg-sand"}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

/** Underlined tabs (dossier page). */
export function LineTabs({ items, active }: { items: { key: string; label: ReactNode; href: string }[]; active: string }) {
  return (
    <nav className="flex gap-6 overflow-x-auto border-b border-navy/10 px-1">
      {items.map((t) => (
        <Link
          key={t.key}
          href={t.href}
          aria-current={t.key === active ? "page" : undefined}
          className={`-mb-px whitespace-nowrap border-b-[3px] px-1 py-3 text-[0.95rem] font-semibold ${t.key === active ? "border-orange" : "border-transparent text-ink-muted hover:text-navy"}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function LinkButton({ href, children, variant = "primary", download = false }: { href: string; children: ReactNode; variant?: "primary" | "secondary"; download?: boolean }) {
  const cls = variant === "primary" ? "bg-navy text-white hover:bg-navy-soft" : "border-2 border-navy bg-white hover:bg-sand";
  // Downloads (CSV, JSON) are plain links so the browser saves the file.
  return download ? (
    <a href={href} className={`inline-flex min-h-11 items-center rounded-xl px-5 text-[0.95rem] font-semibold ${cls}`}>{children}</a>
  ) : (
    <Link href={href} className={`inline-flex min-h-11 items-center rounded-xl px-5 text-[0.95rem] font-semibold ${cls}`}>{children}</Link>
  );
}

export function Progress({ done, total }: { done: number; total: number }) {
  const pct = total ? Math.round((done / total) * 100) : 0;
  return (
    <span className="flex items-center gap-2">
      <span className="h-1.5 w-24 overflow-hidden rounded-full bg-[#ece7df]">
        <span className={`block h-full rounded-full ${pct === 100 ? "bg-green" : "bg-orange"}`} style={{ width: `${pct}%` }} />
      </span>
      <span className="text-[0.8rem] tabular-nums text-ink-muted">
        {done} / {total}
      </span>
    </span>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <p className="rounded-xl bg-[#f7f3ec] px-4 py-6 text-center text-[0.9rem] text-ink-muted">{children}</p>;
}

export function Initials({ name, tone = "navy", size = 36 }: { name: string; tone?: "navy" | "orange" | "yellow" | "sand"; size?: number }) {
  const letters = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((p) => p[0]?.toUpperCase()).join("");
  const bg = { navy: "bg-navy text-white", orange: "bg-orange text-navy", yellow: "bg-yellow text-navy", sand: "bg-[#e3e8f3] text-navy" }[tone];
  return (
    <span aria-hidden="true" className={`inline-flex shrink-0 items-center justify-center rounded-full font-semibold ${bg}`} style={{ width: size, height: size, fontSize: size * 0.34 }}>
      {letters || "?"}
    </span>
  );
}

export const toneFor = (seed: string): "orange" | "yellow" | "sand" => (["orange", "yellow", "sand"] as const)[[...seed].reduce((a, c) => a + c.charCodeAt(0), 0) % 3];

export const th = "px-3 py-2.5 text-left text-[0.78rem] font-semibold text-ink-muted";
export const td = "px-3 py-3 align-middle";
