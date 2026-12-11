import { getMessages } from "@/lib/i18n";
import { formatNumber } from "@/lib/i18n/format";
import { DEFAULT_LOCALE, type Locale } from "@/lib/i18n/locales";
import {
  INTERVAL_DAYS_MAX,
  INTERVAL_DAYS_MIN,
  addDays,
  computeStock,
  daysBetween,
  nextDoseDay,
  type Schedule,
  type Stock,
} from "@/lib/medications/stock";
import {
  parseAmount,
  validateDailyDose,
  validatePackageSize,
  validatePillsLeft,
  validateSchedule,
  type MedicationInput,
  type ScheduleInput,
} from "@/lib/medications/validation";

export const PACKAGE_CHIPS = ["20", "28", "30", "56", "60", "90"] as const;
export const DOSE_CHIPS = ["0.5", "1", "2", "3"] as const;
export const EVERY_DAYS_CHIPS = ["2", "3", "7"] as const;
export const OTHER = "other";

/**
 * Chip options for preset values (PACKAGE_CHIPS, DOSE_CHIPS, EVERY_DAYS_CHIPS) with "Other"
 * last, labelled in the page's language ("0.5" / "0,5"); the values stay as the form posts them.
 */
export function chipOptions(chips: readonly string[], locale: Locale) {
  return [
    ...chips.map((value) => ({ value, label: formatNumber(locale, Number(value)) })),
    { value: OTHER, label: getMessages(locale).medications.other },
  ];
}

export type ScheduleKind = Schedule["kind"];

/** How often, as chosen in the add and edit forms. */
export type ScheduleDraft = {
  scheduleKind: ScheduleKind;
  /** One of EVERY_DAYS_CHIPS or OTHER. */
  everyChoice: string;
  everyOther: string;
  /** The next dose day as days after today: 0 … N − 1. */
  nextDoseOffset: number;
  /** Weekday bitmask, Mon = 1 … Sun = 64; 0 while none is chosen. */
  weekdays: number;
};

export const initialScheduleDraft: ScheduleDraft = {
  scheduleKind: "daily",
  everyChoice: "2",
  everyOther: "",
  nextDoseOffset: 0,
  weekdays: 0,
};

/** The chip for a stored value, or "Other" with the value typed in. */
export function chipChoice(value: number, chips: readonly string[]) {
  const text = String(value);
  return chips.includes(text) ? { choice: text, other: "" } : { choice: OTHER, other: text };
}

/** The every-N-days count as typed. */
export function everyDaysOf(draft: ScheduleDraft): string {
  return draft.everyChoice === OTHER ? draft.everyOther : draft.everyChoice;
}

/** The every-N-days count when it is a whole number from 2 to 14, otherwise null. */
export function validEveryDays(draft: ScheduleDraft): number | null {
  const text = everyDaysOf(draft).trim();
  if (!/^\d+$/.test(text)) return null;
  const n = Number(text);
  return n >= INTERVAL_DAYS_MIN && n <= INTERVAL_DAYS_MAX ? n : null;
}

/** The schedule fields as the server reads them; `today` turns the offset into a date. */
export function scheduleInputOf(draft: ScheduleDraft, today: string): Required<ScheduleInput> {
  return {
    scheduleKind: draft.scheduleKind,
    everyDays: everyDaysOf(draft),
    nextDoseDay: addDays(today, draft.nextDoseOffset),
    weekdays: String(draft.weekdays),
  };
}

/** The schedule fields that post a validated schedule. */
export function scheduleInputFrom(schedule: Schedule): Required<ScheduleInput> {
  return {
    scheduleKind: schedule.kind,
    everyDays: schedule.kind === "interval" ? String(schedule.everyDays) : "",
    nextDoseDay: schedule.kind === "interval" ? schedule.anchor : "",
    weekdays: schedule.kind === "weekdays" ? String(schedule.days) : "",
  };
}

/** The form pre-filled from a stored schedule; an every-N-days one starts at its next dose day. */
export function scheduleDraftFrom(schedule: Schedule, today: string): ScheduleDraft {
  if (schedule.kind === "interval") {
    const every = chipChoice(schedule.everyDays, EVERY_DAYS_CHIPS);
    return {
      ...initialScheduleDraft,
      scheduleKind: "interval",
      everyChoice: every.choice,
      everyOther: every.other,
      nextDoseOffset: daysBetween(today, nextDoseDay(schedule, today)),
    };
  }
  if (schedule.kind === "weekdays") {
    return { ...initialScheduleDraft, scheduleKind: "weekdays", weekdays: schedule.days };
  }
  return initialScheduleDraft;
}

/**
 * Applies a change to the schedule draft; a next dose day beyond a smaller N falls back
 * to today.
 */
export function changeSchedule<T extends ScheduleDraft>(draft: T, patch: Partial<T>): T {
  const next: T = { ...draft, ...patch };
  const n = validEveryDays(next);
  if (n !== null && next.nextDoseOffset > n - 1) next.nextDoseOffset = 0;
  return next;
}

/**
 * "Left now" follows the package size (`full`, `double`) until the user types or
 * steps the number (`manual`).
 */
export type PillsMode = "full" | "double" | "manual";

/** Everything the wizard holds before saving. */
export type MedicationDraft = ScheduleDraft & {
  name: string;
  /** One of PACKAGE_CHIPS or OTHER. */
  packageChoice: string;
  packageOther: string;
  pillsMode: PillsMode;
  pillsManual: string;
  /** One of DOSE_CHIPS or OTHER. */
  doseChoice: string;
  doseOther: string;
};

export const initialDraft: MedicationDraft = {
  ...initialScheduleDraft,
  name: "",
  packageChoice: "30",
  packageOther: "",
  pillsMode: "full",
  pillsManual: "",
  doseChoice: "1",
  doseOther: "",
};

// The helpers below use the validators only as checks: an error's wording never shows, so they
// pass DEFAULT_LOCALE rather than take the page's language.

/** The package size, when valid. */
export function packageSizeOf(draft: MedicationDraft): number | null {
  const value = draft.packageChoice === OTHER ? draft.packageOther : draft.packageChoice;
  return validatePackageSize(value, DEFAULT_LOCALE) ? null : parseAmount(value);
}

/** The form values as typed (derived "left now" included). */
export function draftInput(draft: MedicationDraft, today: string): MedicationInput {
  const packageSize = draft.packageChoice === OTHER ? draft.packageOther : draft.packageChoice;
  const size = packageSizeOf(draft);
  let pillsLeft = draft.pillsManual;
  if (draft.pillsMode !== "manual") {
    pillsLeft = size === null ? "" : String(draft.pillsMode === "double" ? size * 2 : size);
  }
  return {
    name: draft.name,
    packageSize,
    pillsLeft,
    dailyDose: draft.doseChoice === OTHER ? draft.doseOther : draft.doseChoice,
    ...scheduleInputOf(draft, today),
  };
}

/** Stock as of today for a count made today, or null while the numbers or schedule are invalid. */
export function previewStock(input: MedicationInput, today: string): Stock | null {
  if (
    validatePillsLeft(input.pillsLeft, DEFAULT_LOCALE) ||
    validateDailyDose(input.dailyDose, DEFAULT_LOCALE)
  ) {
    return null;
  }
  const schedule = validateSchedule(input, today, DEFAULT_LOCALE);
  const pillsCounted = parseAmount(input.pillsLeft);
  const dailyDose = parseAmount(input.dailyDose);
  if (pillsCounted === null || dailyDose === null || !schedule.ok) return null;
  return computeStock(
    { pillsCounted, countedOn: today, dailyDose, pausedOn: null, schedule: schedule.schedule },
    today,
  );
}
