"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LOCALE_NAMES, LOCALES, localizedPath, parsePathname, type Locale } from "@/i18n/config";

/**
 * Links to the current page in every language. Client component because it
 * needs the current URL (so switching keeps you on the same page).
 */
export function LanguageSwitcher({
  current,
  label,
  variant,
}: {
  current: Locale;
  label: string;
  variant: "pill" | "links";
}) {
  const { path } = parsePathname(usePathname() ?? "/");

  if (variant === "links") {
    return (
      <ul aria-label={label} className="flex flex-wrap gap-x-4 gap-y-2">
        {LOCALES.filter((l) => l !== current).map((l) => (
          <li key={l}>
            <Link href={localizedPath(l, path)} hrefLang={l} lang={l} className="underline underline-offset-2 hover:text-yellow">
              {LOCALE_NAMES[l]}
            </Link>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <nav
      aria-label={label}
      className="flex items-center rounded-full border border-navy/15 bg-white p-0.5 text-xs font-semibold"
    >
      {LOCALES.map((l) =>
        l === current ? (
          <span key={l} aria-current="true" title={LOCALE_NAMES[l]} className="rounded-full bg-navy px-2.5 py-1 text-white">
            {l.toUpperCase()}
          </span>
        ) : (
          <Link
            key={l}
            href={localizedPath(l, path)}
            hrefLang={l}
            lang={l}
            title={LOCALE_NAMES[l]}
            aria-label={LOCALE_NAMES[l]}
            className="rounded-full px-2.5 py-1 hover:text-orange-deep"
          >
            {l.toUpperCase()}
          </Link>
        ),
      )}
    </nav>
  );
}
