---
date: 2026-11-23T16:30:00+01:00
researcher: Claude (with Qba)
git_commit: 434da06
branch: medications/irregular-dosage
repository: out-of-pills
topic: "What must change to support 'every N days' and 'on chosen weekdays' dosage schedules (FR-008)?"
tags: [research, medications, stock, schedule, migration]
status: complete
last_updated: 2026-11-23
last_updated_by: Claude
---

# Research: Irregular dosage schedules (FR-008, S-05)

**Date**: 2026-11-23
**Git Commit**: 434da06 (`master` at branch point)
**Branch**: medications/irregular-dosage
**Repository**: out-of-pills

## Research Question

What in the codebase assumes a daily dose, and what must change so a medication can follow
"every N days" or "on chosen weekdays", with the run-out date still never later than the real one?
Scope agreed with the user on 2026-11-23: exactly those two patterns besides the existing daily one.

## Summary

- The daily assumption is concentrated in `src/lib/medications/stock.ts`: `computeStock`
  (`:108-151`) subtracts `dailyDose × elapsed days` and derives days left as
  `floor(left / dose)`, i.e. one dose per calendar day. All five rebase helpers — `addPackage`,
  `correctCount`, `editStock`, `pauseStock`, `resumeStock` (`:171-255`) — carry `dailyDose`
  through, and `pauseStock` (`:234`) always takes "today's dose", which is only right when today
  is a dose day.
- The database stores one `daily_dose numeric(4,1)` (`20261116185940_medications.sql:18-23`). There
  is no schedule column. A new additive migration must add schedule columns, insert/update grants,
  and extend the "counted today" trigger (`20261120113017_medications_edit_and_pause.sql`, function
  `medications_stock_counted_today`) so a schedule change also requires a baseline counted today.
- "Every N days" needs a fixed phase (an anchor day) that does **not** move when the baseline is
  rebased: `counted_on` is rewritten to today by every restock, correction, edit, pause and resume
  (`stock.ts:176,186,222,237,251`), so it cannot serve as the anchor.
- The optimistic-concurrency guard in `src/lib/medications/actions.ts` (`readBaseline` `:93-113`,
  `guardedUpdate` `:150-210`) compares and filters on `daily_dose`. Schedule fields must join the
  baseline, or a concurrent schedule change would not be detected.
- UI text "N tabl. daily" / "tabl. a day" appears in 5 inspected places (card, add-package and
  correct-count headers, edit header, review step); the dose input appears in the add flow
  (`medication-details-step.tsx:205-238`) and the edit dialog (`edit-medication-dialog.tsx:330-359`).
  The original mock `177:601` already has "Every few days" / "On chosen days" schedule cards, hidden
  since S-03 (`context/archive/2026-11-16-first-medication-run-out/plan.md:40`).

## Detailed Findings

### Run-out calculation (`src/lib/medications/stock.ts`)

- Stock is kept in half-tablet integers (`toHalves` `:87-93`); the guardrail comment `:5-7`.
- Consumption model (`:127-131`): the count taken on `countedOn` still contains that day's dose
  ("today counts as day 1"); `elapsed = today − countedOn` doses have been taken since;
  `daysLeft = floor(leftHalves / doseHalves)`; `runOutDate = today + daysLeft − 1` (`:137`).
  For a schedule, "doses taken" becomes "dose days in `[countedOn, today)`" and the run-out date
  becomes "the last dose day the stock fully covers", walking dose days from today.
- `daysLeft` is used for urgency (`urgencyFor` `:101-106`, thresholds 14 / 30) and sorting
  (`compareByRunOut` `:273-285`). For daily dosing, days left equals doses left; for a schedule the
  two differ. Urgency per PRD is about calendar days, so `daysLeft` must be calendar days from today
  to the run-out date inclusive, not number of doses (inference; PRD Business Logic, `prd.md:133-142`).
- Ran-out branch (`:143-150`): `lastCoveredDay = countedOn + coveredDays − 1` — also daily-only.
- Paused branch (`:117-125`): `daysLeft = floor(counted / dose)` "supply after resuming" — daily-only.
- `editStock` (`:202-226`): on a dose decrease it subtracts the dose difference so today's dose at
  the new rate stays in the count. With schedules, a change between a dose day and a non-dose day
  today also changes what "today's dose" is; the same "never later" reasoning must be re-derived.
- `pauseStock` (`:232-241`) subtracts one dose for today unconditionally.
- Tests: `src/lib/medications/stock.test.ts` (498 lines) — `computeStock`, `addPackage`,
  `correctCount`, paused, `editStock` blocks, all with daily doses. AGENTS.md requires changing
  `stock.ts` test-first.

### Database

- `medications` table: `daily_dose numeric(4,1)`, `> 0`, `<= 50`, half-step
  (`20261116185940_medications.sql:18-23`); `counted_on` defaults to Warsaw today (`:25`).
- Grants: insert `(profile_id, name, package_size, pills_counted, daily_dose)`
  (`20261116185940_medications.sql`, end); update `(name, daily_dose, paused_on)` added by
  `20261120113017_medications_edit_and_pause.sql`; `pills_counted, counted_on` update grant comes from
  `20261117120803_medications_stock_updates.sql`. New schedule columns need explicit grants.
- Trigger function `medications_stock_counted_today` raises `OP001` when count, day, dose or pause
  changes without `counted_on = Warsaw today` (`20261120113017_…:50-80`). Migrations are additive and
  pushed ones must not be edited (AGENTS.md), so the trigger is replaced via `create or replace`.
- pgTAP: `supabase/tests/database/medications_update.test.sql` and `medications_rls.test.sql` cover
  update grants and the trigger; new columns need matching assertions.
- `src/lib/supabase/database.types.ts` must be regenerated (`npm run db:types`).

### Server actions and data access

- `addMedication` inserts `daily_dose` (`actions.ts:55-71`); `editMedication` (`:304-344`) passes
  `dailyDose` to `editStock`.
- `readBaseline` (`:93-113`) and `guardedUpdate` (`:150-210`) compare `daily_dose` and filter the
  update with `.eq("daily_dose", …)`; `BaselineFields` sends `expectedDailyDose`
  (`stock-dialog-parts.tsx:123`).
- `dal.ts` selects `daily_dose` in `listAllMedications` (`:58`) and `listMedications` (`:77`) and maps
  it to `dailyDose` (`:41`).
- Validation: `validateDailyDose` (`validation.ts:82-91`) 0.5–50 half steps, message
  "Enter how many tablets a day".

### UI

- Dose input: chips 1 / 2 / 3 / Other (`DOSE_OPTIONS` in `medication-draft.ts`), used in
  `medication-details-step.tsx:205-238` and `edit-medication-dialog.tsx:330-359`.
- Previews computed client-side from `stock.ts`: `medication-draft.ts:71-81`,
  `edit-medication-dialog.tsx:169-185`, add-package and correct-count dialogs. They pick up schedule
  logic automatically once `StockInput` carries it.
- Dose text: `medication-card.tsx:64`, `add-package-dialog.tsx:155`, `correct-count-dialog.tsx:101`,
  `edit-medication-dialog.tsx:271` ("tabl. daily"), `medication-review-step.tsx:42` ("tabl. a day").
- `urgency.ts:40` label "Not enough for a day" for ran-out — wording assumes one dose per day.
- `format.ts` has date helpers incl. weekday names (`dateParts`), usable for "Mon, Thu" labels.

## Code References

- `src/lib/medications/stock.ts:15-27` — `StockInput` (needs schedule fields)
- `src/lib/medications/stock.ts:108-151` — `computeStock`
- `src/lib/medications/stock.ts:171-255` — rebase helpers
- `src/lib/medications/actions.ts:93-113,150-210` — baseline guard
- `src/lib/medications/dal.ts:15-41,58,77` — row mapping
- `src/lib/medications/validation.ts:82-91` — dose validation
- `supabase/migrations/20261120113017_medications_edit_and_pause.sql` — trigger and update grants
- `src/components/medications/medication-details-step.tsx:205-238`, `edit-medication-dialog.tsx:330-359` — dose inputs

## Architecture Insights

- One pure calculation module shared by server and browser; every preview and the overview use it,
  so schedule support lands in one place for all of them.
- Baseline-rebase pattern: every stock-affecting change writes a new `(pills_counted, counted_on)`
  dated today, guarded by the trigger and by optimistic `.eq` filters. A schedule change fits the
  same pattern (a "dose change").
- A schedule anchor for "every N days" is a new kind of date: unlike `counted_on` it must survive
  rebases and only change when the schedule itself changes.

## Historical Context (from prior changes)

- `context/archive/2026-11-16-first-medication-run-out/plan.md:17,40` — mock `177:601` has schedule
  cards "Every few days" / "On chosen days"; hidden (not disabled) until S-05.
- `context/archive/2026-11-20-edit-and-pause-medication/plan-brief.md:57` and `research.md:108` —
  S-07 kept the rebase functions and dose input reusable because S-05 "will change what 'dose' and
  'today's dose' mean".
- `context/archive/2026-11-17-restock-and-correct/plan.md:30,51` — the midnight race and `OP001`
  trigger design that a schedule change must also follow.

## Related Research

- `context/archive/2026-11-20-edit-and-pause-medication/research.md` — consumers of `computeStock`.

## Open Questions (product choices for /10x-plan)

1. **Every-N-days phase**: which day is the first dose day — the day the schedule is set (today) or a
   user-chosen "next dose" day? Affects whether an anchor column is user-entered or set to today.
2. **Dose amount per dose day**: reuse `daily_dose` as "tablets per dose" for all schedules (fewer
   columns) or rename in UI only? Range limits (N: 2–?; weekdays: at least one, all seven = daily?).
3. **Days left wording**: card shows "N days" — for "every 7 days" that is calendar days to the run-out
   date. Confirm the run-out date is the **last covered dose day** (earliest safe date).
4. **Pause / resume with schedules**: on resume, does "every N days" restart from the resume day or
   keep the original phase?
5. **Demo mode (S-10)** will need sample data with schedules; no code exists yet.
