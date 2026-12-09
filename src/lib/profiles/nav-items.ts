import type { ProfileMedication } from "@/lib/medications/types";
import { computeStock, overallUrgency } from "@/lib/medications/stock";
import type { Profile } from "./types";
import { initialOf, type AvatarColor, type ProfileAvatar } from "./validation";

export type ProfileNavItem = {
  id: string;
  name: string;
  initial: string;
  avatarColor: AvatarColor;
  avatar: ProfileAvatar | null;
  /** At least one medication is red or has run out. */
  runningOut: boolean;
  /** How many medications the profile has; `null` when they failed to load. */
  medicationCount: number | null;
};

/**
 * Sidebar rows for the profiles, in their order. `medications` is `null` when they failed to
 * load: then no row gets a dot and the counts are unknown rather than zero.
 */
export function buildProfileNavItems(
  profiles: readonly Profile[],
  medications: readonly ProfileMedication[] | null,
  today: string,
): ProfileNavItem[] {
  const runningOutProfileIds = new Set(
    (medications ?? [])
      .filter((medication) => {
        const stock = computeStock(medication, today);
        return overallUrgency([{ ...medication, stock }]) === "red";
      })
      .map((medication) => medication.profileId),
  );
  // For the delete confirmation: paused medications are deleted too, so they count.
  const medicationCounts = new Map<string, number>();
  for (const medication of medications ?? []) {
    const count = medicationCounts.get(medication.profileId) ?? 0;
    medicationCounts.set(medication.profileId, count + 1);
  }

  return profiles.map((profile) => ({
    id: profile.id,
    name: profile.name,
    initial: initialOf(profile.name),
    avatarColor: profile.avatarColor,
    avatar: profile.avatar,
    runningOut: runningOutProfileIds.has(profile.id),
    medicationCount: medications ? (medicationCounts.get(profile.id) ?? 0) : null,
  }));
}
