import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { NewDossierForm } from "@/components/admin/forms";
import { PageTitle } from "@/components/admin/ui";
import { getAdminViewer } from "@/server/auth/current-staff";
import { adminService } from "@/server/modules/admin";

export const metadata: Metadata = { title: "New dossier" };

export default function NewDossierPage() {
  return (
    <div className="mx-auto max-w-7xl">
      <Link href="/dossiers" className="text-[0.9rem] font-semibold hover:underline">← Dossiers</Link>
      <div className="mt-3"><PageTitle sub="For an existing client and a tax year they don’t have a dossier for yet.">New dossier for a client</PageTitle></div>
      <Suspense fallback={<div className="h-80 max-w-2xl animate-pulse rounded-2xl bg-navy/[0.04]" />}>
        <Form />
      </Suspense>
    </div>
  );
}

async function Form() {
  const viewer = await getAdminViewer();
  const o = await adminService().newDossierOptions(viewer);
  return <NewDossierForm {...o} />;
}
