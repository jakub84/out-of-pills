import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { PageLoader } from "@/components/navigation/page-loader";
import { ProfileForm } from "@/components/profiles/profile-form";
import { getMessages } from "@/lib/i18n";
import { hasLocale, type Locale } from "@/lib/i18n/locales";
import { pageTitle } from "@/lib/i18n/metadata";
import { createProfile } from "@/lib/profiles/actions";
import { getCaregiver } from "@/lib/profiles/dal";

export function generateMetadata({ params }: PageProps<"/[locale]/profiles/new">) {
  return pageTitle(params, (t) => t.profiles.addTitle);
}

/** Further profiles, opened from "+ Add new" in the sidebar; lands on the new profile. */
export default async function NewProfilePage({ params }: PageProps<"/[locale]/profiles/new">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-10 sm:py-12 lg:px-20">
      <div className="flex max-w-[760px] flex-col gap-8">
        <h1 className="font-heading text-4xl font-normal text-foreground sm:text-[54px]">
          {getMessages(locale).profiles.addTitle}
        </h1>
        <Suspense fallback={<PageLoader locale={locale} />}>
          <NewProfileForm locale={locale} />
        </Suspense>
      </div>
    </div>
  );
}

/** Reads the session and caregiver: must stay inside the Suspense boundary above. */
async function NewProfileForm({ locale }: { locale: Locale }) {
  const caregiver = await getCaregiver();
  if (!caregiver) redirect("/onboarding/name");
  const t = getMessages(locale);

  return (
    <ProfileForm
      displayName={caregiver.displayName}
      action={createProfile}
      backHref="/"
      backLabel={t.common.cancel}
      submitLabel={t.profiles.createProfile}
    />
  );
}
