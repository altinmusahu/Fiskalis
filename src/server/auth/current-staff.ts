import "server-only";
import { cookies, headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { edgeClientIp, isAdminHost, isAllowedAdminIp } from "@/lib/admin-host";
import type { Viewer } from "@/server/modules/admin/admin.service";
import { getSessionUser, STAFF_COOKIE } from "./session";
import { isStaffRole } from "./staff-auth";
import { STAFF_VIEW_COOKIE, toViewer, type StaffUser } from "./staff-route";

/**
 * Admin panel pages (Server Components). Defence in depth: the proxy only
 * routes the admin host here, and every page checks the host again.
 */
export const assertAdminHost = cache(async () => {
  await connection();
  const h = await headers();
  if (!isAdminHost(h.get("host")) || !isAllowedAdminIp(h)) notFound();
  return { ip: edgeClientIp(h) };
});

export const getStaff = cache(async (): Promise<StaffUser | null> => {
  await assertAdminHost();
  const user = await getSessionUser((await cookies()).get(STAFF_COOKIE)?.value, "staff");
  return user && isStaffRole(user.role) ? (user as StaffUser) : null;
});

/** Signed-in staff member, or a redirect to the sign-in page. */
export async function requireStaff(): Promise<StaffUser> {
  const staff = await getStaff();
  if (!staff) redirect("/login");
  return staff;
}

/** Admin-only pages: advisors get a 404. */
export async function requireAdmin(): Promise<StaffUser> {
  const staff = await requireStaff();
  if (staff.role !== "admin") notFound();
  return staff;
}

/** Who is looking and with which scope: advisors (and admins in advisor view) only see their own dossiers. */
export const getViewer = cache(async (): Promise<Viewer> => {
  const staff = await requireStaff();
  const { ip } = await assertAdminHost();
  return toViewer(staff, ip, (await cookies()).get(STAFF_VIEW_COOKIE)?.value);
});

/** Same check for admin-only pages, returning the viewer. */
export async function getAdminViewer(): Promise<Viewer> {
  await requireAdmin();
  return getViewer();
}
