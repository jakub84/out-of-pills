"use client";

import { useParams, useRouter } from "next/navigation";
import { useEffect } from "react";

import { useI18n } from "@/components/i18n/i18n-provider";
import { PageLoader } from "@/components/navigation/page-loader";
import { ProfileForm } from "@/components/profiles/profile-form";
import { useWorkspaceActions, useWorkspacePaths } from "@/components/workspace/workspace-provider";
import { useDemo } from "./demo-provider";

/** "+ Add new" in the demo: creates a sample-store profile and opens it. */
export function DemoNewProfileForm() {
  const { state } = useDemo();
  const { createProfile } = useWorkspaceActions();
  const paths = useWorkspacePaths();
  const { t } = useI18n();

  return (
    <ProfileForm
      displayName={state.caregiverName}
      action={createProfile}
      backHref={paths.home}
      backLabel={t.common.cancel}
      submitLabel={t.profiles.createProfile}
    />
  );
}

/**
 * "Edit profile" in the demo; an unknown or just-deleted profile id goes to the demo home.
 * Reads the route params: render it inside `<Suspense>`.
 */
export function DemoEditProfileForm() {
  const { id } = useParams<{ id: string }>();
  const { state } = useDemo();
  const { updateProfile } = useWorkspaceActions();
  const paths = useWorkspacePaths();
  const router = useRouter();
  const { locale, t } = useI18n();
  const profile = state.profiles.find((candidate) => candidate.id === id);

  useEffect(() => {
    // Replaces the history entry, as the app's server redirect does.
    if (!profile) router.replace(paths.home);
  }, [profile, router, paths]);

  if (!profile) return <PageLoader locale={locale} />;

  return (
    <ProfileForm
      displayName={state.caregiverName}
      action={updateProfile}
      backHref={paths.profile(profile.id)}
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
