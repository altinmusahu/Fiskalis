"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/** Sidebar link that highlights itself on its own page. */
export function NavLink({ href, icon, label, badge }: { href: string; icon: ReactNode; label: string; badge?: ReactNode }) {
  const pathname = usePathname();
  const active = pathname === href || pathname.startsWith(`${href}/`);
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`flex shrink-0 items-center gap-3 rounded-xl px-4 py-3 text-[1rem] font-semibold transition ${
        active ? "bg-cream text-navy" : "text-cream hover:bg-white/10"
      }`}
    >
      <span className="h-5 w-5">{icon}</span>
      <span className="flex-1 whitespace-nowrap lg:whitespace-normal lg:leading-tight">{label}</span>
      {badge}
    </Link>
  );
}
