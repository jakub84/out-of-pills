import type { Schedule } from "./stock";

// Kept apart from the server-only DAL, so client and demo code can use the shapes.

export type Medication = {
  id: string;
  name: string;
  packageSize: number;
  /** Tablets counted, a multiple of 0.5. */
  pillsCounted: number;
  /** Tablets per dose day, a positive multiple of 0.5 (the name predates schedules). */
  dailyDose: number;
  /** Dose days: daily, every N days, or chosen weekdays. */
  schedule: Schedule;
  /** Calendar day of the count, `YYYY-MM-DD` (Europe/Warsaw). */
  countedOn: string;
  /** Day the medication was paused, `YYYY-MM-DD` (Europe/Warsaw); null when taken. */
  pausedOn: string | null;
};

export type ProfileMedication = Medication & { profileId: string };
