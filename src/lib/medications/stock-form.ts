// The stock dialogs' hidden baseline fields and the messages for a request that cannot be
// applied. Pure; shared by the server actions and the demo, so both refuse the same requests.

import { readField } from "@/lib/auth/validation";
import { sameColumns, scheduleFromColumns } from "./schedule-columns";
import type { StockInput } from "./stock";
import { parseAmount } from "./validation";

export const GENERIC_ERROR = "Something went wrong. Please try again.";
export const STALE_ERROR = "The stock just changed — check the numbers and try again.";
export const DAY_CHANGED_ERROR = "The day just changed — check the numbers and try again.";

export const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** The stored state the user was shown, sent back by the form's hidden baseline fields. */
export type Baseline = Required<StockInput> & { medicationId: string };

function isHalfStep(amount: number): boolean {
  return Number.isInteger(amount * 2);
}

/** A whole number from a hidden field; null when empty, NaN when malformed. */
function optionalWholeNumber(value: string): number | null {
  if (value === "") return null;
  return /^\d+$/.test(value) ? Number(value) : NaN;
}

/** The schedule fields of the add and edit forms, as typed. */
export function readScheduleInput(formData: FormData) {
  return {
    scheduleKind: readField(formData, "scheduleKind"),
    everyDays: readField(formData, "everyDays"),
    nextDoseDay: readField(formData, "nextDoseDay"),
    weekdays: readField(formData, "weekdays"),
  };
}

/** Reads the hidden baseline fields; null when any is missing or malformed. */
export function readBaseline(formData: FormData): Baseline | null {
  const medicationId = readField(formData, "medicationId");
  const pillsCounted = parseAmount(readField(formData, "expectedPillsCounted"));
  const countedOn = readField(formData, "expectedCountedOn");
  const dailyDose = parseAmount(readField(formData, "expectedDailyDose"));
  // Empty when the medication was shown as not paused.
  const pausedOn = readField(formData, "expectedPausedOn");
  // The schedule columns as shown; the unused ones are empty.
  const schedule = scheduleFromColumns({
    schedule_kind: readField(formData, "expectedScheduleKind"),
    interval_days: optionalWholeNumber(readField(formData, "expectedIntervalDays")),
    weekdays: optionalWholeNumber(readField(formData, "expectedWeekdays")),
    schedule_anchor: readField(formData, "expectedScheduleAnchor") || null,
  });
  if (
    !UUID_PATTERN.test(medicationId) ||
    pillsCounted === null ||
    !isHalfStep(pillsCounted) ||
    !DATE_PATTERN.test(countedOn) ||
    dailyDose === null ||
    dailyDose <= 0 ||
    !isHalfStep(dailyDose) ||
    (pausedOn !== "" && !DATE_PATTERN.test(pausedOn)) ||
    schedule === null
  ) {
    return null;
  }
  return { medicationId, pillsCounted, countedOn, dailyDose, pausedOn: pausedOn || null, schedule };
}

/** Whether the stored count, count day, dose, pause state and schedule are the ones shown. */
export function matchesBaseline(stored: Required<StockInput>, baseline: Baseline): boolean {
  return (
    stored.pillsCounted === baseline.pillsCounted &&
    stored.countedOn === baseline.countedOn &&
    stored.dailyDose === baseline.dailyDose &&
    stored.pausedOn === baseline.pausedOn &&
    sameColumns(stored.schedule, baseline.schedule)
  );
}
