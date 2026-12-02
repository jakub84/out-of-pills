# Irregular Dosage Schedules Implementation Plan

## Overview

Let a caregiver set a medication's dosage as **every N days** or **on chosen weekdays**, besides the
existing daily amount (FR-008, roadmap S-05). Pills left, the run-out date, days left and urgency
follow the schedule, and the run-out date is still never later than the real one.

## Current State Analysis

- All run-out maths assumes one dose per calendar day: `computeStock` subtracts
  `dailyDose × elapsed days` and derives `daysLeft = floor(left / dose)` (`src/lib/medications/stock.ts:108-151`).
  The five rebase helpers carry `dailyDose` through (`stock.ts:171-255`); `pauseStock` always takes
  today's dose (`:234`).
- The database stores only `daily_dose numeric(4,1)` (`supabase/migrations/20261116185940_medications.sql:18-23`).
  The trigger `medications_stock_counted_today` requires a baseline counted today for count, day,
  dose and pause changes (`20261120113017_medications_edit_and_pause.sql`).
- The optimistic guard compares `daily_dose` (`src/lib/medications/actions.ts:93-113,150-210`);
  forms send it as `expectedDailyDose` (`src/components/medications/stock-dialog-parts.tsx:123`).
- The dose input is a chip group in the add flow (`medication-details-step.tsx:205-238`) and the edit
  dialog (`edit-medication-dialog.tsx:330-359`); the mock `177:601` already has "Every few days" /
  "On chosen days" schedule cards, hidden since S-03.
- Full mapping: `context/changes/irregular-dosage/research.md`.

## Desired End State

- In the add and edit dialogs the user picks **Every day**, **Every few days** (N = 2–14, plus the
  next dose day: today … today + N − 1, default today) or **On chosen days** (Mon–Sun, at least one;
  all seven is saved as daily). The amount is "Tablets per day" for daily and "Tablets per dose"
  otherwise.
- Cards, dialog headers and the review step describe the dosage: "2 tabl. daily",
  "1 tabl. every 3 days", "1 tabl. on Mon, Thu".
- Pills left count down only on dose days. The run-out date is the **last dose day the stock fully
  covers**; days left = calendar days from today to that date, today included; urgency thresholds
  (≤ 14 red, ≤ 30 yellow) apply to those calendar days.
- A medication without enough pills for its next dose shows **"Not enough for a dose"** (all schedules).
- Daily medications behave exactly as before; existing rows become `daily` with no data change.

Verify: `npm test` (new schedule cases + unchanged daily cases), `npx supabase test db`, and the
manual checks in each phase.

### Key Discoveries:

- `counted_on` is rewritten to today by every rebase (`stock.ts:176,186,222,237,251`), so the
  every-N-days phase needs its own anchor column that survives restocks and corrections.
- Migrations reach production before code (AGENTS.md release order): new columns need defaults so
  the deployed code keeps inserting and updating daily medications unchanged.
- `ToggleGroup` (`src/components/ui/toggle-group.tsx`) supports `type="multiple"`, usable for the
  weekday picker; `ChipGroup` (`chip-group.tsx`) is the single-choice pattern.

## What We're NOT Doing

- Other patterns: N doses per day on specific days, different amounts on different days, monthly,
  cyclic "21 days on / 7 off", or N above 14.
- A free date picker for the first dose (only today … today + N − 1).
- Renaming `daily_dose` in the database or `dailyDose` in TypeScript; it now means "tablets per dose
  day" and is documented as such.
- Dose history (FR-018), reminders, scheduled pauses.
- Demo mode data (S-10) — it will reuse this schedule model when built.

## Implementation Approach

Same layering as S-07: pure maths first and test-first, then the database, then server actions, then
UI. Daily is a schedule kind whose every day is a dose day, so the daily code path and its existing
tests stay the reference: every daily test must pass unchanged.

Schedule model (shared by TS and SQL):

- `daily`
- `interval`: `everyDays` 2–14, `anchor` = a dose day (`YYYY-MM-DD`); dose days are `anchor + k·N`, k ≥ 0
- `weekdays`: bitmask Mon = 1, Tue = 2, Wed = 4, Thu = 8, Fri = 16, Sat = 32, Sun = 64; 1–126
  (127 is normalised to `daily` before saving)

## Critical Implementation Details

- **Same schedule detection.** Two interval schedules with the same N whose anchors differ by a
  multiple of N are the *same* schedule. The edit form pre-fills the next dose day from the stored
  anchor; an unchanged schedule must not count as a schedule change (no rebase, anchor not written),
  exactly like the "same dose → stock kept as stored" rule in `editStock`.
- **Never later when the schedule changes today.** Generalise `editStock`'s dose-decrease rule with
  "today's need" = dose if today is a dose day, else 0: new count = today's left − max(0, old need −
  new need). The new schedule then takes its own today's dose from that count. A typed count still
  wins as is.
- **Anchor window is checked by the database.** On insert, and on any update that changes a schedule
  column, `schedule_anchor` must be within today … today + N − 1 (Warsaw). A stored anchor may later
  be in the past; that is fine and not re-checked on restock or correction.

## Phase 1: Schedule maths in `stock.ts` (test-first)

### Overview

Add the schedule model and make the calculation and all rebase helpers schedule-aware, red → green.

### Changes Required:

#### 1. Schedule model and dose-day helpers

**File**: `src/lib/medications/stock.ts`

**Intent**: Introduce the schedule type and the arithmetic for counting and finding dose days without
day-by-day loops over long ranges.

**Contract**: `export type Schedule = { kind: "daily" } | { kind: "interval"; everyDays: number; anchor: string } | { kind: "weekdays"; days: number }`;
`StockInput` gains `schedule: Schedule`; exported `isDoseDay(schedule, date)`, `sameSchedule(a, b)`,
`nextDoseDay(schedule, from)` (first dose day ≥ `from`), `normalizeSchedule` (weekdays 127 → daily).
Dose-day counting over `[from, to)` and "k-th dose day on or after a date" are internal and O(1) per
full week / interval.

#### 2. `computeStock`

**File**: `src/lib/medications/stock.ts`

**Intent**: Consume only on dose days in `[countedOn, today)`; doses left = floor(left / dose);
run-out date = the doses-left-th dose day on or after today; `daysLeft` = calendar days today → run-out
date inclusive; ran out when no full dose is left (even if the next dose day is weeks away);
`lastCoveredDay` = the last dose day the counted stock covered. Paused: `daysLeft` is the supply after
resuming today (interval restarting today).

**Contract**: `Stock` shape unchanged; doc comments updated ("full daily doses" → calendar days to the
last covered dose day). For `daily` all outputs equal today's results.

#### 3. Rebase helpers

**File**: `src/lib/medications/stock.ts`

**Intent**: `addPackage` and `correctCount` keep the schedule. `editStock` takes the new dose and
schedule and applies the "today's need" rule above; unchanged dose + same schedule + no typed count
returns the stock as stored. `pauseStock` subtracts a dose only when today is a dose day.
`resumeStock` re-anchors an interval schedule to today.

**Contract**: `editStock(input, today, { dailyDose, schedule, pillsLeft })`; other signatures unchanged.

#### 4. Tests

**File**: `src/lib/medications/stock.test.ts`

**Intent**: Write the new cases first (red), keep every existing daily case unchanged.

**Contract**: New cases at minimum — every 2 days 10 tabl. at 1: 5 doses, run-out = 4th dose day after
today; every 7 days with today not a dose day; anchor in the future consumes nothing before it;
weekdays Mon/Thu across a week boundary; 0 left with next dose in 6 days → ran out; `lastCoveredDay`
for interval and weekdays; paused interval `daysLeft`; `editStock` daily → every 2 days on a dose day
and on a non-dose day (date never later than the daily one); same schedule with a shifted-by-N anchor
is a no-op; `pauseStock` on a non-dose day keeps the count; `resumeStock` re-anchors; weekdays 127
normalises to daily; `sameSchedule`, `nextDoseDay` across month and DST boundaries.

### Success Criteria:

#### Automated Verification:

- New schedule tests were written first and failed before the implementation
- `npm test` passes, including every pre-existing daily `stock.test.ts` case unchanged
- `npm run lint` and `npm run build` pass

#### Manual Verification:

- Reviewed worked examples in the tests match the PRD rule: run-out date never later than real

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation before proceeding.

---

## Phase 2: Database — schedule columns, grants, trigger

### Overview

Store the schedule with defaults that keep existing rows and the deployed code working.

### Changes Required:

#### 1. Migration

**File**: `supabase/migrations/<timestamp>_medications_schedule.sql` (via `npx supabase migration new medications_schedule`)

**Intent**: Add the schedule columns, their consistency constraints, grants, and extend the date rules.

**Contract**:
- `schedule_kind text not null default 'daily'` check in (`daily`, `interval`, `weekdays`);
  `interval_days smallint` (2–14), `weekdays smallint` (1–126), `schedule_anchor date`.
- Check: daily ⇒ the other three null; interval ⇒ `interval_days` and `schedule_anchor` not null,
  `weekdays` null; weekdays ⇒ `weekdays` not null, the other two null.
- Insert grant extended with the four columns; update grant on the four columns.
- `create or replace function public.medications_stock_counted_today()`: a change to any schedule
  column also requires `counted_on` = Warsaw today (OP001).
- New `before insert or update` trigger function: when inserting, or when any schedule column changes,
  an interval `schedule_anchor` must be within Warsaw today … today + `interval_days` − 1 (OP001 when
  outside, as a stale-day error). Revoke EXECUTE from public roles as the existing trigger does.
- Comment: `daily_dose` now means tablets per dose day.

#### 2. pgTAP tests

**File**: `supabase/tests/database/medications_schedule.test.sql`

**Intent**: Cover defaults, constraints, grants, the anchor window and the counted-today rule for
schedule changes, plus RLS (user B cannot change A's schedule).

**Contract**: New file with its own `plan(n)`; existing test files keep passing unchanged.

#### 3. Types

**File**: `src/lib/supabase/database.types.ts`

**Intent**: Regenerate with `npm run db:types`.

**Contract**: Generated file; starts with `export type`.

### Success Criteria:

#### Automated Verification:

- `npx supabase db reset` applies all migrations cleanly
- `npx supabase test db` passes, including `medications_schedule.test.sql`
- `npm run db:types` regenerates the types and the file starts with `export type`
- `npm run lint`, `npm test` and `npm run build` pass

#### Manual Verification:

- In local Studio, existing medications show `schedule_kind = daily` and RLS is still enabled on `medications`

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation before proceeding.

---

## Phase 3: Server — data access, validation, actions

### Overview

Read and write the schedule; include it in the stale-baseline guard.

### Changes Required:

#### 1. Data access

**File**: `src/lib/medications/dal.ts`

**Intent**: Select the four columns and map them to `Schedule` on `Medication`.

**Contract**: `Medication.schedule: Schedule`; `dailyDose` doc reads "tablets per dose day".

#### 2. Validation

**File**: `src/lib/medications/validation.ts`

**Intent**: Validate the schedule fields from the form: kind; N whole 2–14; next dose day within
today … today + N − 1; at least one weekday; all seven → daily. Dose validation message becomes
"Enter how many tablets per dose" for non-daily.

**Contract**: `MedicationInput` / edit input gain `scheduleKind`, `everyDays`, `nextDoseDay`,
`weekdays` (strings from the form); validated values carry a `Schedule`. Field errors keyed
`schedule`.

#### 3. Actions

**File**: `src/lib/medications/actions.ts`

**Intent**: `addMedication` inserts the schedule. `editMedication` passes it to `editStock` and writes
the schedule columns only when `sameSchedule` is false. `readBaseline` / `guardedUpdate` compare the
stored schedule and filter the update by it; `resumeMedication` writes the new anchor. OP001 maps to
the existing "The day just changed" error.

**Contract**: Hidden baseline fields `expectedScheduleKind`, `expectedIntervalDays`,
`expectedWeekdays`, `expectedScheduleAnchor` (empty when null) in `BaselineFields`
(`stock-dialog-parts.tsx`); update filtered with `.eq`/`.is` on each.

#### 4. Tests

**File**: `src/lib/medications/validation.test.ts`

**Intent**: Cover the schedule validation rules above.

**Contract**: New `describe` block; existing cases unchanged.

### Success Criteria:

#### Automated Verification:

- `npm test` passes, including the new validation cases
- `npm run lint` and `npm run build` pass

#### Manual Verification:

- Existing daily medications still restock, correct, edit, pause, resume and remove as before
- A stale tab (schedule changed in another tab) gets "check the numbers and try again" on restock

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation before proceeding.

---

## Phase 4: UI — schedule picker and dosage text

### Overview

Expose the schedule in the add and edit dialogs and describe it everywhere the dose is shown.

### Changes Required:

#### 1. Schedule picker

**File**: `src/components/medications/schedule-fields.tsx` (new), used by `medication-details-step.tsx` and `edit-medication-dialog.tsx`

**Intent**: One shared block: schedule chips "Every day" / "Every few days" / "On chosen days";
"Every few days" shows N chips 2 / 3 / 7 / Other (2–14) and next-dose-day chips for today … today + N − 1
("Today", "Tomorrow", then short dates); "On chosen days" shows Mon–Sun as a multi-select toggle
group. The amount label switches "Tablets per day" / "Tablets per dose".

**Contract**: Draft fields added to `MedicationDraft` (`medication-draft.ts`) and the edit draft,
default `daily`; the edit dialog pre-fills N and the next dose day from the stored schedule via
`nextDoseDay`. Hidden inputs post the schedule fields. Previews (`previewStock`, edit preview) pass the
schedule to `stock.ts`.

#### 2. Dosage text and ran-out label

**Files**: `src/lib/medications/format.ts`, `medication-card.tsx`, `add-package-dialog.tsx`,
`correct-count-dialog.tsx`, `edit-medication-dialog.tsx`, `medication-review-step.tsx`, `urgency.ts`

**Intent**: One formatter for the dosage line; replace the five "tabl. daily" / "tabl. a day" spots;
change the ran-out label to "Not enough for a dose".

**Contract**: `formatDosage(dose, schedule)` → "2 tabl. daily", "1 tabl. every 3 days",
"1 tabl. on Mon, Thu" (weekdays in Mon→Sun order, en-GB short names); unit-tested in a new
`format.test.ts`.

### Success Criteria:

#### Automated Verification:

- `npm test` passes, including `formatDosage` tests
- `npm run lint` and `npm run build` pass

#### Manual Verification:

- Adding "every 3 days, next dose tomorrow, 1 tabl., 10 left" shows the preview and card with the run-out on the 10th dose day and the right days left and colour
- Adding "on Mon, Thu" shows "1 tabl. on Mon, Thu" and a run-out date on a Monday or Thursday
- Selecting all seven weekdays saves as daily ("… tabl. daily")
- Editing a daily medication to every 2 days moves the date and colour as expected; reopening edit without changes and saving keeps the count and day
- Pause on a non-dose day keeps the count; resume restarts the every-N cycle from today
- A medication with too few pills shows "Not enough for a dose"
- Dialogs work at phone width and with keyboard only (chips and weekday toggles reachable, labelled)
- On the Vercel preview after the remote push, adding and editing schedules works against the cloud database

**Implementation Note**: Before merging, push the migration with `npx supabase db push --remote` (`--dry-run` first), then check the PR preview.

---

## Testing Strategy

### Unit Tests:

- `stock.test.ts`: schedule maths and rebase rules (Phase 1), daily cases unchanged.
- `validation.test.ts`: schedule input rules.
- `format.test.ts`: dosage text.

### Integration Tests:

- pgTAP `medications_schedule.test.sql`: defaults, constraints, grants, anchor window, counted-today, RLS.

### Manual Testing Steps:

1. Add one medication of each kind; compare preview, review step and card.
2. Restock and correct an interval medication; the dose days must not shift.
3. Edit schedule kind back and forth; date never moves later than the old one on the same day.
4. Pause / resume on dose and non-dose days.

## Performance Considerations

Dose-day counting is arithmetic per week / interval, so the overview stays cheap with many
medications and large counts.

## Migration Notes

Additive: existing rows default to `daily`, deployed code keeps working before the new code ships.
Push to the cloud project before merging (AGENTS.md release order); never edit the migration after push.

## References

- Research: `context/changes/irregular-dosage/research.md`
- Similar implementation: S-07 `context/archive/2026-11-20-edit-and-pause-medication/plan.md`
- PRD: FR-008 (`context/foundation/prd.md:100`), Business Logic (`prd.md:133-142`)

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Schedule maths in `stock.ts` (test-first)

#### Automated

- [x] 1.1 New schedule tests were written first and failed before the implementation — 337b1bf
- [x] 1.2 `npm test` passes, including every pre-existing daily `stock.test.ts` case unchanged — 337b1bf
- [x] 1.3 `npm run lint` and `npm run build` pass — 337b1bf

#### Manual

- [ ] 1.4 Reviewed worked examples in the tests match the PRD rule: run-out date never later than real — not tested (merged in #34 without a manual pass)

### Phase 2: Database — schedule columns, grants, trigger

#### Automated

- [x] 2.1 `npx supabase db reset` applies all migrations cleanly — a71881f
- [x] 2.2 `npx supabase test db` passes, including `medications_schedule.test.sql` — a71881f
- [x] 2.3 `npm run db:types` regenerates the types and the file starts with `export type` — a71881f
- [x] 2.4 `npm run lint`, `npm test` and `npm run build` pass — a71881f

#### Manual

- [x] 2.5 In local Studio, existing medications show `schedule_kind = daily` and RLS is still enabled on `medications` (checked with SQL: RLS on, default `daily`) — a71881f

### Phase 3: Server — data access, validation, actions

#### Automated

- [x] 3.1 `npm test` passes, including the new validation cases — de34a76
- [x] 3.2 `npm run lint` and `npm run build` pass — de34a76

#### Manual

- [ ] 3.3 Existing daily medications still restock, correct, edit, pause, resume and remove as before — not tested (merged in #34 without a manual pass)
- [ ] 3.4 A stale tab (schedule changed in another tab) gets "check the numbers and try again" on restock — not tested (merged in #34 without a manual pass)

### Phase 4: UI — schedule picker and dosage text

#### Automated

- [x] 4.1 `npm test` passes, including `formatDosage` tests — dc8936e
- [x] 4.2 `npm run lint` and `npm run build` pass — dc8936e

#### Manual

- [ ] 4.3 Adding "every 3 days, next dose tomorrow, 1 tabl., 10 left" shows the preview and card with the run-out on the 10th dose day and the right days left and colour — not tested (merged in #34 without a manual pass)
- [ ] 4.4 Adding "on Mon, Thu" shows "1 tabl. on Mon, Thu" and a run-out date on a Monday or Thursday — not tested (merged in #34 without a manual pass)
- [ ] 4.5 Selecting all seven weekdays saves as daily ("… tabl. daily") — not tested (merged in #34 without a manual pass)
- [ ] 4.6 Editing a daily medication to every 2 days moves the date and colour as expected; reopening edit without changes and saving keeps the count and day — not tested (merged in #34 without a manual pass)
- [ ] 4.7 Pause on a non-dose day keeps the count; resume restarts the every-N cycle from today — not tested (merged in #34 without a manual pass)
- [ ] 4.8 A medication with too few pills shows "Not enough for a dose" — not tested (merged in #34 without a manual pass)
- [ ] 4.9 Dialogs work at phone width and with keyboard only (chips and weekday toggles reachable, labelled) — not tested (merged in #34 without a manual pass)
- [ ] 4.10 On the Vercel preview after the remote push, adding and editing schedules works against the cloud database — not tested (merged in #34 without a manual pass)
