"use client";

import { useEffect, useRef, useState } from "react";
import type { AppDictionary } from "@/i18n/app/en";
import type { Locale } from "@/i18n/config";
import { fmt, formatTime, relativeDay } from "@/i18n/format";
import { api, ApiError } from "./api";
import { Button, Notice } from "./ui";

export type ChatMessage = { id: string; body: string; createdAt: string; mine: boolean; senderName: string | null; readAt: string | null };

const POLL_MS = 20_000;

export function Chat({
  initial,
  t,
  locale,
  advisorName,
  advisorHeader,
}: {
  initial: ChatMessage[];
  t: Pick<AppDictionary, "messages" | "files" | "common">;
  locale: Locale;
  advisorName: string;
  advisorHeader: React.ReactNode;
}) {
  const [messages, setMessages] = useState(initial);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Poll for the advisor's replies while the page is open.
  useEffect(() => {
    const id = setInterval(async () => {
      if (document.visibilityState !== "visible") return;
      try {
        setMessages(await api<ChatMessage[]>("/api/me/messages"));
      } catch {
        /* keep the current list */
      }
    }, POLL_MS);
    return () => clearInterval(id);
  }, []);

  // Block body on purpose: newer browsers return a Promise from scrollIntoView(),
  // and an effect may only return a clean-up function.
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length]);

  async function send() {
    const body = text.trim();
    if (!body) return;
    setBusy(true);
    setError(null);
    try {
      const m = await api<ChatMessage>("/api/me/messages", { method: "POST", json: { body } });
      setMessages((list) => [...list, m]);
      setText("");
    } catch (e) {
      setError(e instanceof ApiError && e.status < 500 ? e.message : t.common.error);
    } finally {
      setBusy(false);
    }
  }

  const lastMine = [...messages].reverse().find((m) => m.mine);

  return (
    <section className="flex h-[calc(100vh-8rem)] min-h-[28rem] flex-col overflow-hidden rounded-3xl bg-white shadow-sm lg:h-[calc(100vh-5rem)]">
      <header className="border-b border-navy/10 px-5 py-4">{advisorHeader}</header>
      <div className="flex-1 overflow-y-auto bg-cream/60 px-4 py-5 sm:px-6" aria-live="polite">
        {messages.length === 0 && <p className="mx-auto mt-10 max-w-sm text-center text-ink-muted">{t.messages.empty}</p>}
        <ul className="flex flex-col gap-3">
          {messages.map((m, i) => {
            const dayOf = (x: ChatMessage) => relativeDay(x.createdAt, locale, t.files.today, t.files.yesterday);
            const day = dayOf(m);
            const showDay = i === 0 || dayOf(messages[i - 1]) !== day;
            return (
              <li key={m.id} className="flex flex-col">
                {showDay && <span className="mx-auto my-2 rounded-full bg-sand px-3 py-1 text-[0.8rem] font-semibold">{day}</span>}
                <p
                  className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-[1rem] sm:max-w-[70%] ${
                    m.mine ? "self-end rounded-br-md bg-navy text-white" : "self-start rounded-bl-md bg-white shadow-sm"
                  }`}
                  title={formatTime(m.createdAt, locale)}
                >
                  {m.body}
                </p>
                {m.id === lastMine?.id && m.readAt && (
                  <span className="mt-1 self-end text-[0.75rem] text-ink-muted">{t.messages.read} · {formatTime(m.readAt, locale)}</span>
                )}
              </li>
            );
          })}
        </ul>
        <div ref={endRef} />
      </div>
      <form
        className="flex flex-col gap-2 border-t border-navy/10 p-3 sm:p-4"
        onSubmit={(e) => {
          e.preventDefault();
          void send();
        }}
      >
        {error && <Notice>{error}</Notice>}
        <div className="flex items-end gap-3">
          <label className="sr-only" htmlFor="msg">{fmt(t.messages.placeholder, { advisor: advisorName })}</label>
          <textarea
            id="msg"
            rows={1}
            value={text}
            maxLength={4000}
            placeholder={fmt(t.messages.placeholder, { advisor: advisorName })}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                void send();
              }
            }}
            className="max-h-40 min-h-12 flex-1 resize-y rounded-2xl border border-navy/20 bg-white px-4 py-3 text-[1rem] outline-none focus:border-navy"
          />
          <Button type="submit" variant="orange" disabled={busy || !text.trim()}>{t.messages.send}</Button>
        </div>
      </form>
    </section>
  );
}
