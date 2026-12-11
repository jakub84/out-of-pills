import { notFound } from "next/navigation";

import { LanguageSection } from "@/components/settings/language-section";
import { getMessages } from "@/lib/i18n";
import { hasLocale } from "@/lib/i18n/locales";
import { pageTitle } from "@/lib/i18n/metadata";

export function generateMetadata({ params }: PageProps<"/[locale]/demo/settings">) {
  return pageTitle(params, (t) => t.settings.title);
}

/** Demo Settings (FR-025): the language only; it changes this browser's cookie, never Supabase. */
export default async function DemoSettingsPage({ params }: PageProps<"/[locale]/demo/settings">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const t = getMessages(locale);

  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-10 sm:py-12 lg:px-20">
      <div className="flex max-w-[760px] flex-col gap-12">
        <h1 className="font-heading text-4xl font-normal text-foreground sm:text-[54px]">
          {t.settings.title}
        </h1>
        <LanguageSection />
      </div>
    </div>
  );
}
