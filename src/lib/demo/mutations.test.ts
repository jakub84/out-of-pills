import { describe, expect, it } from "vitest";

import {
  addMedication,
  addPackage,
  correctPillCount,
  createProfile,
  deleteProfile,
  editMedication,
  pauseMedication,
  removeMedication,
  resumeMedication,
  updateProfile,
} from "@/lib/demo/mutations";
import { seedDemoState } from "@/lib/demo/sample-data";
import type { DemoState } from "@/lib/demo/state";
import { scheduleColumns } from "@/lib/medications/schedule-columns";
import { computeStock } from "@/lib/medications/stock";
import type { ProfileMedication } from "@/lib/medications/types";

const DEC_9 = "2026-12-09";
const GENERIC_ERROR = "Something went wrong. Please try again.";
const STALE_ERROR = "The stock just changed — check the numbers and try again.";
const DAY_CHANGED_ERROR = "The day just changed — check the numbers and try again.";
const UNKNOWN_ID = "00000000-0000-4000-8000-0000000000ff";

function form(fields: Record<string, string>): FormData {
  const formData = new FormData();
  for (const [name, value] of Object.entries(fields)) formData.set(name, value);
  return formData;
}

/** The hidden fields the stock dialogs send: the medication as it was shown. */
function shown(medication: ProfileMedication): Record<string, string> {
  const columns = scheduleColumns(medication.schedule);
  return {
    medicationId: medication.id,
    expectedPillsCounted: String(medication.pillsCounted),
    expectedCountedOn: medication.countedOn,
    expectedDailyDose: String(medication.dailyDose),
    expectedPausedOn: medication.pausedOn ?? "",
    expectedScheduleKind: columns.schedule_kind,
    expectedIntervalDays: columns.interval_days === null ? "" : String(columns.interval_days),
    expectedWeekdays: columns.weekdays === null ? "" : String(columns.weekdays),
    expectedScheduleAnchor: columns.schedule_anchor ?? "",
  };
}

function seed(): DemoState {
  return seedDemoState(DEC_9, "en");
}

function medicationNamed(state: DemoState, name: string): ProfileMedication {
  const medication = state.medications.find((m) => m.name.startsWith(name));
  if (!medication) throw new Error(`No sample medication ${name}`);
  return medication;
}

function profileNamed(state: DemoState, name: string) {
  const profile = state.profiles.find((p) => p.name === name);
  if (!profile) throw new Error(`No sample profile ${name}`);
  return profile;
}

const pillsLeftToday = (medication: ProfileMedication) => computeStock(medication, DEC_9).pillsLeft;

describe("demo medication mutations", () => {
  it("adds a medication counted today to the chosen profile", () => {
    const state = seed();
    const me = profileNamed(state, "Me");
    const { state: next, result } = addMedication(
      state,
      form({
        profileId: me.id,
        name: " Omega-3 ",
        packageSize: "60",
        pillsLeft: "45",
        dailyDose: "1",
        scheduleKind: "interval",
        everyDays: "3",
        nextDoseDay: "2026-12-10",
      }),
      DEC_9,
      "en",
    );
    expect(result).toEqual({ status: "success" });
    const added = next.medications.at(-1);
    expect(added).toMatchObject({
      profileId: me.id,
      name: "Omega-3",
      packageSize: 60,
      pillsCounted: 45,
      dailyDose: 1,
      schedule: { kind: "interval", everyDays: 3, anchor: "2026-12-10" },
      countedOn: DEC_9,
      pausedOn: null,
    });
    expect(state.medications.map((m) => m.id)).not.toContain(added?.id);
    // The state passed in is never changed.
    expect(state).toEqual(seed());
  });

  it("returns the server's field errors and leaves the demo unchanged", () => {
    const state = seed();
    const { state: next, result } = addMedication(
      state,
      form({ profileId: profileNamed(state, "Me").id, name: "", packageSize: "0", pillsLeft: "x", dailyDose: "1" }),
      DEC_9,
      "en",
    );
    expect(result.status).toBe("error");
    expect(result.fieldErrors).toMatchObject({
      name: expect.any(String),
      packageSize: expect.any(String),
      pillsLeft: expect.any(String),
    });
    expect(next).toBe(state);
  });

  it("refuses a medication for an unknown profile", () => {
    const state = seed();
    const { result } = addMedication(
      state,
      form({ profileId: UNKNOWN_ID, name: "X", packageSize: "30", pillsLeft: "30", dailyDose: "1" }),
      DEC_9,
      "en",
    );
    expect(result).toEqual({ status: "error", message: GENERIC_ERROR });
  });

  it("adds a package to today's tablets and remembers a new package size", () => {
    const state = seed();
    const metformin = medicationNamed(state, "Metformin");
    const { state: next, result } = addPackage(
      state,
      form({ ...shown(metformin), tablets: "60", packageSize: "120" }),
      DEC_9,
      "en",
    );
    expect(result).toEqual({ status: "success" });
    expect(medicationNamed(next, "Metformin")).toMatchObject({
      pillsCounted: pillsLeftToday(metformin) + 60,
      countedOn: DEC_9,
      packageSize: 120,
    });
  });

  it("applies a stock change once: a second submit of the same screen is stale", () => {
    const state = seed();
    const metformin = medicationNamed(state, "Metformin");
    const fields = form({ ...shown(metformin), tablets: "60" });
    const first = addPackage(state, fields, DEC_9, "en");
    const second = addPackage(first.state, fields, DEC_9, "en");
    expect(second.result).toEqual({ status: "error", message: STALE_ERROR });
    expect(second.state).toBe(first.state);
  });

  it("checks the tablets and the resulting count like the server", () => {
    const state = seed();
    const metformin = medicationNamed(state, "Metformin");
    expect(addPackage(state, form({ ...shown(metformin), tablets: "0" }), DEC_9, "en").result).toMatchObject({
      status: "error",
      fieldErrors: { tablets: expect.any(String) },
    });
    const full = correctPillCount(state, form({ ...shown(metformin), tablets: "9990" }), DEC_9, "en").state;
    expect(
      addPackage(full, form({ ...shown(medicationNamed(full, "Metformin")), tablets: "20" }), DEC_9, "en").result,
    ).toEqual({ status: "error", fieldErrors: { tablets: "That would be more than 9999 tablets" } });
  });

  it("does not restock a paused medication or an unknown one", () => {
    const state = seed();
    const magnesium = medicationNamed(state, "Magnesium");
    expect(addPackage(state, form({ ...shown(magnesium), tablets: "10" }), DEC_9, "en").result).toEqual({
      status: "error",
      message: GENERIC_ERROR,
    });
    const unknown = { ...shown(magnesium), medicationId: UNKNOWN_ID, tablets: "10" };
    expect(correctPillCount(state, form(unknown), DEC_9, "en").result).toEqual({
      status: "error",
      message: GENERIC_ERROR,
    });
  });

  it("corrects the count to exactly the tablets typed, counted today", () => {
    const state = seed();
    const ramipril = medicationNamed(state, "Ramipril");
    const { state: next, result } = correctPillCount(
      state,
      form({ ...shown(ramipril), tablets: "12.5" }),
      DEC_9,
      "en",
    );
    expect(result).toEqual({ status: "success" });
    expect(medicationNamed(next, "Ramipril")).toMatchObject({ pillsCounted: 12.5, countedOn: DEC_9 });
  });

  it("renames without touching the stock, and saves a typed count in manual mode", () => {
    const state = seed();
    const atorvastatin = medicationNamed(state, "Atorvastatin");
    const edit = (fields: Record<string, string>) =>
      editMedication(
        state,
        form({
          ...shown(atorvastatin),
          name: "Atorvastatin 40 mg",
          packageSize: "90",
          dailyDose: "1",
          scheduleKind: "daily",
          pillsMode: "auto",
          pillsLeft: "",
          shownOn: DEC_9,
          ...fields,
        }),
        DEC_9,
        "en",
      );

    const renamed = edit({});
    expect(renamed.result).toEqual({ status: "success" });
    expect(medicationNamed(renamed.state, "Atorvastatin")).toEqual({
      ...atorvastatin,
      name: "Atorvastatin 40 mg",
    });

    const recounted = edit({ pillsMode: "manual", pillsLeft: "33" });
    expect(medicationNamed(recounted.state, "Atorvastatin")).toMatchObject({
      pillsCounted: 33,
      countedOn: DEC_9,
    });

    expect(edit({ name: "" }).result).toMatchObject({ status: "error", fieldErrors: { name: expect.any(String) } });
    expect(edit({ pillsMode: "manual", pillsLeft: "33", shownOn: "2026-12-08" }).result).toEqual({
      status: "error",
      message: DAY_CHANGED_ERROR,
    });
  });

  it("pauses and resumes, and refuses to pause twice", () => {
    const state = seed();
    const cetirizine = medicationNamed(state, "Cetirizine");
    const paused = pauseMedication(state, form(shown(cetirizine)), DEC_9, "en");
    expect(paused.result).toEqual({ status: "success" });
    const pausedMedication = medicationNamed(paused.state, "Cetirizine");
    expect(pausedMedication.pausedOn).toBe(DEC_9);

    expect(pauseMedication(paused.state, form(shown(pausedMedication)), DEC_9, "en").result).toEqual({
      status: "error",
      message: STALE_ERROR,
    });

    const resumed = resumeMedication(paused.state, form(shown(pausedMedication)), DEC_9, "en");
    expect(resumed.result).toEqual({ status: "success" });
    expect(medicationNamed(resumed.state, "Cetirizine")).toMatchObject({ pausedOn: null, countedOn: DEC_9 });
  });

  it("removes a medication, and treats an already removed one as removed", () => {
    const state = seed();
    const ramipril = medicationNamed(state, "Ramipril");
    const { state: next, result } = removeMedication(state, form({ medicationId: ramipril.id }), DEC_9, "en");
    expect(result).toEqual({ status: "success" });
    expect(next.medications.map((m) => m.id)).not.toContain(ramipril.id);
    expect(removeMedication(next, form({ medicationId: ramipril.id }), DEC_9, "en")).toEqual({
      state: next,
      result: { status: "success" },
    });
  });
});

describe("demo profile mutations", () => {
  const profileFields = { name: "Grandma", kind: "parent", avatarColor: "sand", avatar: "grandma" };

  it("creates a profile and returns its id", () => {
    const state = seed();
    const { state: next, result } = createProfile(state, form(profileFields), DEC_9, "en");
    expect(result).toEqual({ status: "success", profileId: expect.any(String) });
    expect(next.profiles.at(-1)).toEqual({
      id: result.profileId,
      name: "Grandma",
      kind: "parent",
      avatarColor: "sand",
      avatar: "grandma",
    });
  });

  it("returns the profile field errors", () => {
    const state = seed();
    const { state: next, result } = createProfile(
      state,
      form({ ...profileFields, name: " ", kind: "me", avatar: "dog" }),
      DEC_9,
      "en",
    );
    expect(result).toEqual({
      status: "error",
      fieldErrors: { name: "Enter a profile name", avatar: "Choose an avatar from the list" },
    });
    expect(next).toBe(state);
  });

  it("updates a profile, an empty avatar meaning no avatar", () => {
    const state = seed();
    const mom = profileNamed(state, "Mom");
    const { state: next, result } = updateProfile(
      state,
      form({ ...profileFields, profileId: mom.id, name: "Mum", avatar: "" }),
      DEC_9,
      "en",
    );
    expect(result).toEqual({ status: "success", profileId: mom.id });
    expect(profileNamed(next, "Mum")).toEqual({
      id: mom.id,
      name: "Mum",
      kind: "parent",
      avatarColor: "sand",
      avatar: null,
    });
    expect(updateProfile(state, form({ ...profileFields, profileId: UNKNOWN_ID }), DEC_9, "en").result).toEqual({
      status: "error",
      message: GENERIC_ERROR,
    });
  });

  it("deletes a profile with its medications", () => {
    const state = seed();
    const dad = profileNamed(state, "Dad");
    const { state: next, result } = deleteProfile(state, form({ profileId: dad.id }), DEC_9, "en");
    expect(result).toEqual({ status: "success" });
    expect(next.profiles.map((p) => p.name)).toEqual(["Mom", "Me"]);
    expect(next.medications.some((m) => m.profileId === dad.id)).toBe(false);
  });
});

describe("demo mutations in Polish", () => {
  it("returns Polish field errors", () => {
    const state = seed();
    const { result } = addMedication(
      state,
      form({ profileId: profileNamed(state, "Me").id, name: "", packageSize: "30", pillsLeft: "10", dailyDose: "1" }),
      DEC_9,
      "pl",
    );
    expect(result).toEqual({
      status: "error",
      fieldErrors: expect.objectContaining({ name: "Wpisz nazwę leku" }),
    });
  });

  it("returns Polish server errors", () => {
    const state = seed();
    const cetirizine = medicationNamed(state, "Cetirizine");
    const paused = pauseMedication(state, form(shown(cetirizine)), DEC_9, "pl");
    // The same screen submitted again: the stock already changed.
    expect(pauseMedication(paused.state, form(shown(cetirizine)), DEC_9, "pl").result).toEqual({
      status: "error",
      message: "Stan leku właśnie się zmienił — sprawdź liczby i spróbuj ponownie.",
    });
    expect(deleteProfile(state, form({ profileId: "not-a-uuid" }), DEC_9, "pl").result).toEqual({
      status: "error",
      message: "Coś poszło nie tak. Spróbuj ponownie.",
    });
  });
});
