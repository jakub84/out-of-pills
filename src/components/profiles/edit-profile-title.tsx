"use client";

import { useI18n } from "@/components/i18n/i18n-provider";
import { PageLoader } from "@/components/navigation/page-loader";

// The "Edit profile" pages (app and demo) can't read their `locale` param outside `<Suspense>`:
// the `[id]` beside it is runtime data, which would block the prerender. Their static parts take
// the language from the `I18nProvider` instead.

/** "Edit profile" page heading. */
export function EditProfileTitle() {
  const { t } = useI18n();
  return (
    <h1 className="font-heading text-4xl font-normal text-foreground sm:text-[54px]">
      {t.profiles.editTitle}
    </h1>
  );
}

/** The page loader for the "Edit profile" pages' `<Suspense>` fallback. */
export function EditProfileLoader() {
  const { locale } = useI18n();
  return <PageLoader locale={locale} />;
}
