import Link from "next/link";
import { localizedPath, type Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { LanguageSwitcher } from "./language-switcher";
import { SECTIONS } from "./links";
import { Logo, PhoneIcon } from "./ui";

export function Header({ t, locale }: { t: Dictionary["nav"]; locale: Locale }) {
  return (
    <header className="sticky top-0 z-40 bg-cream/90 backdrop-blur supports-[backdrop-filter]:bg-cream/75">
      <div className="mx-auto flex h-18 max-w-6xl items-center gap-6 px-4 sm:px-6">
        <Link href={localizedPath(locale)} aria-label="Fiskalis" className="shrink-0">
          <Logo />
        </Link>

        <nav className="hidden lg:block">
          <ul className="flex items-center gap-7 text-[0.9rem] font-medium">
            {t.links.map((l) => (
              <li key={l.section}>
                <a href={`#${SECTIONS[l.section]}`} className="hover:text-orange-deep">
                  {l.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          <div className="hidden sm:block">
            <LanguageSwitcher current={locale} label={t.languageLabel} variant="pill" />
          </div>
          <a
            href={`#${SECTIONS.download}`}
            className="inline-flex items-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-[0.9rem] font-semibold text-white shadow-sm hover:bg-navy-soft sm:px-5"
          >
            <PhoneIcon className="h-4 w-4" />
            {t.getApp}
          </a>
        </div>
      </div>
    </header>
  );
}
