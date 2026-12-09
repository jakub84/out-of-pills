import { describe, expect, it } from "vitest";

import type { ProfileMedication } from "@/lib/medications/types";
import { buildProfileNavItems } from "@/lib/profiles/nav-items";
import type { Profile } from "@/lib/profiles/types";

const NOV_5 = "2026-11-05";

const MOM: Profile = { id: "mom", name: "mom", kind: "parent", avatarColor: "rose", avatar: null };
const DAD: Profile = { id: "dad", name: "Dad", kind: "parent", avatarColor: "mint", avatar: "man" };

function medication(
  profileId: string,
  pillsCounted: number,
  overrides: Partial<ProfileMedication> = {},
): ProfileMedication {
  return {
    id: `${profileId}-${pillsCounted}`,
    profileId,
    name: "Pill",
    packageSize: 30,
    pillsCounted,
    dailyDose: 1,
    schedule: { kind: "daily" },
    countedOn: NOV_5,
    pausedOn: null,
    ...overrides,
  };
}

describe("buildProfileNavItems", () => {
  it("keeps the profiles' order and display fields", () => {
    const items = buildProfileNavItems([DAD, MOM], [], NOV_5);
    expect(items.map((item) => item.id)).toEqual(["dad", "mom"]);
    expect(items[0]).toMatchObject({ name: "Dad", initial: "D", avatarColor: "mint", avatar: "man" });
    expect(items[1]).toMatchObject({ initial: "M", avatar: null });
  });

  it("marks a profile with a red or ran-out medication as running out", () => {
    const items = buildProfileNavItems(
      [MOM, DAD],
      [
        medication("mom", 100),
        medication("mom", 10), // 10 days left: red
        medication("dad", 0.5, { dailyDose: 1 }), // not enough for a dose: ran out
      ],
      NOV_5,
    );
    expect(items.map((item) => item.runningOut)).toEqual([true, true]);
  });

  it("does not mark yellow, green or paused medications", () => {
    const items = buildProfileNavItems(
      [MOM, DAD],
      [
        medication("mom", 20), // yellow
        medication("mom", 100), // green
        medication("dad", 2, { pausedOn: NOV_5 }), // paused
      ],
      NOV_5,
    );
    expect(items.map((item) => item.runningOut)).toEqual([false, false]);
  });

  it("counts every medication per profile, paused ones included", () => {
    const items = buildProfileNavItems(
      [MOM, DAD],
      [medication("mom", 100), medication("mom", 50, { pausedOn: NOV_5 })],
      NOV_5,
    );
    expect(items.map((item) => item.medicationCount)).toEqual([2, 0]);
  });

  it("shows no dots and unknown counts when the medications failed to load", () => {
    const items = buildProfileNavItems([MOM, DAD], null, NOV_5);
    expect(items.map((item) => item.runningOut)).toEqual([false, false]);
    expect(items.map((item) => item.medicationCount)).toEqual([null, null]);
  });
});
