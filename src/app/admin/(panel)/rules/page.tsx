import type { Metadata } from "next";
import { Suspense } from "react";
import { RulesEditor, TypeList } from "@/components/admin/rules-editor";
import { LinkButton, PageTitle } from "@/components/admin/ui";
import { getAdminViewer } from "@/server/auth/current-staff";
import { adminService } from "@/server/modules/admin";

export const metadata: Metadata = { title: "Checklist rules" };

type Search = Record<string, string | string[] | undefined>;

export default function RulesPage({ searchParams }: { searchParams: Promise<Search> }) {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-navy/[0.04]" />}>
      <Rules searchParams={searchParams} />
    </Suspense>
  );
}

async function Rules({ searchParams }: { searchParams: Promise<Search> }) {
  const viewer = await getAdminViewer();
  const sp = await searchParams;
  const isNew = sp.new === "1";
  const type = typeof sp.type === "string" && /^[0-9a-f-]{36}$/i.test(sp.type) ? sp.type : undefined;
  const data = await adminService().rules(viewer, type);

  return (
    <div className="mx-auto max-w-7xl">
      <PageTitle
        sub={`${data.types.length} document types · each rule decides when a document lands on a client’s checklist.`}
        actions={<LinkButton href="/rules?new=1">+ New document type</LinkButton>}
      >
        Checklist rules
      </PageTitle>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[21rem_minmax(0,1fr)]">
        <TypeList types={data.types} selectedId={isNew ? null : (data.selected?.id ?? null)} />
        <RulesEditor
          key={isNew ? "new" : data.selected?.id}
          selected={data.selected}
          cantons={data.cantons}
          recent={data.recent}
          situationCodes={data.situationCodes}
          isNew={isNew}
        />
      </div>
    </div>
  );
}
