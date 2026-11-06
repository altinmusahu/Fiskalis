import { Suspense } from "react";
import { FilesBrowser, type FileDoc } from "@/components/app/files-browser";
import { Skeleton } from "@/components/app/ui";
import { getAppDictionary } from "@/i18n/app";
import { DEFAULT_LOCALE, hasLocale, localizedPath, type Locale } from "@/i18n/config";
import { requireOnboardedUser } from "@/server/auth/current-user";
import { uploadsService } from "@/server/modules/me";

export default async function FilesPage({ params }: PageProps<"/[lang]/files">) {
  const { lang } = await params;
  const locale = hasLocale(lang) ? lang : DEFAULT_LOCALE;
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-10 lg:py-10">
      <Suspense fallback={<Skeleton className="h-[30rem]" />}>
        <Files locale={locale} />
      </Suspense>
    </div>
  );
}

async function Files({ locale }: { locale: Locale }) {
  const { user } = await requireOnboardedUser(locale);
  const [t, docs] = await Promise.all([getAppDictionary(locale), uploadsService().listFiles(user.id, locale)]);
  return (
    <FilesBrowser
      docs={docs as FileDoc[]}
      t={{ files: t.files, status: t.status, common: t.common }}
      locale={locale}
      dossierHref={localizedPath(locale, "/dossier")}
    />
  );
}
