import { describe, expect, it } from "vitest";

import { seedDemoState } from "@/lib/demo/sample-data";
import { computeStock } from "@/lib/medications/stock";
import { buildProfileNavItems } from "@/lib/profiles/nav-items";

const DEC_9 = "2026-12-09";

function urgenciesByProfile(today: string) {
  const state = seedDemoState(today, "en");
  return Object.fromEntries(
    state.profiles.map((profile) => [
      profile.name,
      state.medications
        .filter((medication) => medication.profileId === profile.id)
        .map((medication) => computeStock(medication, today).urgency)
        .sort(),
    ]),
  );
}

describe("seedDemoState", () => {
  it("seeds Mom, Dad and Me with a caregiver name", () => {
    const state = seedDemoState(DEC_9, "en");
    expect(state.version).toBe(1);
    expect(state.caregiverName).not.toBe("");
    expect(state.profiles.map((profile) => [profile.name, profile.kind])).toEqual([
      ["Mom", "parent"],
      ["Dad", "parent"],
      ["Me", "me"],
    ]);
    // One portrait and one initial-only avatar.
    expect(state.profiles[0].avatar).not.toBeNull();
    expect(state.profiles[1].avatar).toBeNull();
  });

  it.each([DEC_9, "2027-03-01", "2027-07-15"])(
    "shows every urgency on %s, whatever the date",
    (today) => {
      expect(urgenciesByProfile(today)).toEqual({
        Mom: ["green", "green", "red"],
        Dad: ["green", "ran-out"],
        Me: ["paused", "yellow"],
      });
    },
  );

  it("covers daily, every-N-days and weekday schedules", () => {
    const state = seedDemoState(DEC_9, "en");
    const kindsOf = (name: string) => {
      const profile = state.profiles.find((p) => p.name === name);
      return state.medications
        .filter((medication) => medication.profileId === profile?.id)
        .map((medication) => medication.schedule.kind)
        .sort();
    };
    expect(kindsOf("Mom")).toEqual(["daily", "daily", "interval"]);
    expect(kindsOf("Dad")).toEqual(["daily", "weekdays"]);
  });

  it("gives Mom and Dad the red sidebar dot, not Me", () => {
    const state = seedDemoState(DEC_9, "en");
    const items = buildProfileNavItems(state.profiles, state.medications, DEC_9);
    expect(items.map((item) => [item.name, item.runningOut])).toEqual([
      ["Mom", true],
      ["Dad", true],
      ["Me", false],
    ]);
  });

  it("uses unique ids that point at existing profiles", () => {
    const state = seedDemoState(DEC_9, "en");
    const ids = [...state.profiles, ...state.medications].map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    const profileIds = new Set(state.profiles.map((profile) => profile.id));
    for (const medication of state.medications) {
      expect(profileIds.has(medication.profileId)).toBe(true);
    }
  });
});

describe("seedDemoState in Polish", () => {
  it("names the caregiver and the profiles in Polish", () => {
    const state = seedDemoState(DEC_9, "pl");
    expect(state.caregiverName).toBe("Ola");
    expect(state.profiles.map((profile) => profile.name)).toEqual(["Mama", "Tata", "Ja"]);
  });

  it("keeps the same ids, data and urgencies as the English seed", () => {
    const english = seedDemoState(DEC_9, "en");
    const polish = seedDemoState(DEC_9, "pl");
    expect(polish.medications).toEqual(english.medications);
    const withoutName = (state: typeof english) =>
      state.profiles.map(({ id, kind, avatarColor, avatar }) => ({ id, kind, avatarColor, avatar }));
    expect(withoutName(polish)).toEqual(withoutName(english));
  });
});
