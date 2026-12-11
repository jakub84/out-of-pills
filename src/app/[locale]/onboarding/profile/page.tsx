import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { PageLoader } from "@/components/navigation/page-loader";
import { getMessages } from "@/lib/i18n";
import { hasLocale, type Locale } from "@/lib/i18n/locales";
import { pageTitle } from "@/lib/i18n/metadata";
import { ProfileForm } from "@/components/profiles/profile-form";
import { createProfile } from "@/lib/profiles/actions";
import { getCaregiver, listProfiles } from "@/lib/profiles/dal";
import { Stepper } from "../_components/stepper";

export function generateMetadata({ params }: PageProps<"/[locale]/onboarding/profile">) {
  return pageTitle(params, (t) => t.metadata.firstProfile);
}

/** Onboarding step 3 (mock 162:73). */
export default async function OnboardingProfilePage({
  params,
}: PageProps<"/[locale]/onboarding/profile">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return (
    <div className="flex flex-col gap-8">
      <Stepper current="profile" locale={locale} />
      <Suspense fallback={<PageLoader locale={locale} />}>
        <ProfileStep locale={locale} />
      </Suspense>
    </div>
  );
}

/** Reads the session, caregiver and profiles: must stay inside the Suspense boundary above. */
async function ProfileStep({ locale }: { locale: Locale }) {
  const [caregiver, profiles] = await Promise.all([getCaregiver(), listProfiles()]);

  if (!caregiver) redirect("/onboarding/name");
  if (profiles.length > 0) redirect("/");
  const t = getMessages(locale);

  return (
    <ProfileForm
      displayName={caregiver.displayName}
      action={createProfile}
      backHref="/onboarding/name"
      submitLabel={t.profiles.createProfile}
      liveHeading={{
        eyebrow: (
          <>
            <span className="font-medium">{t.shell.greeting}</span> {caregiver.displayName}
          </>
        ),
        intro: t.onboarding.profile.intro,
      }}
    />
  );
}
