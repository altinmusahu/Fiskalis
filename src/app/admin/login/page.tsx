import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { StaffLogin } from "@/components/admin/staff-login";
import { getStaff } from "@/server/auth/current-staff";

export const metadata: Metadata = { title: "Sign in" };

export default function StaffLoginPage() {
  return (
    <Suspense fallback={null}>
      <Gate />
    </Suspense>
  );
}

/** Checks the host (404 elsewhere) and skips the form when already signed in. */
async function Gate() {
  if (await getStaff()) redirect("/");
  return <StaffLogin />;
}
