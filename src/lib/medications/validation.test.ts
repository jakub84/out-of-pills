import { describe, expect, it } from "vitest";

import {
  parseAmount,
  validateDailyDose,
  validateMedication,
  validateMedicationEdit,
  validateMedicationName,
  validatePackageAmount,
  validatePackageSize,
  validatePillsLeft,
  validateResultingCount,
  validateSchedule,
} from "@/lib/medications/validation";

describe("parseAmount", () => {
  it("parses whole, half and comma-decimal amounts", () => {
    expect(parseAmount("18")).toBe(18);
    expect(parseAmount(" 12.5 ")).toBe(12.5);
    expect(parseAmount("1,5")).toBe(1.5);
  });

  it("rejects non-numbers, negatives and exponents", () => {
    for (const value of ["", "abc", "-1", "1e3", "1.", ".5", "1.5.5"]) {
      expect(parseAmount(value)).toBeNull();
    }
  });
});

describe("validateMedicationName", () => {
  it("requires a non-blank name", () => {
    expect(validateMedicationName("", "en")).toBe("Enter the medication name");
    expect(validateMedicationName("   ", "en")).toBe("Enter the medication name");
  });

  it("accepts 1 to 80 characters after trimming", () => {
    expect(validateMedicationName("B", "en")).toBeUndefined();
    expect(validateMedicationName(`  ${"a".repeat(80)}  `, "en")).toBeUndefined();
    expect(validateMedicationName("a".repeat(81), "en")).toBe("Use at most 80 characters");
  });
});

describe("validatePackageSize", () => {
  it("accepts whole numbers from 1 to 1000", () => {
    expect(validatePackageSize("1", "en")).toBeUndefined();
    expect(validatePackageSize("30", "en")).toBeUndefined();
    expect(validatePackageSize("1000", "en")).toBeUndefined();
  });

  it("rejects empty, 0, 1001 and fractions", () => {
    expect(validatePackageSize("", "en")).toBeDefined();
    expect(validatePackageSize("0", "en")).toBeDefined();
    expect(validatePackageSize("1001", "en")).toBeDefined();
    expect(validatePackageSize("28.5", "en")).toBeDefined();
  });
});

describe("validatePillsLeft", () => {
  it("accepts 0 to 9999 in halves", () => {
    expect(validatePillsLeft("0", "en")).toBeUndefined();
    expect(validatePillsLeft("18", "en")).toBeUndefined();
    expect(validatePillsLeft("17.5", "en")).toBeUndefined();
    expect(validatePillsLeft("9999", "en")).toBeUndefined();
  });

  it("rejects empty, negative, above 9999 and non-halves", () => {
    expect(validatePillsLeft("", "en")).toBeDefined();
    expect(validatePillsLeft("-1", "en")).toBeDefined();
    expect(validatePillsLeft("9999.5", "en")).toBeDefined();
    expect(validatePillsLeft("10000", "en")).toBeDefined();
    expect(validatePillsLeft("0.3", "en")).toBeDefined();
  });
});

describe("validateDailyDose", () => {
  it("accepts 0.5 to 50 in halves", () => {
    expect(validateDailyDose("0.5", "en")).toBeUndefined();
    expect(validateDailyDose("1.5", "en")).toBeUndefined();
    expect(validateDailyDose("50", "en")).toBeUndefined();
  });

  it("rejects empty, 0, 0.3 and 50.5", () => {
    expect(validateDailyDose("", "en")).toBeDefined();
    expect(validateDailyDose("0", "en")).toBeDefined();
    expect(validateDailyDose("0.3", "en")).toBeDefined();
    expect(validateDailyDose("50.5", "en")).toBeDefined();
  });
});

describe("validatePackageAmount", () => {
  it("accepts 0.5 to 1000 in halves, with a comma decimal", () => {
    expect(validatePackageAmount("0.5", "en")).toBeUndefined();
    expect(validatePackageAmount("30", "en")).toBeUndefined();
    expect(validatePackageAmount("30,5", "en")).toBeUndefined();
    expect(validatePackageAmount("1000", "en")).toBeUndefined();
  });

  it("rejects empty, 0, 1000.5 and non-numbers with the range message", () => {
    expect(validatePackageAmount("", "en")).toBeDefined();
    expect(validatePackageAmount("0", "en")).toBe("Use a number from 0.5 to 1000");
    expect(validatePackageAmount("1000.5", "en")).toBe("Use a number from 0.5 to 1000");
    expect(validatePackageAmount("-1", "en")).toBe("Use a number from 0.5 to 1000");
    expect(validatePackageAmount("abc", "en")).toBe("Use a number from 0.5 to 1000");
  });

  it("rejects non-halves", () => {
    expect(validatePackageAmount("1.3", "en")).toBe("Use whole or half tablets, e.g. 30 or 30.5");
    expect(validatePackageAmount("30.25", "en")).toBe("Use whole or half tablets, e.g. 30 or 30.5");
  });
});

describe("validateResultingCount", () => {
  it("accepts up to 9999 tablets", () => {
    expect(validateResultingCount(0, "en")).toBeUndefined();
    expect(validateResultingCount(9999, "en")).toBeUndefined();
  });

  it("rejects anything above 9999", () => {
    expect(validateResultingCount(9999.5, "en")).toBe("That would be more than 9999 tablets");
    expect(validateResultingCount(10000, "en")).toBe("That would be more than 9999 tablets");
  });
});

describe("validateMedication", () => {
  it("returns trimmed name and numeric values when valid", () => {
    expect(
      validateMedication({
        name: "  Bisocard 5 mg ",
        packageSize: "30",
        pillsLeft: "18",
        dailyDose: "2",
      }, "en"),
    ).toEqual({
      ok: true,
      values: { name: "Bisocard 5 mg", packageSize: 30, pillsLeft: 18, dailyDose: 2, schedule: { kind: "daily" } },
    });
  });

  it("returns an error per invalid field", () => {
    const result = validateMedication({ name: "", packageSize: "0", pillsLeft: "5", dailyDose: "0.3" }, "en");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.fieldErrors.name).toBe("Enter the medication name");
    expect(result.fieldErrors.packageSize).toBeDefined();
    expect(result.fieldErrors.pillsLeft).toBeUndefined();
    expect(result.fieldErrors.dailyDose).toBeDefined();
  });
});

describe("validateMedicationEdit", () => {
  const valid = { name: "  Bisocard 5 mg ", packageSize: "30", dailyDose: "1.5" };

  it("returns trimmed name, numeric values and no pills left in auto mode", () => {
    expect(validateMedicationEdit({ ...valid, pillsMode: "auto", pillsLeft: "" }, "en")).toEqual({
      ok: true,
      values: { name: "Bisocard 5 mg", packageSize: 30, dailyDose: 1.5, pillsLeft: null, schedule: { kind: "daily" } },
    });
  });

  it("ignores pills left in auto mode, even when invalid", () => {
    const result = validateMedicationEdit({ ...valid, pillsMode: "auto", pillsLeft: "abc" }, "en");
    expect(result).toEqual({
      ok: true,
      values: { name: "Bisocard 5 mg", packageSize: 30, dailyDose: 1.5, pillsLeft: null, schedule: { kind: "daily" } },
    });
  });

  it("returns the typed pills left in manual mode, zero and halves included", () => {
    expect(validateMedicationEdit({ ...valid, pillsMode: "manual", pillsLeft: "12,5" }, "en")).toEqual({
      ok: true,
      values: { name: "Bisocard 5 mg", packageSize: 30, dailyDose: 1.5, pillsLeft: 12.5, schedule: { kind: "daily" } },
    });
    expect(validateMedicationEdit({ ...valid, pillsMode: "manual", pillsLeft: "0" }, "en")).toEqual({
      ok: true,
      values: { name: "Bisocard 5 mg", packageSize: 30, dailyDose: 1.5, pillsLeft: 0, schedule: { kind: "daily" } },
    });
  });

  it("requires a valid pills left in manual mode", () => {
    const empty = validateMedicationEdit({ ...valid, pillsMode: "manual", pillsLeft: "" }, "en");
    expect(empty.ok).toBe(false);
    if (empty.ok) return;
    expect(empty.fieldErrors.pillsLeft).toBe("Enter how many tablets are left");

    const tooMany = validateMedicationEdit({ ...valid, pillsMode: "manual", pillsLeft: "10000" }, "en");
    expect(tooMany.ok).toBe(false);
    if (tooMany.ok) return;
    expect(tooMany.fieldErrors.pillsLeft).toBe("Use a number from 0 to 9999");
  });

  it("returns an error per invalid field", () => {
    const result = validateMedicationEdit({
      name: "",
      packageSize: "0",
      dailyDose: "0.3",
      pillsMode: "manual",
      pillsLeft: "0.3",
    }, "en");
    expect(result.ok).toBe(false);
    if (result.ok) return;
    expect(result.fieldErrors.name).toBe("Enter the medication name");
    expect(result.fieldErrors.packageSize).toBeDefined();
    expect(result.fieldErrors.dailyDose).toBeDefined();
    expect(result.fieldErrors.pillsLeft).toBeDefined();
  });
});

describe("validateSchedule", () => {
  const today = "2026-11-25"; // a Wednesday

  it("treats a missing or empty kind as daily", () => {
    expect(validateSchedule({}, today, "en")).toEqual({ ok: true, schedule: { kind: "daily" } });
    expect(validateSchedule({ scheduleKind: "" }, today, "en")).toEqual({ ok: true, schedule: { kind: "daily" } });
    expect(validateSchedule({ scheduleKind: "daily", everyDays: "abc" }, today, "en")).toEqual({
      ok: true,
      schedule: { kind: "daily" },
    });
  });

  it("accepts every 2 to 14 days with the next dose day from today to today + N - 1", () => {
    expect(
      validateSchedule({ scheduleKind: "interval", everyDays: "3", nextDoseDay: "2026-11-25" }, today, "en"),
    ).toEqual({ ok: true, schedule: { kind: "interval", everyDays: 3, anchor: "2026-11-25" } });
    expect(
      validateSchedule({ scheduleKind: "interval", everyDays: "3", nextDoseDay: "2026-11-27" }, today, "en"),
    ).toEqual({ ok: true, schedule: { kind: "interval", everyDays: 3, anchor: "2026-11-27" } });
    expect(
      validateSchedule({ scheduleKind: "interval", everyDays: "14", nextDoseDay: "2026-12-08" }, today, "en").ok,
    ).toBe(true);
  });

  it("rejects an every-N-days count outside 2 to 14 or not whole", () => {
    for (const everyDays of ["", "1", "15", "2.5", "abc", "-3"]) {
      expect(
        validateSchedule({ scheduleKind: "interval", everyDays, nextDoseDay: today }, today, "en"),
      ).toEqual({ ok: false, error: "Use a whole number of days from 2 to 14" });
    }
  });

  it("rejects a next dose day before today, from today + N on, or malformed", () => {
    for (const nextDoseDay of ["2026-11-24", "2026-11-28", "", "25.11.2026"]) {
      expect(
        validateSchedule({ scheduleKind: "interval", everyDays: "3", nextDoseDay }, today, "en"),
      ).toEqual({ ok: false, error: "Choose the next dose day" });
    }
  });

  it("accepts chosen weekdays and saves all seven as daily", () => {
    expect(validateSchedule({ scheduleKind: "weekdays", weekdays: "9" }, today, "en")).toEqual({
      ok: true,
      schedule: { kind: "weekdays", days: 9 },
    });
    expect(validateSchedule({ scheduleKind: "weekdays", weekdays: "127" }, today, "en")).toEqual({
      ok: true,
      schedule: { kind: "daily" },
    });
  });

  it("requires at least one valid weekday", () => {
    for (const weekdays of ["", "0", "128", "1.5", "abc"]) {
      expect(validateSchedule({ scheduleKind: "weekdays", weekdays }, today, "en")).toEqual({
        ok: false,
        error: "Choose at least one day",
      });
    }
  });

  it("rejects an unknown kind", () => {
    expect(validateSchedule({ scheduleKind: "monthly" }, today, "en")).toEqual({
      ok: false,
      error: "Choose how often the tablets are taken",
    });
  });
});

describe("schedule in validateMedication and validateMedicationEdit", () => {
  const today = "2026-11-25";
  const add = { name: "Vitamin D", packageSize: "30", pillsLeft: "10", dailyDose: "1" };
  const edit = { name: "Vitamin D", packageSize: "30", dailyDose: "1", pillsMode: "auto" as const, pillsLeft: "" };

  it("returns the validated schedule", () => {
    expect(validateMedication({ ...add, scheduleKind: "weekdays", weekdays: "9" }, "en", today)).toEqual({
      ok: true,
      values: { name: "Vitamin D", packageSize: 30, pillsLeft: 10, dailyDose: 1, schedule: { kind: "weekdays", days: 9 } },
    });
    expect(
      validateMedicationEdit({ ...edit, scheduleKind: "interval", everyDays: "2", nextDoseDay: "2026-11-26" }, "en", today),
    ).toEqual({
      ok: true,
      values: {
        name: "Vitamin D",
        packageSize: 30,
        dailyDose: 1,
        pillsLeft: null,
        schedule: { kind: "interval", everyDays: 2, anchor: "2026-11-26" },
      },
    });
  });

  it("reports a schedule error under `schedule`", () => {
    const added = validateMedication({ ...add, scheduleKind: "weekdays", weekdays: "0" }, "en", today);
    expect(added).toEqual({ ok: false, fieldErrors: expect.objectContaining({ schedule: "Choose at least one day" }) });
    const edited = validateMedicationEdit({ ...edit, scheduleKind: "interval", everyDays: "20" }, "en", today);
    expect(edited).toEqual({
      ok: false,
      fieldErrors: expect.objectContaining({ schedule: "Use a whole number of days from 2 to 14" }),
    });
  });

  it("asks for tablets per dose when the schedule is not daily", () => {
    const daily = validateMedication({ ...add, dailyDose: "" }, "en", today);
    expect(daily.ok ? undefined : daily.fieldErrors.dailyDose).toBe("Enter how many tablets a day");
    const weekly = validateMedication({ ...add, dailyDose: "", scheduleKind: "weekdays", weekdays: "1" }, "en", today);
    expect(weekly.ok ? undefined : weekly.fieldErrors.dailyDose).toBe("Enter how many tablets per dose");
  });
});

describe("validation in Polish", () => {
  const today = "2026-11-25";

  it("asks for the fields in Polish", () => {
    expect(validateMedicationName("", "pl")).toBe("Wpisz nazwę leku");
    expect(validateMedicationName("a".repeat(81), "pl")).toBe("Użyj najwyżej 80 znaków");
    expect(validatePackageSize("0", "pl")).toBe("Podaj liczbę całkowitą od 1 do 1000");
    expect(validatePillsLeft("", "pl")).toBe("Wpisz, ile tabletek zostało");
    expect(validateDailyDose("", "pl")).toBe("Wpisz, ile tabletek dziennie");
    expect(validateDailyDose("", "pl", "weekdays")).toBe("Wpisz, ile tabletek na dawkę");
  });

  it("formats numbers with a decimal comma", () => {
    expect(validateDailyDose("51", "pl")).toBe("Podaj liczbę od 0,5 do 50");
    expect(validatePillsLeft("0.3", "pl")).toBe("Podaj całe lub połówki tabletek, np. 12 lub 12,5");
    expect(validatePackageAmount("1.3", "pl")).toBe("Podaj całe lub połówki tabletek, np. 30 lub 30,5");
    expect(validateResultingCount(10000, "pl")).toBe("To byłoby ponad 9999 tabletek");
  });

  it("explains schedule errors in Polish", () => {
    expect(validateSchedule({ scheduleKind: "interval", everyDays: "1" }, today, "pl")).toEqual({
      ok: false,
      error: "Podaj całkowitą liczbę dni od 2 do 14",
    });
    expect(validateSchedule({ scheduleKind: "weekdays", weekdays: "0" }, today, "pl")).toEqual({
      ok: false,
      error: "Wybierz co najmniej jeden dzień",
    });
  });

  it("returns Polish field errors from validateMedication", () => {
    const result = validateMedication({ name: "", packageSize: "30", pillsLeft: "5", dailyDose: "1" }, "pl", today);
    expect(result).toEqual({ ok: false, fieldErrors: expect.objectContaining({ name: "Wpisz nazwę leku" }) });
  });
});
