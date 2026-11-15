import Link from "next/link";
import { localizedPath } from "@/i18n/config";
import type { Locale } from "@/i18n/config";
import type { Dictionary } from "@/i18n/types";
import { LanguageSwitcher } from "./language-switcher";
import { SECTIONS } from "./links";
import { StoreBadges } from "./store-badges";
import { Accent, Zigzag } from "./ui";

export function Footer({
  t,
  stores,
  locale,
  languageLabel,
}: {
  t: Dictionary["footer"];
  stores: Dictionary["stores"];
  locale: Locale;
  languageLabel: string;
}) {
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
            {/* Target of the header's "Get the app" button */}
            <StoreBadges t={stores} id={SECTIONS.download} className="shrink-0 scroll-mt-28 sm:flex-nowrap" />
          </div>
          <div className="mt-14 flex flex-col gap-4 border-t border-cream/15 pt-6 text-[0.8rem] text-cream/80 lg:flex-row lg:items-center lg:justify-between">
            <p>{t.copyright}</p>
            <div className="flex flex-col gap-3 sm:flex-row sm:gap-8">
              <ul className="flex flex-wrap gap-x-6 gap-y-2">
                {t.links.map((l) => (
                  <li key={l.href}>
                    <Link href={localizedPath(locale, `/${l.href}`)} className="underline underline-offset-2 hover:text-yellow">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
              <LanguageSwitcher current={locale} label={languageLabel} variant="links" />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
