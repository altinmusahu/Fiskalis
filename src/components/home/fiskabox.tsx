import type { HomeContent } from "./content.fr";
import { FolderIcon } from "./ui";

export function Fiskabox({ t }: { t: HomeContent["fiskabox"] }) {
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6 lg:pb-28">
      <div className="grid gap-10 rounded-3xl bg-white p-8 shadow-sm sm:p-10 lg:grid-cols-2 lg:p-12">
        <div>
          <p className="inline-flex items-center gap-2 text-[0.75rem] font-semibold uppercase tracking-wider">
            <FolderIcon />
            {t.label}
          </p>
          <h2 className="mt-4 text-3xl font-bold leading-tight tracking-tight sm:text-4xl">{t.title}</h2>
          <p className="mt-5 leading-relaxed text-ink-muted">{t.text}</p>
        </div>
        <ul className="grid content-center gap-3 sm:grid-cols-2">
          {t.tiles.map((tile) => (
            <li key={tile.title} className="rounded-xl bg-sand p-4">
              <p className="font-semibold">{tile.title}</p>
              <p className="mt-1 text-[0.8rem] leading-relaxed text-ink-muted">{tile.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
