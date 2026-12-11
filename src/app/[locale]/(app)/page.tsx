import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { ProfileOverview } from "@/components/medications/profile-overview";
import { PageLoader } from "@/components/navigation/page-loader";
import { getMessages } from "@/lib/i18n";
import { hasLocale, type Locale } from "@/lib/i18n/locales";
import { listMedications } from "@/lib/medications/dal";
import { todayInWarsaw } from "@/lib/medications/stock";
import { getCaregiver, listProfiles, type Profile } from "@/lib/profiles/dal";

/** An unknown, malformed or foreign id falls back to the oldest profile (RLS hides foreign rows). */
function selectProfile(profiles: Profile[], requested: string | string[] | undefined) {
  return profiles.find((profile) => profile.id === requested) ?? profiles[0];
}

export async function generateMetadata({ params, searchParams }: PageProps<"/[locale]">): Promise<Metadata> {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();
  const appName = getMessages(locale).common.appName;
  const [profiles, { profile: requested }] = await Promise.all([listProfiles(), searchParams]);
  const selected = selectProfile(profiles, requested);
  return { title: selected ? `${selected.name} · ${appName}` : appName };
}

/** Main screen (mock 176:226): the selected profile and its medication stock. */
export default async function Home({ params, searchParams }: PageProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(locale)) notFound();

  return (
    // `relative isolate` anchors the header illustration and keeps it behind the content, above the page.
    <div className="relative isolate w-full">
      <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-10 sm:py-12 lg:px-20">
        <Suspense fallback={<PageLoader locale={locale} />}>
          <SelectedProfile locale={locale} searchParams={searchParams} />
        </Suspense>
      </div>
    </div>
  );
}

/** Reads the session and searchParams, so it must stay inside the Suspense boundary above. */
async function SelectedProfile({
  locale,
  searchParams,
}: { locale: Locale } & Pick<PageProps<"/[locale]">, "searchParams">) {
  const [caregiver, profiles] = await Promise.all([getCaregiver(), listProfiles()]);

  if (!caregiver) redirect("/onboarding/name");
  if (profiles.length === 0) redirect("/onboarding/profile");

  const { profile: requested } = await searchParams;
  const selected = selectProfile(profiles, requested);

  const medications = await listMedications(selected.id);
  return (
    <ProfileOverview profile={selected} medications={medications} today={todayInWarsaw()} locale={locale} />
  );
}
