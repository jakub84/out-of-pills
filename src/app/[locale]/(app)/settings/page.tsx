import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { PageLoader } from "@/components/navigation/page-loader";
import { DisplayNameForm } from "@/components/settings/display-name-form";
import { LanguageSection } from "@/components/settings/language-section";
import { getMessages } from "@/lib/i18n";
import { hasLocale } from "@/lib/i18n/locales";
import { updateDisplayName } from "@/lib/profiles/actions";
import { getCaregiver } from "@/lib/profiles/dal";

export async function generateMetadata({ params }: PageProps<"/[locale]/settings">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const t = getMessages(locale);
  return { title: `${t.settings.title} · ${t.common.appName}` };
}

/** Settings (FR-024, FR-025), opened from the sidebar footer and the avatar menu. */
export default async function SettingsPage({ params }: PageProps<"/[locale]/settings">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const t = getMessages(locale);

  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-10 sm:py-12 lg:px-20">
      <div className="flex max-w-[760px] flex-col gap-12">
        <h1 className="font-heading text-4xl font-normal text-foreground sm:text-[54px]">
          {t.settings.title}
        </h1>
        <Suspense fallback={<PageLoader locale={locale} />}>
          <DisplayNameSettings />
        </Suspense>
        <LanguageSection />
      </div>
    </div>
  );
}

/** Reads the session and caregiver: must stay inside the Suspense boundary above. */
async function DisplayNameSettings() {
  const caregiver = await getCaregiver();
  if (!caregiver) redirect("/onboarding/name");

  return <DisplayNameForm defaultName={caregiver.displayName} action={updateDisplayName} />;
}
