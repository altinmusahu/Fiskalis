import { LINKS, type HomeContent } from "./content.fr";
import { Accent, Zigzag } from "./ui";

export function Footer({ t }: { t: HomeContent["footer"] }) {
  return (
    <footer className="mt-auto">
      <Zigzag color="var(--color-navy)" direction="up" />
      <div className="bg-navy text-cream">
        <div className="mx-auto max-w-6xl px-4 pb-8 pt-16 sm:px-6">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-4xl font-bold tracking-tight sm:text-5xl">{t.title}</p>
              <Accent className="mt-2 block text-lg text-yellow">{t.tagline}</Accent>
            </div>
            <a
              href={LINKS.signup}
              className="w-fit rounded-xl bg-yellow px-6 py-4 font-semibold text-navy shadow-md hover:brightness-105"
            >
              {t.cta}
            </a>
          </div>
          <div className="mt-14 flex flex-col gap-4 border-t border-cream/15 pt-6 text-[0.8rem] text-cream/80 sm:flex-row sm:items-center sm:justify-between">
            <p>{t.copyright}</p>
            <ul className="flex flex-wrap gap-x-6 gap-y-2">
              {t.links.map((l) => (
                <li key={l.label}>
                  <a href={l.href} className="underline underline-offset-2 hover:text-yellow">
                    {l.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </footer>
  );
}
