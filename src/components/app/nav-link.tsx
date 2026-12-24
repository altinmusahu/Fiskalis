"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";

type Props = { href: string; icon: ReactNode; label: string; badge?: ReactNode };

/** Sidebar link that highlights itself on its own page. */
export function NavLink(props: Props) {
  // On pages with an id in the URL, the path isn't known at build time:
  // the prerendered shell then shows the link without its highlight.
  return (
    <Suspense fallback={<NavItem {...props} active={false} />}>
      <CurrentNavItem {...props} />
    </Suspense>
  );
}

function CurrentNavItem(props: Props) {
  const pathname = usePathname();
  return <NavItem {...props} active={pathname === props.href || pathname.startsWith(`${props.href}/`)} />;
}

function NavItem({ href, icon, label, badge, active }: Props & { active: boolean }) {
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
