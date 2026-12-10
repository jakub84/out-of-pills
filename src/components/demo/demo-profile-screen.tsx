"use client";

import { Plus } from "lucide-react";
import { useSearchParams } from "next/navigation";

import { useI18n } from "@/components/i18n/i18n-provider";
import { ProfileOverview } from "@/components/medications/profile-overview";
import { PendingLink } from "@/components/navigation/navigation-pending";
import { Button } from "@/components/ui/button";
import { useWorkspacePaths } from "@/components/workspace/workspace-provider";
import { useDemo } from "./demo-provider";

/**
 * The demo profile from `?profile=`, or the first one for an unknown id, as in the app.
 * Uses `useSearchParams()`: render it inside `<Suspense>`.
 */
export function DemoProfileScreen() {
  const { state, today } = useDemo();
  const { locale } = useI18n();
  const paths = useWorkspacePaths();
  const requested = useSearchParams().get("profile");
  const profile = state.profiles.find((candidate) => candidate.id === requested) ?? state.profiles[0];

  // The app sends a caregiver without profiles to onboarding, which the demo leaves out.
  if (!profile) {
    return (
      <div className="flex flex-col items-start gap-4">
        <h1 className="font-heading text-4xl font-normal text-foreground sm:text-[54px]">
          No profiles yet
        </h1>
        <p className="text-base text-brand-subtle">
          Add a profile to track its medications, or reset the demo to bring the samples back.
        </p>
        <Button asChild size="lg">
          <PendingLink href={paths.newProfile}>
            <Plus data-icon="inline-start" aria-hidden />
            Add a profile
          </PendingLink>
        </Button>
      </div>
    );
  }

  const medications = state.medications.filter((medication) => medication.profileId === profile.id);
  return <ProfileOverview profile={profile} medications={medications} today={today} locale={locale} />;
}
