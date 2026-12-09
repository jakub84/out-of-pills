import type { ProfileMedication } from "@/lib/medications/types";
import type { Profile } from "@/lib/profiles/types";

/** Everything the demo shows, kept in the browser tab only (never sent to Supabase). */
export type DemoState = {
  /** Bumped when the shape changes, so an older stored copy is replaced by fresh sample data. */
  version: 1;
  caregiverName: string;
  profiles: Profile[];
  medications: ProfileMedication[];
};

export const DEMO_STATE_VERSION = 1;
