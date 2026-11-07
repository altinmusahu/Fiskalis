"use client";

import { useRouter } from "next/navigation";
import { useRef, useState, type DragEvent } from "react";
import type { AppDictionary } from "@/i18n/app/en";
import { fmt } from "@/i18n/format";
import { api, ApiError } from "./api";
import { CheckIcon, PlusIcon, RedoIcon, UploadIcon } from "./icons";
import { Badge, Button, Notice, Select } from "./ui";

export type ChecklistItem = {
  id: string;
  label: string;
  status: "missing" | "sent" | "validated" | "redo";
  advisorNote: string | null;
  documentCount: number;
  person: { id: string; firstName: string; relationship: string } | null;
};

type Tab = "todo" | "received" | "all";
const RECEIVED = ["sent", "validated"];
const ACCEPT = ".pdf,.jpg,.jpeg,.png,.heic,.heif,application/pdf,image/jpeg,image/png,image/heic,image/heif";

async function uploadFiles(checklistItemId: string, files: File[]) {
  const form = new FormData();
  form.set("checklistItemId", checklistItemId);
  for (const f of files) form.append("files", f);
  return api("/api/me/documents", { method: "POST", body: form });
}

export function Checklist({
  items,
  t,
  maxMb,
  editable,
}: {
  items: ChecklistItem[];
  t: Pick<AppDictionary, "dossier" | "status" | "common">;
  maxMb: number;
  editable: boolean;
}) {
  const router = useRouter();
  const d = t.dossier;
  const [tab, setTab] = useState<Tab>(items.some((i) => !RECEIVED.includes(i.status)) ? "todo" : "all");
  const [busyItem, setBusyItem] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [dropped, setDropped] = useState<File[] | null>(null);
  const [target, setTarget] = useState("");
  const [dragging, setDragging] = useState(false);
  const browseRef = useRef<HTMLInputElement>(null);

  const todo = items.filter((i) => !RECEIVED.includes(i.status));
  const received = items.filter((i) => RECEIVED.includes(i.status));
  const shown = tab === "todo" ? todo : tab === "received" ? received : items;

  // Group: each person, then the whole household
  const groups = new Map<string, { title: string; items: ChecklistItem[] }>();
  for (const i of shown) {
    const key = i.person?.id ?? "household";
    if (!groups.has(key)) groups.set(key, { title: i.person?.firstName ?? t.common.household, items: [] });
    groups.get(key)!.items.push(i);
  }

  async function send(itemId: string, files: File[]) {
    setBusyItem(itemId);
    setMessage(null);
    try {
      await uploadFiles(itemId, files);
      setMessage({ tone: "success", text: d.uploaded });
      setDropped(null);
      setTarget("");
      router.refresh();
    } catch (e) {
      setMessage({ tone: "error", text: e instanceof ApiError && e.status < 500 ? e.message : t.common.error });
    } finally {
      setBusyItem(null);
    }
  }

  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDragging(false);
    const files = Array.from(e.dataTransfer.files);
    if (files.length) {
      setDropped(files);
      setTarget(todo[0]?.id ?? "");
    }
  }

  return (
    <section className="min-w-0 rounded-3xl bg-white p-4 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-2xl font-bold">{d.checklist}</h2>
        <div role="tablist" className="flex max-w-full overflow-x-auto rounded-xl bg-sand p-1 text-[0.85rem] font-semibold">
          {(["todo", "received", "all"] as Tab[]).map((k) => (
            <button
              key={k}
              role="tab"
              type="button"
              aria-selected={tab === k}
              onClick={() => setTab(k)}
              className={`shrink-0 whitespace-nowrap rounded-lg px-3 py-2 ${tab === k ? "bg-white shadow-sm" : "text-ink-muted"}`}
            >
              {d.tabs[k]} · {k === "todo" ? todo.length : k === "received" ? received.length : items.length}
            </button>
          ))}
        </div>
      </div>

      {editable && (
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
          onDragLeave={() => setDragging(false)}
          onDrop={onDrop}
          className={`mt-5 flex flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${dragging ? "border-navy bg-[#eef1f8]" : "border-yellow/70 bg-cream"}`}
        >
          <p className="flex items-center gap-3 font-semibold">
            <UploadIcon className="h-6 w-6" />
            <span>
              {d.drop} {d.or}{" "}
              <button type="button" onClick={() => browseRef.current?.click()} className="underline underline-offset-4">
                {d.browse}
              </button>
            </span>
          </p>
          <p className="text-[0.8rem] text-ink-muted">{fmt(d.dropHint, { mb: maxMb })}</p>
          <input
            ref={browseRef}
            type="file"
            multiple
            accept={ACCEPT}
            className="sr-only"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (files.length) {
                setDropped(files);
                setTarget(todo[0]?.id ?? "");
              }
            }}
          />
        </div>
      )}

      {dropped && (
        <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-navy/15 p-4">
          <label htmlFor="pick-item" className="font-semibold">{d.pickItem}</label>
          <p className="text-[0.85rem] text-ink-muted">{fmt(d.pickItemHint, { n: dropped.length })}</p>
          <Select id="pick-item" value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">—</option>
            {items.filter((i) => i.status !== "validated").map((i) => (
              <option key={i.id} value={i.id}>
                {i.label}{i.person && !i.label.includes(i.person.firstName) ? ` — ${i.person.firstName}` : ""}
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setDropped(null)}>{t.common.cancel}</Button>
            <Button type="button" disabled={!target || busyItem !== null} onClick={() => void send(target, dropped)}>
              {busyItem ? d.uploading : d.uploadTo}
            </Button>
          </div>
        </div>
      )}

      {message && <div className="mt-4"><Notice tone={message.tone}>{message.text}</Notice></div>}

      <div className="mt-5 flex flex-col gap-5">
        {shown.length === 0 && <p className="py-6 text-center text-ink-muted">{tab === "todo" ? d.nothingTodo : d.nothingHere}</p>}
        {[...groups.entries()].map(([key, g]) => (
          <div key={key}>
            <h3 className="mb-2 text-[0.75rem] font-semibold uppercase tracking-wider text-ink-muted">{g.title}</h3>
            <ul className="flex flex-col gap-2">
              {g.items.map((i) => (
                <ItemRow key={i.id} item={i} t={t} busy={busyItem === i.id} editable={editable} onFiles={(f) => void send(i.id, f)} />
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}

function ItemRow({
  item,
  t,
  busy,
  editable,
  onFiles,
}: {
  item: ChecklistItem;
  t: Pick<AppDictionary, "dossier" | "status" | "common">;
  busy: boolean;
  editable: boolean;
  onFiles: (files: File[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const redo = item.status === "redo";
  const done = RECEIVED.includes(item.status);
  const uploaded = item.documentCount > 0;
  const sub = item.advisorNote
    ? fmt(t.dossier.redoNote, { note: item.advisorNote })
    : item.documentCount > 0
      ? fmt(t.dossier.files, { n: item.documentCount })
      : null;

  return (
    <li className={`flex flex-wrap items-center gap-3 rounded-2xl border px-3 py-3 sm:flex-nowrap sm:px-4 ${redo ? "border-[#f5c8bb] bg-[#fde0d8]/70" : "border-navy/10 bg-white"}`}>
      <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${done ? "bg-green-soft text-green" : redo ? "bg-white text-orange-deep" : "bg-yellow/30 text-navy"}`}>
        {done ? <CheckIcon className="h-4 w-4" /> : redo ? <RedoIcon className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
      </span>
      <div className="min-w-0 flex-1 basis-[calc(100%-3.5rem)] sm:basis-auto">
        <p className="font-semibold leading-snug">{item.label}</p>
        {sub && <p className="mt-0.5 text-[0.85rem] text-ink-muted">{sub}</p>}
      </div>
      <span className="ml-12 flex items-center gap-2 sm:ml-0">
      <Badge status={item.status}>{t.status[item.status]}</Badge>
      {editable && item.status !== "validated" && (
        <>
          {/* Once something was sent, the button offers to send it again (e.g. a better photo). */}
          <Button
            type="button"
            variant={uploaded ? "secondary" : "primary"}
            className="min-h-2 px-2I  text-[0.9rem]"
            disabled={busy}
            onClick={() => inputRef.current?.click()}
          >
            {busy ? t.dossier.uploading : uploaded ? t.common.reupload : t.common.upload}
          </Button>
          <input
            ref={inputRef}
            type="file"
            multiple
            accept={ACCEPT}
            className="sr-only"
            aria-label={`${uploaded ? t.common.reupload : t.common.upload}: ${item.label}`}
            onChange={(e) => {
              const files = Array.from(e.target.files ?? []);
              e.target.value = "";
              if (files.length) onFiles(files);
            }}
          />
        </>
      )}
      </span>
    </li>
  );
}

/** "Ready to hand over?" card with the submit button. */
export function SubmitCard({
  t,
  done,
  total,
  status,
  submittedAt,
  advisorName,
}: {
  t: AppDictionary["dossier"];
  done: number;
  total: number;
  status: string;
  submittedAt: string | null;
  advisorName: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const ready = total > 0 && done === total;

  if (status !== "draft") {
    return (
      <section className="rounded-3xl bg-white p-5 shadow-sm">
        <h2 className="font-bold">{t.readyTitle}</h2>
        <p className="mt-2 text-[0.9rem] text-ink-muted">{fmt(t.submitted, { date: submittedAt ?? "" })}</p>
      </section>
    );
  }

  return (
    <section className="rounded-3xl bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-bold">{t.readyTitle}</h2>
        <span className="text-[0.85rem] text-ink-muted">{fmt(t.readyCount, { done, total })}</span>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-sand">
        <div className="h-full rounded-full bg-green transition-all" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
      </div>
      {error && <div className="mt-3"><Notice>{error}</Notice></div>}
      <Button
        type="button"
        variant={ready ? "orange" : "primary"}
        className="mt-4 w-full"
        disabled={!ready || busy}
        onClick={async () => {
          setBusy(true);
          setError(null);
          try {
            await api("/api/me/submit", { method: "POST" });
            router.refresh();
          } catch (e) {
            setError(e instanceof ApiError ? e.message : "Error");
          } finally {
            setBusy(false);
          }
        }}
      >
        {ready ? fmt(t.submit, { advisor: advisorName }) : t.submitBlocked}
      </Button>
    </section>
  );
}
