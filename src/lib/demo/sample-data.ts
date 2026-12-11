import { getMessages } from "@/lib/i18n";
import type { Locale } from "@/lib/i18n/locales";
import { addDays } from "@/lib/medications/stock";
import type { ProfileMedication } from "@/lib/medications/types";
import type { Profile } from "@/lib/profiles/types";
import { DEMO_STATE_VERSION, type DemoState } from "./state";

// Fixed ids, so links to a sample profile keep working after Reset demo.
const MOM_ID = "d3e0a000-0000-4000-8000-000000000001";
const DAD_ID = "d3e0a000-0000-4000-8000-000000000002";
const ME_ID = "d3e0a000-0000-4000-8000-000000000003";

/** Monday to Friday in the weekday bitmask (Mon = 1 … Sun = 64). */
const WEEKDAYS_MON_TO_FRI = 31;

/**
 * Sample profiles and medications, counted relative to `today` (Warsaw, `YYYY-MM-DD`), so
 * the demo always shows the same picture: red, yellow, green, ran out and paused stock,
 * daily, every-N-days and weekday schedules, a portrait and an initial-only avatar. The
 * caregiver and profile names are in `locale` ("Mom", "Dad", "Me" / "Mama", "Tata", "Ja");
 * medication names are the same in both languages.
 */
export function seedDemoState(today: string, locale: Locale): DemoState {
  const daysAgo = (n: number) => addDays(today, -n);
  const names = getMessages(locale).demo.seed;

  const profiles: Profile[] = [
    { id: MOM_ID, name: names.mom, kind: "parent", avatarColor: "rose", avatar: "mom" },
    { id: DAD_ID, name: names.dad, kind: "parent", avatarColor: "mint", avatar: null },
    { id: ME_ID, name: names.me, kind: "me", avatarColor: "lavender", avatar: null },
  ];

  const medications: ProfileMedication[] = [
    // Mom: 16 tablets left at 2 a day → 8 days, red.
    {
      id: "d3e0b000-0000-4000-8000-000000000001",
      profileId: MOM_ID,
      name: "Metformin 500 mg",
      packageSize: 60,
      pillsCounted: 20,
      dailyDose: 2,
      schedule: { kind: "daily" },
      countedOn: daysAgo(2),
      pausedOn: null,
    },
    // Mom: 70 tablets left at 1 a day → green.
    {
      id: "d3e0b000-0000-4000-8000-000000000002",
      profileId: MOM_ID,
      name: "Atorvastatin 20 mg",
      packageSize: 90,
      pillsCounted: 80,
      dailyDose: 1,
      schedule: { kind: "daily" },
      countedOn: daysAgo(10),
      pausedOn: null,
    },
    // Mom: once a week, next dose today → green.
    {
      id: "d3e0b000-0000-4000-8000-000000000003",
      profileId: MOM_ID,
      name: "Vitamin D3 20 000 IU",
      packageSize: 30,
      pillsCounted: 12,
      dailyDose: 1,
      schedule: { kind: "interval", everyDays: 7, anchor: today },
      countedOn: today,
      pausedOn: null,
    },
    // Dad: 3 tablets counted 5 days ago at 1 a day → not enough for a dose.
    {
      id: "d3e0b000-0000-4000-8000-000000000004",
      profileId: DAD_ID,
      name: "Ramipril 5 mg",
      packageSize: 28,
      pillsCounted: 3,
      dailyDose: 1,
      schedule: { kind: "daily" },
      countedOn: daysAgo(5),
      pausedOn: null,
    },
    // Dad: Monday to Friday, 50 tablets → about ten weeks, green.
    {
      id: "d3e0b000-0000-4000-8000-000000000005",
      profileId: DAD_ID,
      name: "Levothyroxine 50 mcg",
      packageSize: 50,
      pillsCounted: 50,
      dailyDose: 1,
      schedule: { kind: "weekdays", days: WEEKDAYS_MON_TO_FRI },
      countedOn: today,
      pausedOn: null,
    },
    // Me: 22 tablets counted yesterday at 1 a day → 21 days, yellow.
    {
      id: "d3e0b000-0000-4000-8000-000000000006",
      profileId: ME_ID,
      name: "Cetirizine 10 mg",
      packageSize: 30,
      pillsCounted: 22,
      dailyDose: 1,
      schedule: { kind: "daily" },
      countedOn: daysAgo(1),
      pausedOn: null,
    },
    // Me: paused three days ago with 10.5 tablets left.
    {
      id: "d3e0b000-0000-4000-8000-000000000007",
      profileId: ME_ID,
      name: "Magnesium 250 mg",
      packageSize: 60,
      pillsCounted: 10.5,
      dailyDose: 1.5,
      schedule: { kind: "daily" },
      countedOn: daysAgo(3),
      pausedOn: daysAgo(3),
    },
  ];

  return { version: DEMO_STATE_VERSION, caregiverName: names.caregiverName, profiles, medications };
}
