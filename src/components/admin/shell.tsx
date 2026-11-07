"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useTransition, type ReactNode } from "react";
import { api } from "@/components/app/api";

/** Sidebar link that highlights itself on its own section. */
export function AdminNavLink({ href, icon, label, badge }: { href: string; icon: ReactNode; label: string; badge?: ReactNode }) {
  const pathname = usePathname();
  const active = href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[0.95rem] font-semibold transition ${active ? "bg-navy text-white" : "hover:bg-sand"}`}
    >
      <span className="h-5 w-5 shrink-0">{icon}</span>
      <span className="flex-1">{label}</span>
      {badge}
    </Link>
  );
}

/** Admins: switch between the full panel and their own dossiers only. */
export function ViewToggle({ view }: { view: "admin" | "advisor" }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [current, setCurrent] = useState(view);
  async function choose(v: "admin" | "advisor") {
    if (v === current) return;
    setCurrent(v);
    await api("/api/admin/view", { method: "PUT", json: { view: v } });
    start(() => router.refresh());
  }
  return (
    <div className={`grid grid-cols-2 gap-1 rounded-xl bg-[#f1ebe2] p-1 text-[0.8rem] font-semibold ${pending ? "opacity-60" : ""}`}>
      {(["admin", "advisor"] as const).map((v) => (
        <button key={v} type="button" onClick={() => choose(v)} aria-pressed={current === v} className={`rounded-lg px-2 py-1.5 ${current === v ? "bg-white shadow-sm" : "text-ink-muted"}`}>
          {v === "admin" ? "Admin view" : "Advisor view"}
        </button>
      ))}
    </div>
  );
}

export function SignOutButton() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        await api("/api/admin/auth/logout", { method: "POST" }).catch(() => {});
        router.replace("/login");
        router.refresh();
      }}
      className="text-[0.8rem] font-semibold text-ink-muted underline underline-offset-4 hover:text-navy"
    >
      Sign out
    </button>
  );
}
