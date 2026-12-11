// Display of calendar dates, tablet counts and dosage in the page's language (en-GB or
// pl-PL). Dates are plain `YYYY-MM-DD` Warsaw calendar days, formatted at UTC midnight so
// the viewer's own time zone cannot shift the day.

import { getMessages } from "@/lib/i18n";
import { formatNumber, intlTag, plural } from "@/lib/i18n/format";
import type { Locale } from "@/lib/i18n/locales";
import { normalizeSchedule, type Schedule } from "./stock";

type DateStyle = "short" | "long";

/**
 * Weekday, day and month of the whole date as `Intl` formats it, so Polish months come in the
 * genitive ("13 listopada"); each format below only picks the separators.
 */
function dateParts(date: string, locale: Locale, month: DateStyle, weekday: DateStyle = "short") {
  const parts = new Intl.DateTimeFormat(intlTag(locale), {
    timeZone: "UTC",
    weekday,
    day: "numeric",
    month,
  }).formatToParts(new Date(`${date}T00:00:00Z`));
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return { weekday: part("weekday"), day: part("day"), month: part("month") };
}

/** "Fri 13 Nov" / "pt. 13 lis" */
export function formatShortDate(date: string, locale: Locale): string {
  const { weekday, day, month } = dateParts(date, locale, "short");
  return `${weekday} ${day} ${month}`;
}

/** "Fri, 13 November" / "pt., 13 listopada" */
export function formatLongDate(date: string, locale: Locale): string {
  const { weekday, day, month } = dateParts(date, locale, "long");
  return `${weekday}, ${day} ${month}`;
}

/** "Friday, 13 November" / "piątek, 13 listopada" */
export function formatFullDate(date: string, locale: Locale): string {
  const { weekday, day, month } = dateParts(date, locale, "long", "long");
  return `${weekday}, ${day} ${month}`;
}

/**
 * Parts of the card's date tile: { weekday: "Friday", dayMonth: "13.11" } (5 March → "5.03");
 * Polish: { weekday: "piątek", dayMonth: "13.11" }.
 */
export function dateTileParts(date: string, locale: Locale): { weekday: string; dayMonth: string } {
  const [, month, day] = date.split("-");
  return {
    weekday: dateParts(date, locale, "long", "long").weekday,
    dayMonth: `${Number(day)}.${month}`,
  };
}

/** Tablet count with halves as "1.5" / "1,5". */
export function formatTablets(amount: number, locale: Locale): string {
  return formatNumber(locale, amount);
}

/** Short weekday names, Monday first, in weekday-bit order (Mon = 1 … Sun = 64). */
export function weekdayShortNames(locale: Locale): readonly string[] {
  return getMessages(locale).format.weekdaysShort;
}

/**
 * "2 tabl. daily", "1 tabl. every 3 days", "1 tabl. on Mon, Thu" (all seven days read as daily);
 * Polish "2 tabl. dziennie", "1 tabl. co 3 dni", "1 tabl. w pn, czw".
 */
export function formatDosage(dose: number, schedule: Schedule, locale: Locale): string {
  const t = getMessages(locale).format;
  const amount = t.tablets(formatTablets(dose, locale));
  const s = normalizeSchedule(schedule);
  if (s.kind === "interval") return t.dosageEvery(amount, formatDays(s.everyDays, locale));
  if (s.kind === "weekdays") {
    const days = weekdayShortNames(locale).filter((_, index) => s.days & (1 << index));
    return t.dosageOn(amount, days.join(", "));
  }
  return t.dosageDaily(amount);
}

/** "1 day" / "9 days"; Polish "1 dzień" / "2 dni" / "5 dni". */
export function formatDays(days: number, locale: Locale): string {
  return `${days} ${plural(locale, days, getMessages(locale).format.days)}`;
}
