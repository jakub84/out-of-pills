"use client";

import { useI18n } from "@/components/i18n/i18n-provider";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { Locale } from "@/lib/i18n/locales";
import { formatShortDate, weekdayShortNames } from "@/lib/medications/format";
import { addDays } from "@/lib/medications/stock";
import { CHIP_CLASS, ChipGroup, focusChipGroup } from "./chip-group";
import {
  EVERY_DAYS_OPTIONS,
  OTHER,
  validEveryDays,
  type ScheduleDraft,
  type ScheduleKind,
} from "./medication-draft";
import { FieldError } from "./stock-dialog-parts";

const KIND_OPTIONS: { value: ScheduleKind; label: string }[] = [
  { value: "daily", label: "Every day" },
  { value: "interval", label: "Every few days" },
  { value: "weekdays", label: "On chosen days" },
];

const WEEKDAY_LONG_NAMES = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
] as const;

/** Element ids inside the schedule block, so a form can move focus to them. */
export type ScheduleFieldIds = {
  kindGroup: string;
  everyGroup: string;
  everyOther: string;
  nextGroup: string;
  weekdayGroup: string;
  error: string;
};

export function scheduleFieldIds(base: string): ScheduleFieldIds {
  return {
    kindGroup: `${base}-schedule-kind`,
    everyGroup: `${base}-schedule-every`,
    everyOther: `${base}-schedule-every-other`,
    nextGroup: `${base}-schedule-next`,
    weekdayGroup: `${base}-schedule-weekdays`,
    error: `${base}-schedule-error`,
  };
}

/** Focuses the part of the schedule block a schedule error is about. */
export function focusScheduleField(ids: ScheduleFieldIds, draft: ScheduleDraft) {
  if (draft.scheduleKind === "interval") {
    if (validEveryDays(draft) === null) {
      if (draft.everyChoice === OTHER) document.getElementById(ids.everyOther)?.focus();
      else focusChipGroup(ids.everyGroup);
    } else {
      focusChipGroup(ids.nextGroup);
    }
  } else if (draft.scheduleKind === "weekdays") {
    focusChipGroup(ids.weekdayGroup);
  } else {
    focusChipGroup(ids.kindGroup);
  }
}

/** "Today", "Tomorrow", then "Fri 27 Nov". */
function nextDoseLabel(today: string, offset: number, locale: Locale): string {
  if (offset === 0) return "Today";
  if (offset === 1) return "Tomorrow";
  return formatShortDate(addDays(today, offset), locale);
}

type ScheduleFieldsProps = {
  draft: ScheduleDraft;
  /** Today in Warsaw (YYYY-MM-DD) from the server; the next dose day counts from it. */
  today: string;
  error?: string;
  ids: ScheduleFieldIds;
  onChange: (patch: Partial<ScheduleDraft>) => void;
};

/**
 * How often the tablets are taken (FR-008): every day, every N days (2–14) from a next dose
 * day within the next N days, or on chosen weekdays. Shared by the add and edit forms.
 */
export function ScheduleFields({ draft, today, error, ids, onChange }: ScheduleFieldsProps) {
  const { locale } = useI18n();
  const weekdayNames = weekdayShortNames(locale);
  const everyDays = validEveryDays(draft);
  const describedBy = error ? ids.error : undefined;

  return (
    <div className="flex flex-col gap-3">
      <p id={`${ids.kindGroup}-label`} className="text-sm font-semibold text-foreground">
        How often
      </p>
      <ChipGroup
        id={ids.kindGroup}
        labelledBy={`${ids.kindGroup}-label`}
        options={KIND_OPTIONS}
        value={draft.scheduleKind}
        onValueChange={(value) => onChange({ scheduleKind: value as ScheduleKind })}
      />

      {draft.scheduleKind === "interval" ? (
        <div className="flex flex-col gap-3 pt-1">
          <p id={`${ids.everyGroup}-label`} className="text-[13px] text-foreground">
            Every how many days
          </p>
          <ChipGroup
            id={ids.everyGroup}
            labelledBy={`${ids.everyGroup}-label`}
            describedBy={describedBy}
            options={EVERY_DAYS_OPTIONS}
            value={draft.everyChoice}
            invalid={Boolean(error) && everyDays === null && draft.everyChoice !== OTHER}
            onValueChange={(value) => onChange({ everyChoice: value })}
          />
          {draft.everyChoice === OTHER ? (
            <div className="flex flex-col gap-1.5">
              <Label htmlFor={ids.everyOther} className="text-[13px] font-normal">
                Every … days (2 to 14)
              </Label>
              <Input
                id={ids.everyOther}
                inputMode="numeric"
                autoComplete="off"
                value={draft.everyOther}
                onChange={(event) => onChange({ everyOther: event.target.value })}
                aria-invalid={error && everyDays === null ? true : undefined}
                aria-describedby={describedBy}
                className="max-w-[160px]"
              />
            </div>
          ) : null}

          {everyDays !== null ? (
            <>
              <p id={`${ids.nextGroup}-label`} className="text-[13px] text-foreground">
                Next dose
              </p>
              <ChipGroup
                id={ids.nextGroup}
                labelledBy={`${ids.nextGroup}-label`}
                describedBy={describedBy}
                options={Array.from({ length: everyDays }, (_, offset) => ({
                  value: String(offset),
                  label: nextDoseLabel(today, offset, locale),
                }))}
                value={String(draft.nextDoseOffset)}
                onValueChange={(value) => onChange({ nextDoseOffset: Number(value) })}
              />
            </>
          ) : null}
        </div>
      ) : null}

      {draft.scheduleKind === "weekdays" ? (
        <div className="flex flex-col gap-3 pt-1">
          <p id={`${ids.weekdayGroup}-label`} className="text-[13px] text-foreground">
            On which days
          </p>
          <ToggleGroup
            id={ids.weekdayGroup}
            type="multiple"
            variant="outline"
            spacing={3}
            value={weekdayNames.flatMap((_, index) =>
              draft.weekdays & (1 << index) ? [String(index)] : [],
            )}
            onValueChange={(values) =>
              onChange({ weekdays: values.reduce((mask, value) => mask | (1 << Number(value)), 0) })
            }
            aria-labelledby={`${ids.weekdayGroup}-label`}
            aria-describedby={describedBy}
            aria-invalid={error ? true : undefined}
            className="w-full flex-wrap"
          >
            {weekdayNames.map((name, index) => (
              <ToggleGroupItem
                key={name}
                value={String(index)}
                aria-label={WEEKDAY_LONG_NAMES[index]}
                className={CHIP_CLASS}
              >
                {name}
              </ToggleGroupItem>
            ))}
          </ToggleGroup>
        </div>
      ) : null}

      <FieldError id={ids.error} message={error} />
    </div>
  );
}
