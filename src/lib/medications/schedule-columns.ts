// Maps a dosage schedule to and from the medications table's schedule columns
// (supabase/migrations/*_medications_schedule.sql). Pure; safe to import anywhere.

import {
  ALL_WEEKDAYS,
  INTERVAL_DAYS_MAX,
  INTERVAL_DAYS_MIN,
  type Schedule,
} from "./stock";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

export type ScheduleColumns = {
  schedule_kind: "daily" | "interval" | "weekdays";
  interval_days: number | null;
  weekdays: number | null;
  schedule_anchor: string | null;
};

/** The four column values that store `schedule`; the unused ones are null. */
export function scheduleColumns(schedule: Schedule): ScheduleColumns {
  switch (schedule.kind) {
    case "daily":
      return { schedule_kind: "daily", interval_days: null, weekdays: null, schedule_anchor: null };
    case "interval":
      return {
        schedule_kind: "interval",
        interval_days: schedule.everyDays,
        weekdays: null,
        schedule_anchor: schedule.anchor,
      };
    case "weekdays":
      return { schedule_kind: "weekdays", interval_days: null, weekdays: schedule.days, schedule_anchor: null };
  }
}

/**
 * The schedule stored in the four columns, or null when they do not describe a valid one
 * (the database checks prevent that for stored rows; hidden form fields may be tampered).
 */
export function scheduleFromColumns(columns: {
  schedule_kind: string;
  interval_days: number | null;
  weekdays: number | null;
  schedule_anchor: string | null;
}): Schedule | null {
  const { schedule_kind: kind, interval_days: everyDays, weekdays: days, schedule_anchor: anchor } = columns;
  if (kind === "daily") {
    return everyDays === null && days === null && anchor === null ? { kind: "daily" } : null;
  }
  if (kind === "interval") {
    if (
      everyDays === null ||
      !Number.isInteger(everyDays) ||
      everyDays < INTERVAL_DAYS_MIN ||
      everyDays > INTERVAL_DAYS_MAX ||
      anchor === null ||
      !DATE_PATTERN.test(anchor) ||
      days !== null
    ) {
      return null;
    }
    return { kind: "interval", everyDays, anchor };
  }
  if (kind === "weekdays") {
    if (
      days === null ||
      !Number.isInteger(days) ||
      days < 1 ||
      days >= ALL_WEEKDAYS ||
      everyDays !== null ||
      anchor !== null
    ) {
      return null;
    }
    return { kind: "weekdays", days };
  }
  return null;
}

/** Whether two schedules are stored with exactly the same column values. */
export function sameColumns(a: Schedule, b: Schedule): boolean {
  const x = scheduleColumns(a);
  const y = scheduleColumns(b);
  return (
    x.schedule_kind === y.schedule_kind &&
    x.interval_days === y.interval_days &&
    x.weekdays === y.weekdays &&
    x.schedule_anchor === y.schedule_anchor
  );
}
