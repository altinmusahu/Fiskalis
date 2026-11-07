import Link from "next/link";
import { lang } from "next/root-params";
import { Logo } from "@/components/home/ui";
import { DEFAULT_LOCALE, hasLocale, localizedPath } from "@/i18n/config";
import { getDictionary } from "@/i18n/get-dictionary";

/** 404 page in the visitor's language. */
export default async function NotFound() {
  const value = await lang();
  // undefined under the admin panel's root layout (no [lang] segment there)
  const locale = value && hasLocale(value) ? value : DEFAULT_LOCALE;
  const t = (await getDictionary(locale)).notFound;

  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-center justify-center gap-6 px-4 text-center">
      <Logo />
      <h1 className="text-4xl font-bold tracking-tight">{t.title}</h1>
      <p className="text-ink-muted">{t.text}</p>
      <Link href={localizedPath(locale)} className="rounded-xl bg-navy px-6 py-3.5 font-semibold text-white hover:bg-navy-soft">
        {t.back}
      </Link>
    </main>
  );
}
