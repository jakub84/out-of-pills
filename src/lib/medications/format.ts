// English (en-GB) display of calendar dates and tablet counts. Dates are plain
// `YYYY-MM-DD` Warsaw calendar days, formatted at UTC midnight so the viewer's
// own time zone cannot shift the day.

import { normalizeSchedule, type Schedule } from "./stock";

type DateStyle = "short" | "long";

function dateParts(date: string, month: DateStyle, weekday: DateStyle = "short") {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    weekday,
    day: "numeric",
    month,
  }).formatToParts(new Date(`${date}T00:00:00Z`));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return { weekday: part("weekday"), day: part("day"), month: part("month") };
}

/** "Fri 13 Nov" */
export function formatShortDate(date: string): string {
  const { weekday, day, month } = dateParts(date, "short");
  return `${weekday} ${day} ${month}`;
}

/** "Fri, 13 November" */
export function formatLongDate(date: string): string {
  const { weekday, day, month } = dateParts(date, "long");
  return `${weekday}, ${day} ${month}`;
}

/** "Friday, 13 November" */
export function formatFullDate(date: string): string {
  const { weekday, day, month } = dateParts(date, "long", "long");
  return `${weekday}, ${day} ${month}`;
}

/** Parts of the card's date tile: { weekday: "Friday", dayMonth: "13.11" } (5 March → "5.03"). */
export function dateTileParts(date: string): { weekday: string; dayMonth: string } {
  const [, month, day] = date.split("-");
  return { weekday: dateParts(date, "long", "long").weekday, dayMonth: `${Number(day)}.${month}` };
}

/** Tablet count with halves as "1.5". */
export function formatTablets(amount: number): string {
  return String(amount);
}

/** en-GB short weekday names, Monday first, in weekday-bit order (Mon = 1 … Sun = 64). */
export const WEEKDAY_SHORT_NAMES = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

/** "2 tabl. daily", "1 tabl. every 3 days", "1 tabl. on Mon, Thu" (all seven days read as daily). */
export function formatDosage(dose: number, schedule: Schedule): string {
  const amount = `${formatTablets(dose)} tabl.`;
  const s = normalizeSchedule(schedule);
  if (s.kind === "interval") return `${amount} every ${s.everyDays} days`;
  if (s.kind === "weekdays") {
    const days = WEEKDAY_SHORT_NAMES.filter((_, index) => s.days & (1 << index));
    return `${amount} on ${days.join(", ")}`;
  }
  return `${amount} daily`;
}

/** "1 day" / "9 days" */
export function formatDays(days: number): string {
  return `${days} ${days === 1 ? "day" : "days"}`;
}
