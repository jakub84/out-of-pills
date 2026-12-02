// Run-out calculation: the single place that turns a stored medication into
// today's figures, urgency and order. Pure — no React, no Supabase — so it runs
// on the server and in the browser.
//
// Guardrail (PRD, Business Logic): the run-out date must never be later than
// the real one. Counts are handled as half-tablet integers, so no floating
// point rounding can push a date later.

const WARSAW_TIME_ZONE = "Europe/Warsaw";
const MS_PER_DAY = 86_400_000;
const DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export type Urgency = "ran-out" | "red" | "yellow" | "green" | "paused";

export const INTERVAL_DAYS_MIN = 2;
export const INTERVAL_DAYS_MAX = 14;
/** Weekday bits, Monday first: Mon = 1, Tue = 2, … Sun = 64. */
export const ALL_WEEKDAYS = 127;

/**
 * When doses are taken. `interval`: every `everyDays` days on `anchor + k·everyDays`
 * (k ≥ 0), `anchor` being a dose day. `weekdays`: on the days set in the bitmask.
 */
export type Schedule =
  | { kind: "daily" }
  | { kind: "interval"; everyDays: number; anchor: string }
  | { kind: "weekdays"; days: number };

const DAILY: Schedule = { kind: "daily" };

export type StockInput = {
  /** Tablets counted, a multiple of 0.5. */
  pillsCounted: number;
  /** Calendar day of the count, `YYYY-MM-DD` (Europe/Warsaw). */
  countedOn: string;
  /** Tablets per dose day, a positive multiple of 0.5 (the name predates schedules). */
  dailyDose: number;
  /**
   * Day the medication was paused, `YYYY-MM-DD` (Europe/Warsaw); null while
   * active. A paused stock stays frozen at `pillsCounted`.
   */
  pausedOn: string | null;
  /** Dose days; daily when absent. */
  schedule?: Schedule;
};

export type Stock = {
  /** Tablets left today, never negative. */
  pillsLeft: number;
  /**
   * Calendar days from today to the run-out date, today included; 0 means ran
   * out (not enough for the next dose). While paused: the same after resuming today.
   */
  daysLeft: number;
  /** Last dose day with a full dose; null once ran out and while paused. */
  runOutDate: string | null;
  /**
   * Only when ran out: the last dose day the counted stock covered in full.
   * Null while stock lasts, while paused, and when the count never covered one dose.
   */
  lastCoveredDay: string | null;
  urgency: Urgency;
};

export type StockItem = {
  name: string;
  id: string;
  stock: Stock;
};

/** Today's calendar date in Europe/Warsaw as `YYYY-MM-DD`. */
export function todayInWarsaw(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WARSAW_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";
  return `${part("year")}-${part("month")}-${part("day")}`;
}

function toEpochDay(date: string): number {
  const match = DATE_PATTERN.exec(date);
  if (!match) throw new RangeError(`Invalid date: ${date}`);
  const [, y, m, d] = match;
  return Date.UTC(Number(y), Number(m) - 1, Number(d)) / MS_PER_DAY;
}

function fromEpochDay(day: number): string {
  return new Date(day * MS_PER_DAY).toISOString().slice(0, 10);
}

/** `date` plus `n` calendar days (n may be negative). */
export function addDays(date: string, n: number): string {
  return fromEpochDay(toEpochDay(date) + n);
}

/** Whole calendar days from `from` to `to` (negative when `to` is earlier). */
export function daysBetween(from: string, to: string): number {
  return toEpochDay(to) - toEpochDay(from);
}

function toHalves(tablets: number): number {
  const halves = tablets * 2;
  if (!Number.isInteger(halves)) {
    throw new RangeError(`Not a multiple of 0.5: ${tablets}`);
  }
  return halves;
}

function toDoseHalves(dailyDose: number): number {
  const halves = toHalves(dailyDose);
  if (halves <= 0) throw new RangeError("dailyDose must be positive");
  return halves;
}

function urgencyFor(daysLeft: number): Urgency {
  if (daysLeft === 0) return "ran-out";
  if (daysLeft <= 14) return "red";
  if (daysLeft <= 30) return "yellow";
  return "green";
}

// ---------------------------------------------------------------------------
// Schedules
// ---------------------------------------------------------------------------

/** Floor division and modulo that stay correct for negative numbers. */
function floorDiv(a: number, b: number): number {
  return Math.floor(a / b);
}

function mod(a: number, b: number): number {
  return ((a % b) + b) % b;
}

/** 0 = Monday … 6 = Sunday. 1 Jan 1970 (epoch day 0) was a Thursday. */
function weekdayIndex(epochDay: number): number {
  return mod(epochDay + 3, 7);
}

function bitCount(mask: number): number {
  let count = 0;
  for (let bits = mask; bits > 0; bits >>= 1) count += bits & 1;
  return count;
}

/** Weekdays with all seven days set become daily; other schedules are returned as they are. */
export function normalizeSchedule(schedule: Schedule): Schedule {
  return schedule.kind === "weekdays" && schedule.days === ALL_WEEKDAYS ? DAILY : schedule;
}

/** The normalised schedule, or a RangeError when it is out of range. */
function checkedSchedule(schedule: Schedule | undefined): Schedule {
  if (schedule === undefined) return DAILY;
  if (schedule.kind === "interval") {
    const { everyDays } = schedule;
    if (!Number.isInteger(everyDays) || everyDays < INTERVAL_DAYS_MIN || everyDays > INTERVAL_DAYS_MAX) {
      throw new RangeError(`everyDays must be ${INTERVAL_DAYS_MIN} to ${INTERVAL_DAYS_MAX}`);
    }
    toEpochDay(schedule.anchor);
  } else if (schedule.kind === "weekdays") {
    const { days } = schedule;
    if (!Number.isInteger(days) || days < 1 || days > ALL_WEEKDAYS) {
      throw new RangeError("weekdays must set 1 to 7 days");
    }
  }
  return normalizeSchedule(schedule);
}

export function isDoseDay(schedule: Schedule, date: string): boolean {
  const s = checkedSchedule(schedule);
  const day = toEpochDay(date);
  if (s.kind === "daily") return true;
  if (s.kind === "interval") {
    const offset = day - toEpochDay(s.anchor);
    return offset >= 0 && offset % s.everyDays === 0;
  }
  return (s.days & (1 << weekdayIndex(day))) !== 0;
}

/** Index k of the first interval dose day `anchor + k·N` on or after `day` (k ≥ 0). */
function firstIntervalIndex(everyDays: number, anchorDay: number, day: number): number {
  return Math.max(0, -floorDiv(anchorDay - day, everyDays));
}

/** Dose days in `[from, to)`, as epoch days; 0 when `to` is not after `from`. */
function countDoseDays(s: Schedule, from: number, to: number): number {
  if (to <= from) return 0;
  if (s.kind === "daily") return to - from;
  if (s.kind === "interval") {
    const anchorDay = toEpochDay(s.anchor);
    const first = firstIntervalIndex(s.everyDays, anchorDay, from);
    const last = floorDiv(to - 1 - anchorDay, s.everyDays);
    return Math.max(0, last - first + 1);
  }
  const span = to - from;
  let count = floorDiv(span, 7) * bitCount(s.days);
  for (let day = from + span - mod(span, 7); day < to; day++) {
    if (s.days & (1 << weekdayIndex(day))) count++;
  }
  return count;
}

/** The n-th dose day (n ≥ 1) on or after `from`, as an epoch day. */
function nthDoseDay(s: Schedule, from: number, n: number): number {
  if (s.kind === "daily") return from + n - 1;
  if (s.kind === "interval") {
    const anchorDay = toEpochDay(s.anchor);
    const first = firstIntervalIndex(s.everyDays, anchorDay, from);
    return anchorDay + (first + n - 1) * s.everyDays;
  }
  // Every run of 7 days holds the same number of dose days.
  const perWeek = bitCount(s.days);
  const fullWeeks = floorDiv(n - 1, perWeek);
  let remaining = n - fullWeeks * perWeek;
  let day = from + fullWeeks * 7;
  for (;;) {
    if (s.days & (1 << weekdayIndex(day))) {
      remaining--;
      if (remaining === 0) return day;
    }
    day++;
  }
}

/** The first dose day on or after `from`. */
export function nextDoseDay(schedule: Schedule, from: string): string {
  return fromEpochDay(nthDoseDay(checkedSchedule(schedule), toEpochDay(from), 1));
}

/**
 * Whether two schedules take doses on the same days: interval anchors a
 * multiple of N apart are the same schedule, as are all seven weekdays and daily.
 */
export function sameSchedule(a: Schedule, b: Schedule): boolean {
  const x = checkedSchedule(a);
  const y = checkedSchedule(b);
  if (x.kind === "interval" && y.kind === "interval") {
    return (
      x.everyDays === y.everyDays &&
      mod(daysBetween(x.anchor, y.anchor), x.everyDays) === 0
    );
  }
  if (x.kind === "weekdays" && y.kind === "weekdays") return x.days === y.days;
  return x.kind === "daily" && y.kind === "daily";
}

/** An interval schedule restarted on `day`; other schedules are unchanged. */
function restartedOn(schedule: Schedule, day: string): Schedule {
  return schedule.kind === "interval" ? { ...schedule, anchor: day } : schedule;
}

/** Calendar days from `today` to the last of `doses` dose days, today included; 0 for no doses. */
function daysCovering(s: Schedule, today: number, doses: number): number {
  return doses >= 1 ? nthDoseDay(s, today, doses) - today + 1 : 0;
}

export function computeStock(
  { pillsCounted, countedOn, dailyDose, pausedOn, schedule }: StockInput,
  today: string,
): Stock {
  const countedHalves = toHalves(pillsCounted);
  const doseHalves = toDoseHalves(dailyDose);
  if (countedHalves < 0) throw new RangeError("pillsCounted must not be negative");
  const s = checkedSchedule(schedule);
  const todayDay = toEpochDay(today);

  // Paused: nothing is taken, so the count stays frozen and there is no date.
  if (pausedOn !== null) {
    const doses = Math.floor(countedHalves / doseHalves);
    return {
      pillsLeft: countedHalves / 2,
      daysLeft: daysCovering(restartedOn(s, today), todayDay, doses),
      runOutDate: null,
      lastCoveredDay: null,
      urgency: "paused",
    };
  }

  // The count still holds the dose of the day it was taken, so dose days from
  // that day up to yesterday are taken; today's dose comes out of what is left.
  const taken = countDoseDays(s, toEpochDay(countedOn), todayDay);
  const leftHalves = Math.max(0, countedHalves - doseHalves * taken);
  const dosesLeft = Math.floor(leftHalves / doseHalves);
  const pillsLeft = leftHalves / 2;

  if (dosesLeft >= 1) {
    const daysLeft = daysCovering(s, todayDay, dosesLeft);
    return {
      pillsLeft,
      daysLeft,
      runOutDate: addDays(today, daysLeft - 1),
      lastCoveredDay: null,
      urgency: urgencyFor(daysLeft),
    };
  }

  const coveredDoses = Math.floor(countedHalves / doseHalves);
  return {
    pillsLeft,
    daysLeft: 0,
    runOutDate: null,
    lastCoveredDay:
      coveredDoses >= 1 ? fromEpochDay(nthDoseDay(s, toEpochDay(countedOn), coveredDoses)) : null,
    urgency: "ran-out",
  };
}

function toTabletHalves(tablets: number): number {
  const halves = toHalves(tablets);
  if (halves < 0) throw new RangeError("tablets must not be negative");
  return halves;
}

/** Today's tablets left (frozen count while paused), in halves. */
function leftHalvesToday(input: StockInput, today: string): number {
  return toHalves(computeStock(input, today).pillsLeft);
}

/**
 * New baseline after adding a package: today's tablets left plus `tablets`,
 * counted today. Today's dose still comes out of the new count (today is day
 * 1), so the date never moves later than the real one. A deficit from having
 * run out is not carried over — pills left never go below zero. The pause
 * state is kept.
 */
export function addPackage(input: StockInput, today: string, tablets: number): StockInput {
  const addedHalves = toTabletHalves(tablets);
  const leftHalves = leftHalvesToday(input, today);
  return { ...input, pillsCounted: (leftHalves + addedHalves) / 2, countedOn: today };
}

/** New baseline after a recount: exactly `tablets`, counted today; pause state and schedule kept. */
export function correctCount(input: StockInput, today: string, tablets: number): StockInput {
  return { ...input, pillsCounted: toTabletHalves(tablets) / 2, countedOn: today };
}

/** Halves `schedule` takes today: the dose on a dose day, otherwise 0. */
function todaysNeedHalves(schedule: Schedule, doseHalves: number, today: string): number {
  return isDoseDay(schedule, today) ? doseHalves : 0;
}

/**
 * New baseline after editing the dose and / or schedule, counted today, pause
 * state kept. A count entered by hand (`pillsLeft`) is taken as is. Otherwise
 * today's tablets left still hold what the old schedule takes today; when the
 * new one takes less today, the difference comes out too, so the new
 * schedule's own dose today stays in the count and the date never moves later
 * than the real one. A paused stock keeps its frozen count: nothing was taken
 * while paused. With the same dose, the same schedule (`sameSchedule`) and no
 * count entered the stock is returned as stored, so a rename or a package-size
 * change keeps the count day (and the day a run-out stock ran out). The same
 * schedule keeps its stored anchor. `schedule` absent keeps the current one.
 */
export function editStock(
  input: StockInput,
  today: string,
  {
    dailyDose,
    schedule,
    pillsLeft,
  }: { dailyDose: number; schedule?: Schedule; pillsLeft: number | null },
): StockInput {
  const newDoseHalves = toDoseHalves(dailyDose);
  const oldDoseHalves = toDoseHalves(input.dailyDose);
  const oldSchedule = checkedSchedule(input.schedule);
  const keepsSchedule = schedule === undefined || sameSchedule(oldSchedule, schedule);
  if (pillsLeft === null && newDoseHalves === oldDoseHalves && keepsSchedule) {
    return { ...input };
  }
  const newSchedule = keepsSchedule ? oldSchedule : checkedSchedule(schedule);
  let countedHalves: number;
  if (pillsLeft !== null) {
    countedHalves = toTabletHalves(pillsLeft);
  } else if (input.pausedOn !== null) {
    countedHalves = leftHalvesToday(input, today);
  } else {
    const decreaseHalves = Math.max(
      0,
      todaysNeedHalves(oldSchedule, oldDoseHalves, today) -
        todaysNeedHalves(newSchedule, newDoseHalves, today),
    );
    countedHalves = Math.max(0, leftHalvesToday(input, today) - decreaseHalves);
  }
  const next: StockInput = {
    ...input,
    pillsCounted: countedHalves / 2,
    countedOn: today,
    dailyDose: newDoseHalves / 2,
  };
  // Inputs without a schedule stay without one (daily) unless a new one is chosen.
  if (input.schedule !== undefined || !keepsSchedule) next.schedule = newSchedule;
  return next;
}

/**
 * New baseline after pausing: today's dose is still taken when today is a dose
 * day, then the stock is frozen from today. Only for an active stock; throws
 * when already paused.
 */
export function pauseStock(input: StockInput, today: string): StockInput {
  if (input.pausedOn !== null) throw new RangeError("Medication is already paused");
  const needHalves = todaysNeedHalves(
    checkedSchedule(input.schedule),
    toDoseHalves(input.dailyDose),
    today,
  );
  const frozenHalves = Math.max(0, leftHalvesToday(input, today) - needHalves);
  return { ...input, pillsCounted: frozenHalves / 2, countedOn: today, pausedOn: today };
}

/**
 * New baseline after resuming: the frozen count, counted today, so today is
 * day 1 again; an every-N-days schedule restarts today. Only for a paused
 * stock; throws when active.
 */
export function resumeStock(input: StockInput, today: string): StockInput {
  if (input.pausedOn === null) throw new RangeError("Medication is not paused");
  const next: StockInput = { ...input, countedOn: today, pausedOn: null };
  if (input.schedule !== undefined) next.schedule = restartedOn(input.schedule, today);
  return next;
}

function compareText(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Name (case-insensitive), then id. */
function compareByName(a: StockItem, b: StockItem): number {
  const byName = compareText(a.name.toLowerCase(), b.name.toLowerCase());
  if (byName !== 0) return byName;
  return compareText(a.id, b.id);
}

/**
 * Order: days left ascending, then run-out / last-covered date ascending
 * ("not enough for a day" — no date — comes first), then name
 * (case-insensitive), then id.
 */
export function compareByRunOut(a: StockItem, b: StockItem): number {
  if (a.stock.daysLeft !== b.stock.daysLeft) {
    return a.stock.daysLeft - b.stock.daysLeft;
  }
  const dateA = a.stock.runOutDate ?? a.stock.lastCoveredDay;
  const dateB = b.stock.runOutDate ?? b.stock.lastCoveredDay;
  if (dateA !== dateB) {
    if (dateA === null) return -1;
    if (dateB === null) return 1;
    return compareText(dateA, dateB);
  }
  return compareByName(a, b);
}

/**
 * Splits items by urgency, each group sorted; ran-out items lead `red`. Paused
 * items go only to `paused`, sorted by name, then id.
 */
export function groupByUrgency<T extends StockItem>(
  items: readonly T[],
): { red: T[]; yellow: T[]; green: T[]; paused: T[] } {
  const groups: { red: T[]; yellow: T[]; green: T[]; paused: T[] } = {
    red: [],
    yellow: [],
    green: [],
    paused: [],
  };
  for (const item of [...items].sort(compareByRunOut)) {
    const urgency = item.stock.urgency;
    groups[urgency === "ran-out" ? "red" : urgency].push(item);
  }
  groups.paused.sort(compareByName);
  return groups;
}

/**
 * The most urgent colour among `items`; ran-out counts as red, paused items are
 * ignored, no items (or only paused ones) count as green.
 */
export function overallUrgency(items: readonly StockItem[]): "red" | "yellow" | "green" {
  const urgencies = items.map((item) => item.stock.urgency);
  if (urgencies.includes("ran-out") || urgencies.includes("red")) return "red";
  return urgencies.includes("yellow") ? "yellow" : "green";
}
