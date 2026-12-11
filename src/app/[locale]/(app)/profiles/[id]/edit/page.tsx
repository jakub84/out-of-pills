import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";

import { EditProfileLoader, EditProfileTitle } from "@/components/profiles/edit-profile-title";
import { ProfileForm } from "@/components/profiles/profile-form";
import { getMessages } from "@/lib/i18n";
import { hasLocale } from "@/lib/i18n/locales";
import { pageTitle } from "@/lib/i18n/metadata";
import { updateProfile } from "@/lib/profiles/actions";
import { getCaregiver, listProfiles } from "@/lib/profiles/dal";

type EditProfilePageProps = PageProps<"/[locale]/profiles/[id]/edit">;

export function generateMetadata({ params }: EditProfilePageProps) {
  return pageTitle(params, (t) => t.profiles.editTitle);
}

/**
 * Opened from "Edit profile" in the sidebar row's ⋯; lands back on the profile. `params` holds
 * the runtime `[id]`, so it is read only inside the Suspense boundary.
 */
export default function EditProfilePage({ params }: EditProfilePageProps) {
  return (
    <div className="mx-auto w-full max-w-[1000px] px-4 py-8 sm:px-10 sm:py-12 lg:px-20">
      <div className="flex max-w-[760px] flex-col gap-8">
        <EditProfileTitle />
        <Suspense fallback={<EditProfileLoader />}>
          <EditProfileForm params={params} />
        </Suspense>
      </div>
    </div>
  );
}

/** Reads the session, caregiver and profiles: must stay inside the Suspense boundary above. */
async function EditProfileForm({ params }: Pick<EditProfilePageProps, "params">) {
  const { id, locale } = await params;
  if (!hasLocale(locale)) notFound();
  const caregiver = await getCaregiver();
  if (!caregiver) redirect("/onboarding/name");

  // RLS lists only the caller's profiles: an unknown, foreign or deleted id isn't here.
  const profile = (await listProfiles()).find((candidate) => candidate.id === id);
  if (!profile) redirect("/");

  const profileHref = `/?profile=${encodeURIComponent(profile.id)}`;
  const t = getMessages(locale);

  return (
    <ProfileForm
      displayName={caregiver.displayName}
      action={updateProfile}
      backHref={profileHref}
      backLabel={t.common.cancel}
      submitLabel={t.common.saveChanges}
      initial={{
        profileId: profile.id,
        name: profile.name,
        kind: profile.kind,
        avatarColor: profile.avatarColor,
        avatar: profile.avatar,
      }}
    />
  );
}
