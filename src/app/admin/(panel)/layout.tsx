import Link from "next/link";
import { cookies } from "next/headers";
import { Suspense, type ReactNode } from "react";
import { CancelIcon, CashIcon, FolderIcon, GridIcon, ListIcon, ShieldIcon, UsersIcon } from "@/components/admin/icons";
import { AdminNavLink, SignOutButton, ViewToggle } from "@/components/admin/shell";
import { Initials } from "@/components/admin/ui";
import { Logo } from "@/components/home/ui";
import { getViewer, requireStaff } from "@/server/auth/current-staff";
import { STAFF_VIEW_COOKIE } from "@/server/auth/staff-route";
import { adminService } from "@/server/modules/admin";

/** Signed-in admin panel: sidebar + page. Everything that needs the session streams in. */
export default function PanelLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="flex shrink-0 flex-col border-b border-navy/10 bg-white lg:sticky lg:top-0 lg:h-screen lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2 px-5 pb-4 pt-5">
          <Link href="/" aria-label="Dashboard"><Logo /></Link>
          <span className="rounded-md bg-[#e3e8f3] px-2 py-0.5 text-[0.7rem] font-semibold">Staff</span>
        </div>
        <Suspense fallback={<div className="mx-4 h-64 animate-pulse rounded-2xl bg-navy/[0.04]" />}>
          <Sidebar />
        </Suspense>
      </aside>
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 lg:px-9 lg:py-8">{children}</main>
    </div>
  );
}

async function Sidebar() {
  const staff = await requireStaff();
  const viewer = await getViewer();
  const badges = await adminService().sidebarBadges(viewer);
  const isAdmin = staff.role === "admin";
  const view = (await cookies()).get(STAFF_VIEW_COOKIE)?.value === "advisor" ? "advisor" : "admin";
  const count = (n: number, title: string) => (n > 0 ? <span title={title} className="rounded-full bg-orange px-2 text-[0.75rem] font-bold text-navy">{n}</span> : undefined);
  const label = (t: string) => <p className="px-3.5 pb-1 pt-4 text-[0.7rem] font-bold uppercase tracking-wider text-ink-muted">{t}</p>;

  return (
    <>
      <nav className="flex flex-1 flex-col gap-0.5 overflow-y-auto px-3 pb-3">
        {label("Work")}
        <AdminNavLink href="/" icon={<GridIcon />} label="Dashboard" />
        <AdminNavLink
          href="/dossiers"
          icon={<FolderIcon />}
          label="Dossiers"
          badge={count(badges.submitted, "Submitted, waiting for you")}
        />
        <AdminNavLink href="/cancellations" icon={<CancelIcon />} label="Cancellations" badge={count(badges.cancellations, "Requests to decide")} />
        {isAdmin && (
          <>
            {label("Admin")}
            <AdminNavLink href="/clients" icon={<UsersIcon />} label="Clients & staff" />
            <AdminNavLink href="/rules" icon={<ListIcon />} label="Checklist rules" />
            <AdminNavLink href="/pricing" icon={<CashIcon />} label="Pricing & payments" badge={count(badges.payments, "Payments that need attention")} />
            <AdminNavLink href="/audit" icon={<ShieldIcon />} label="Audit & security" />
          </>
        )}
      </nav>
      <div className="flex flex-col gap-2 p-3">
        {isAdmin && <ViewToggle view={view} />}
        <div className="flex items-center gap-3 rounded-xl bg-[#f7f3ec] p-3">
          <Initials name={staff.name ?? staff.email ?? "?"} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[0.9rem] font-semibold">{staff.name ?? staff.email}</p>
            <p className="text-[0.75rem] capitalize text-ink-muted">{staff.role}</p>
          </div>
          <SignOutButton />
        </div>
      </div>
    </>
  );
}
