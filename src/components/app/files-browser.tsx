"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import type { AppDictionary } from "@/i18n/app/en";
import type { Locale } from "@/i18n/config";
import { fmt, relativeDay } from "@/i18n/format";
import { api, ApiError } from "./api";
import { FileIcon, FolderIcon, LockIcon, SearchIcon } from "./icons";
import { Badge, Button, Notice, TextInput } from "./ui";

export type FileDoc = {
  id: string;
  label: string;
  personName: string | null;
  status: "missing" | "sent" | "validated" | "redo" | "not_needed";
  createdAt: string;
  taxYear: number;
  pages: { fileId: string; name: string; mimeType: string; size: number }[];
};

const kb = (n: number) => (n > 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);

export function FilesBrowser({
  docs,
  t,
  locale,
  dossierHref,
}: {
  docs: FileDoc[];
  t: Pick<AppDictionary, "files" | "status" | "common">;
  locale: Locale;
  dossierHref: string;
}) {
  const router = useRouter();
  const f = t.files;
  const years = [...new Set(docs.map((d) => d.taxYear))].sort((a, b) => b - a);
  const [year, setYear] = useState(years[0]);
  const [query, setQuery] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const shown = useMemo(
    () =>
      docs.filter(
        (d) =>
          (query ? true : d.taxYear === year) &&
          (!query || `${d.label} ${d.personName ?? ""} ${d.pages.map((p) => p.name).join(" ")}`.toLowerCase().includes(query.toLowerCase())),
      ),
    [docs, year, query],
  );
  const selected = docs.find((d) => d.id === selectedId) ?? null;

  async function remove(doc: FileDoc) {
    if (!window.confirm(f.confirmDelete)) return;
    setBusy(true);
    setError(null);
    try {
      await api(`/api/me/documents/${doc.id}`, { method: "DELETE" });
      setSelectedId(null);
      router.refresh();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : t.common.error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-4xl font-bold tracking-tight">{f.title}</h1>
          <p className="mt-1 font-serif text-lg italic text-ink-muted">{f.subtitle}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <label className="relative block">
            <span className="sr-only">{f.search}</span>
            <SearchIcon className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <TextInput type="search" placeholder={f.search} value={query} onChange={(e) => setQuery(e.target.value)} className="pl-11 sm:w-64" />
          </label>
          <Link href={dossierHref} className="inline-flex min-h-12 items-center rounded-xl bg-navy px-5 font-semibold text-white hover:bg-navy-soft">
            {f.upload}
          </Link>
        </div>
      </div>

      {docs.length === 0 ? (
        <p className="rounded-3xl bg-white p-10 text-center text-ink-muted shadow-sm">{f.empty}</p>
      ) : (
        <div className="grid grid-cols-[minmax(0,1fr)] gap-5 xl:grid-cols-[13rem_minmax(0,1fr)] 2xl:grid-cols-[13rem_minmax(0,1fr)_19rem]">
          <nav className="flex flex-row gap-3 overflow-x-auto xl:flex-col">
            {years.map((y) => {
              const n = docs.filter((d) => d.taxYear === y).length;
              const active = y === year && !query;
              return (
                <button
                  key={y}
                  type="button"
                  onClick={() => { setYear(y); setQuery(""); }}
                  className={`flex min-w-48 items-start gap-3 rounded-2xl px-4 py-3 text-left ${active ? "bg-navy text-white" : "bg-white shadow-sm"}`}
                >
                  <FolderIcon className={`mt-0.5 h-5 w-5 ${active ? "text-orange" : ""}`} />
                  <span>
                    <span className="block font-semibold">{fmt(f.taxYear, { year: y })}</span>
                    <span className={`text-[0.8rem] ${active ? "text-white/75" : "text-ink-muted"}`}>{fmt(f.count, { n })}</span>
                  </span>
                </button>
              );
            })}
            <p className="hidden items-start gap-2 px-1 text-[0.8rem] text-ink-muted xl:flex">
              <LockIcon className="mt-0.5 h-4 w-4 shrink-0 text-green" />
              {f.secure}
            </p>
          </nav>

          <div className="overflow-x-auto rounded-3xl bg-white p-3 shadow-sm">
            <table className="w-full min-w-[34rem] text-left text-[0.95rem]">
              <thead className="text-[0.8rem] text-ink-muted">
                <tr>
                  <th className="px-3 py-3 font-semibold">{f.cols.name}</th>
                  <th className="px-3 py-3 font-semibold">{f.cols.for}</th>
                  <th className="px-3 py-3 font-semibold">{f.cols.pages}</th>
                  <th className="px-3 py-3 font-semibold">{f.cols.added}</th>
                  <th className="px-3 py-3 font-semibold">{f.cols.status}</th>
                </tr>
              </thead>
              <tbody>
                {shown.map((d) => (
                  <tr
                    key={d.id}
                    onClick={() => setSelectedId(d.id)}
                    className={`cursor-pointer border-t border-navy/5 ${selectedId === d.id ? "bg-sand" : "hover:bg-cream"}`}
                  >
                    <td className="px-3 py-3">
                      <button type="button" className="flex items-center gap-3 text-left font-semibold" onClick={() => setSelectedId(d.id)}>
                        <FileIcon className="h-6 w-6 shrink-0 text-orange-deep" />
                        {d.label}
                      </button>
                    </td>
                    <td className="px-3 py-3">{d.personName ?? t.common.household}</td>
                    <td className="px-3 py-3">{d.pages.length}</td>
                    <td className="px-3 py-3 whitespace-nowrap">{relativeDay(d.createdAt, locale, f.today, f.yesterday)}</td>
                    <td className="px-3 py-3"><Badge status={d.status}>{t.status[d.status]}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <aside className="rounded-3xl bg-white p-5 shadow-sm xl:col-start-2 2xl:col-start-auto">
            {!selected ? (
              <p className="py-10 text-center text-ink-muted">{f.selectHint}</p>
            ) : (
              <div className="flex flex-col gap-4">
                <a
                  href={`/api/me/files/${selected.pages[0].fileId}`}
                  target="_blank"
                  rel="noopener"
                  className="flex h-44 items-center justify-center rounded-2xl bg-sand"
                  aria-label={`${t.common.view}: ${selected.label}`}
                >
                  <span className="flex h-36 w-28 flex-col gap-2 bg-cream p-3 shadow-md">
                    {[0, 1, 2, 3].map((i) => <span key={i} className="h-1.5 rounded bg-navy/10" />)}
                  </span>
                </a>
                <div>
                  <h2 className="text-lg font-bold">{selected.label}</h2>
                  <p className="text-[0.85rem] text-ink-muted">
                    {fmt(f.pages, { n: selected.pages.length })} · {kb(selected.pages.reduce((s, p) => s + p.size, 0))} · {relativeDay(selected.createdAt, locale, f.today, f.yesterday)}
                  </p>
                  <div className="mt-2"><Badge status={selected.status}>{t.status[selected.status]}</Badge></div>
                </div>
                <ul className="flex flex-col gap-1.5 text-[0.9rem]">
                  {selected.pages.map((p, i) => (
                    <li key={p.fileId} className="flex items-center justify-between gap-2 rounded-xl bg-cream px-3 py-2">
                      <span className="truncate">{i + 1}. {p.name}</span>
                      <span className="flex shrink-0 gap-3 font-semibold">
                        <a className="underline" href={`/api/me/files/${p.fileId}`} target="_blank" rel="noopener">{t.common.view}</a>
                        <a className="underline" href={`/api/me/files/${p.fileId}?download=1`}>{t.common.download}</a>
                      </span>
                    </li>
                  ))}
                </ul>
                {error && <Notice>{error}</Notice>}
                {selected.status === "validated" ? (
                  <p className="text-[0.85rem] text-ink-muted">{f.validatedLocked}</p>
                ) : (
                  <>
                    <Link href={dossierHref} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-navy px-5 font-semibold text-white hover:bg-navy-soft">
                      {f.replace}
                    </Link>
                    <Button type="button" variant="danger" disabled={busy} onClick={() => void remove(selected)}>
                      {f.deleteFile}
                    </Button>
                  </>
                )}
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
