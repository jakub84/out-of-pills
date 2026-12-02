/**
 * Pure validation helpers for medications, shared by the client forms and the
 * medication server actions. Limits mirror the checks in
 * `supabase/migrations/*_medications.sql`; safe to import from client components.
 */

import {
  ALL_WEEKDAYS,
  INTERVAL_DAYS_MAX,
  INTERVAL_DAYS_MIN,
  daysBetween,
  normalizeSchedule,
  todayInWarsaw,
  type Schedule,
} from "./stock";

export const MEDICATION_NAME_MAX_LENGTH = 80;
export const PACKAGE_SIZE_MIN = 1;
export const PACKAGE_SIZE_MAX = 1000;
export const PILLS_LEFT_MAX = 9999;
export const DAILY_DOSE_MIN = 0.5;
export const DAILY_DOSE_MAX = 50;
export const PACKAGE_AMOUNT_MIN = 0.5;
export const PACKAGE_AMOUNT_MAX = 1000;

export type MedicationField = "name" | "packageSize" | "pillsLeft" | "dailyDose" | "schedule";
export type MedicationFieldErrors = Partial<Record<MedicationField, string>>;

/**
 * Raw schedule fields from the form (strings). `scheduleKind` is `daily`, `interval` or
 * `weekdays`; missing means daily. `everyDays` and `nextDoseDay` (`YYYY-MM-DD`) are read for
 * `interval`, `weekdays` (the weekday bitmask, Mon = 1 … Sun = 64) for `weekdays`.
 */
export type ScheduleInput = {
  scheduleKind?: string;
  everyDays?: string;
  nextDoseDay?: string;
  weekdays?: string;
};

/** Raw form values, as typed (strings). */
export type MedicationInput = Record<Exclude<MedicationField, "schedule">, string> & ScheduleInput;

/** Validated values, ready to insert. */
export type MedicationValues = {
  name: string;
  packageSize: number;
  pillsLeft: number;
  dailyDose: number;
  schedule: Schedule;
};

// Digits with an optional decimal part; a comma is accepted as the decimal separator.
const AMOUNT_PATTERN = /^\d+(?:[.,]\d+)?$/;

/** Parses a typed, non-negative amount ("12", "12.5", "12,5"); null when it is not a number. */
export function parseAmount(value: string): number | null {
  const trimmed = value.trim();
  if (!AMOUNT_PATTERN.test(trimmed)) return null;
  const amount = Number(trimmed.replace(",", "."));
  return Number.isFinite(amount) ? amount : null;
}

function isHalfMultiple(amount: number): boolean {
  return Number.isInteger(amount * 2);
}

/** Returns an error message, or `undefined` when the medication name is acceptable. */
export function validateMedicationName(name: string): string | undefined {
  const trimmed = name.trim();
  if (!trimmed) return "Enter the medication name";
  // Code points, like Postgres char_length().
  if (Array.from(trimmed).length > MEDICATION_NAME_MAX_LENGTH) {
    return `Use at most ${MEDICATION_NAME_MAX_LENGTH} characters`;
  }
  return undefined;
}

/** Tablets in a full package: a whole number from 1 to 1000. */
export function validatePackageSize(value: string): string | undefined {
  if (!value.trim()) return "Enter how many tablets a full package has";
  const amount = parseAmount(value);
  if (
    amount === null ||
    !Number.isInteger(amount) ||
    amount < PACKAGE_SIZE_MIN ||
    amount > PACKAGE_SIZE_MAX
  ) {
    return `Use a whole number from ${PACKAGE_SIZE_MIN} to ${PACKAGE_SIZE_MAX}`;
  }
  return undefined;
}

/** Tablets left now: 0 to 9999, whole or half tablets. */
export function validatePillsLeft(value: string): string | undefined {
  if (!value.trim()) return "Enter how many tablets are left";
  const amount = parseAmount(value);
  if (amount === null || amount > PILLS_LEFT_MAX) {
    return `Use a number from 0 to ${PILLS_LEFT_MAX}`;
  }
  if (!isHalfMultiple(amount)) return "Use whole or half tablets, e.g. 12 or 12.5";
  return undefined;
}

/**
 * Tablets per dose day: 0.5 to 50, whole or half tablets. `scheduleKind` only picks the
 * wording: "a day" for daily (or missing), "per dose" otherwise.
 */
export function validateDailyDose(value: string, scheduleKind?: string): string | undefined {
  if (!value.trim()) {
    return isDailyKind(scheduleKind) ? "Enter how many tablets a day" : "Enter how many tablets per dose";
  }
  const amount = parseAmount(value);
  if (amount === null || amount < DAILY_DOSE_MIN || amount > DAILY_DOSE_MAX) {
    return `Use a number from ${DAILY_DOSE_MIN} to ${DAILY_DOSE_MAX}`;
  }
  if (!isHalfMultiple(amount)) return "Use whole or half tablets, e.g. 1 or 1.5";
  return undefined;
}

/** Tablets added from a package: 0.5 to 1000, whole or half tablets. */
export function validatePackageAmount(value: string): string | undefined {
  if (!value.trim()) return "Enter how many tablets you added";
  const amount = parseAmount(value);
  if (amount === null || amount < PACKAGE_AMOUNT_MIN || amount > PACKAGE_AMOUNT_MAX) {
    return `Use a number from ${PACKAGE_AMOUNT_MIN} to ${PACKAGE_AMOUNT_MAX}`;
  }
  if (!isHalfMultiple(amount)) return "Use whole or half tablets, e.g. 30 or 30.5";
  return undefined;
}

/** The stock a restock would produce must still fit the 9999-tablet limit. */
export function validateResultingCount(pillsCounted: number): string | undefined {
  if (pillsCounted > PILLS_LEFT_MAX) {
    return `That would be more than ${PILLS_LEFT_MAX} tablets`;
  }
  return undefined;
}

function isDailyKind(scheduleKind: string | undefined): boolean {
  return scheduleKind === undefined || scheduleKind === "" || scheduleKind === "daily";
}

const WHOLE_NUMBER_PATTERN = /^\d+$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * Validates the schedule fields against `today` (Warsaw, `YYYY-MM-DD`): either the
 * schedule (all seven weekdays become daily) or the error to show under the schedule.
 * The next dose day of an every-N-days schedule is one of today … today + N − 1.
 */
export function validateSchedule(
  input: ScheduleInput,
  today: string,
): { ok: true; schedule: Schedule } | { ok: false; error: string } {
  const kind = input.scheduleKind;
  if (isDailyKind(kind)) return { ok: true, schedule: { kind: "daily" } };

  if (kind === "interval") {
    const everyDaysInput = (input.everyDays ?? "").trim();
    const everyDays = WHOLE_NUMBER_PATTERN.test(everyDaysInput) ? Number(everyDaysInput) : NaN;
    if (!(everyDays >= INTERVAL_DAYS_MIN && everyDays <= INTERVAL_DAYS_MAX)) {
      return {
        ok: false,
        error: `Use a whole number of days from ${INTERVAL_DAYS_MIN} to ${INTERVAL_DAYS_MAX}`,
      };
    }
    const nextDoseDay = (input.nextDoseDay ?? "").trim();
    if (
      !DATE_PATTERN.test(nextDoseDay) ||
      daysBetween(today, nextDoseDay) < 0 ||
      daysBetween(today, nextDoseDay) > everyDays - 1
    ) {
      return { ok: false, error: "Choose the next dose day" };
    }
    return { ok: true, schedule: { kind: "interval", everyDays, anchor: nextDoseDay } };
  }

  if (kind === "weekdays") {
    const daysInput = (input.weekdays ?? "").trim();
    const days = WHOLE_NUMBER_PATTERN.test(daysInput) ? Number(daysInput) : NaN;
    if (!(days >= 1 && days <= ALL_WEEKDAYS)) {
      return { ok: false, error: "Choose at least one day" };
    }
    return { ok: true, schedule: normalizeSchedule({ kind: "weekdays", days }) };
  }

  return { ok: false, error: "Choose how often the tablets are taken" };
}

/**
 * Validates all fields at once: either the field errors, or the parsed values.
 * The name is returned trimmed. `today` (Warsaw) bounds the next dose day.
 */
export function validateMedication(
  input: MedicationInput,
  today: string = todayInWarsaw(),
): { ok: true; values: MedicationValues } | { ok: false; fieldErrors: MedicationFieldErrors } {
  const schedule = validateSchedule(input, today);
  const fieldErrors: MedicationFieldErrors = {
    name: validateMedicationName(input.name),
    packageSize: validatePackageSize(input.packageSize),
    pillsLeft: validatePillsLeft(input.pillsLeft),
    dailyDose: validateDailyDose(input.dailyDose, input.scheduleKind),
    schedule: schedule.ok ? undefined : schedule.error,
  };
  if (
    !schedule.ok ||
    fieldErrors.name ||
    fieldErrors.packageSize ||
    fieldErrors.pillsLeft ||
    fieldErrors.dailyDose
  ) {
    return { ok: false, fieldErrors };
  }
  return {
    ok: true,
    values: {
      name: input.name.trim(),
      // Non-null: validated above.
      packageSize: parseAmount(input.packageSize) as number,
      pillsLeft: parseAmount(input.pillsLeft) as number,
      dailyDose: parseAmount(input.dailyDose) as number,
      schedule: schedule.schedule,
    },
  };
}

/**
 * Pills left in the edit form: `auto` lets the server work them out from the stored
 * stock and the new dose; `manual` saves the typed number as is.
 */
export type EditPillsMode = "auto" | "manual";

/** Raw edit-form values, as typed (strings); `pillsLeft` is ignored in `auto` mode. */
export type MedicationEditInput = {
  name: string;
  packageSize: string;
  dailyDose: string;
  pillsMode: EditPillsMode;
  pillsLeft: string;
} & ScheduleInput;

/** Validated edit values; `pillsLeft` is null in `auto` mode. */
export type MedicationEditValues = {
  name: string;
  packageSize: number;
  dailyDose: number;
  pillsLeft: number | null;
  schedule: Schedule;
};

/**
 * Validates the edit form with the add-medication field rules: either the field errors,
 * or the parsed values. Pills left are checked only in `manual` mode. The name is
 * returned trimmed. `today` (Warsaw) bounds the next dose day.
 */
export function validateMedicationEdit(
  input: MedicationEditInput,
  today: string = todayInWarsaw(),
): { ok: true; values: MedicationEditValues } | { ok: false; fieldErrors: MedicationFieldErrors } {
  const manual = input.pillsMode === "manual";
  const schedule = validateSchedule(input, today);
  const fieldErrors: MedicationFieldErrors = {
    name: validateMedicationName(input.name),
    packageSize: validatePackageSize(input.packageSize),
    pillsLeft: manual ? validatePillsLeft(input.pillsLeft) : undefined,
    dailyDose: validateDailyDose(input.dailyDose, input.scheduleKind),
    schedule: schedule.ok ? undefined : schedule.error,
  };
  if (
    !schedule.ok ||
    fieldErrors.name ||
    fieldErrors.packageSize ||
    fieldErrors.pillsLeft ||
    fieldErrors.dailyDose
  ) {
    return { ok: false, fieldErrors };
  }
  return {
    ok: true,
    values: {
      name: input.name.trim(),
      // Non-null: validated above.
      packageSize: parseAmount(input.packageSize) as number,
      dailyDose: parseAmount(input.dailyDose) as number,
      pillsLeft: manual ? (parseAmount(input.pillsLeft) as number) : null,
      schedule: schedule.schedule,
    },
  };
}
