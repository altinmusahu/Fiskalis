import type { HomeContent } from "./content.fr";
import { Accent, Avatar, CheckIcon, Tag } from "./ui";

export function Advisor({ t }: { t: HomeContent["advisor"] }) {
  return (
    <section className="mx-auto grid max-w-6xl items-center gap-14 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:py-28">
      <div className="relative mx-auto w-full max-w-sm lg:mx-0 lg:ml-10">
        <Tag className="absolute -right-3 -top-4 z-10 rotate-[4deg]">{t.tag}</Tag>
        <figure className="rounded-3xl bg-white p-6 shadow-xl">
          <div className="flex items-center gap-4">
            <Avatar name={t.name} size={72} />
            <div>
              <p className="text-xl font-semibold">{t.name}</p>
              <p className="text-[0.8rem] text-ink-muted">{t.role}</p>
            </div>
          </div>
          <figcaption className="mt-6 text-[0.7rem] font-semibold uppercase tracking-wider text-ink-muted">
            {t.exampleLabel}
          </figcaption>
          <div className="mt-3 space-y-3 text-[0.85rem] leading-snug">
            {t.conversation.map((m) =>
              m.from === "client" ? (
                <p key={m.text} className="ml-8 rounded-2xl rounded-br-md bg-navy px-4 py-3 text-white">
                  {m.text}
                </p>
              ) : (
                <p key={m.text} className="mr-8 rounded-2xl rounded-bl-md bg-sand px-4 py-3">
                  {m.text}
                </p>
              ),
            )}
          </div>
        </figure>
      </div>

      <div>
        <h2 className="text-4xl font-bold tracking-tight sm:text-5xl">
          {t.title} <Accent>{t.titleAccent}</Accent>
        </h2>
        <p className="mt-6 max-w-lg leading-relaxed text-ink-muted">{t.text}</p>
        <ul className="mt-6 space-y-3 text-[0.95rem]">
          {t.points.map((p) => (
            <li key={p} className="flex items-start gap-3">
              <CheckIcon className="mt-0.5 h-5 w-5 shrink-0 text-green" />
              {p}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
