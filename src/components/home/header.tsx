import { LINKS, type HomeContent } from "./content.fr";
import { Logo } from "./ui";

export function Header({ t }: { t: HomeContent["nav"] }) {
  return (
    <header className="sticky top-0 z-40 bg-cream/90 backdrop-blur supports-[backdrop-filter]:bg-cream/75">
      <div className="mx-auto flex h-18 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <a href="#" aria-label="Fiskalis — accueil" className="shrink-0">
          <Logo />
        </a>

        <nav aria-label="Navigation principale" className="hidden lg:block">
          <ul className="flex items-center gap-7 text-[0.9rem] font-medium">
            {t.links.map((l) => (
              <li key={l.href}>
                <a href={l.href} className="hover:text-orange-deep">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          <div
            role="group"
            aria-label="Langue"
            className="hidden items-center rounded-full border border-navy/15 bg-white p-0.5 text-xs font-semibold sm:flex"
          >
            <span aria-current="true" className="rounded-full bg-navy px-2.5 py-1 text-white">
              FR
            </span>
            {/* German version not built yet */}
            <a href="#" className="rounded-full px-2.5 py-1 hover:text-orange-deep">
              DE
            </a>
          </div>
          <a href={LINKS.login} className="hidden text-[0.9rem] font-semibold hover:text-orange-deep sm:inline">
            {t.login}
          </a>
          <a
            href={LINKS.signup}
            className="rounded-xl bg-navy px-4 py-2.5 text-[0.9rem] font-semibold text-white shadow-sm hover:bg-navy-soft sm:px-5"
          >
            {t.start}
          </a>
        </div>
      </div>
    </header>
  );
}
