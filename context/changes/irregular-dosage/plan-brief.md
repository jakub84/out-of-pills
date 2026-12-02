# Irregular Dosage Schedules — Plan Brief

> Full plan: `context/changes/irregular-dosage/plan.md`
> Research: `context/changes/irregular-dosage/research.md`

## What & Why

FR-008 (roadmap S-05): a caregiver can set a medication's dosage as **every N days** or **on chosen
weekdays**, not only a daily amount. Without it, "every other day" or "once a week" medications get
a wrong run-out date — and demo mode (S-10) waits on this slice.

## Starting Point

All run-out maths in `stock.ts` assumes one dose per calendar day; the database has only
`daily_dose`; the stale-baseline guard and five UI text spots assume "daily". The original mock
already has hidden "Every few days" / "On chosen days" cards.

## Desired End State

In the add and edit dialogs the user picks Every day, Every few days (N 2–14 plus the next dose day)
or On chosen days (Mon–Sun). Cards read "1 tabl. every 3 days" / "1 tabl. on Mon, Thu"; pills left
count down only on dose days; the run-out date is the last covered dose day and the colour follows
calendar days left. Daily medications behave exactly as today.

## Key Decisions Made

| Decision | Choice | Why (1 sentence) | Source |
| --- | --- | --- | --- |
| Patterns | Every N days, chosen weekdays | Covers "every other day" and "once a week" | Research (user) |
| Next dose day (every N) | Chips today … today + N − 1, default today; N 2–14 | Every phase reachable, no drift far ahead | Plan |
| Amount | One "tablets per dose" (`daily_dose` kept) | No rename of a pushed column | Research (user) |
| All 7 weekdays | Saved as daily | One representation per schedule | Research (user) |
| Run-out date / days left | Last covered dose day; calendar days to it | Earliest safe date; thresholds stay in days | Research (user) |
| Resume | Every-N restarts from the resume day | Pause breaks the cycle anyway | Research (user) |
| Ran-out label | "Not enough for a dose" for all | One accurate label | Plan |
| Anchor storage | Separate `schedule_anchor`, not `counted_on` | `counted_on` moves on every restock | Plan |
| Schedule change today | Today's left − max(0, old need − new need) | Same "never later" rule as dose edits | Plan |

## Scope

**In scope:** schedule maths (test-first), migration + pgTAP + types, server read/write and guard,
schedule picker in add/edit, dosage text, ran-out label.

**Out of scope:** other patterns (monthly, cycles, per-day amounts, N > 14), free date picker,
renaming `daily_dose`, dose history, demo data.

## Architecture / Approach

`Schedule` (`daily` | `interval {everyDays, anchor}` | `weekdays {bitmask}`) joins `StockInput`; all
previews, the overview and server rebases use `stock.ts`, so the rule lives in one place. The DB
mirrors it in four columns with defaults (old code keeps working), checks consistency, and enforces
"counted today" plus the anchor window on schedule changes. The edit form treats an anchor shifted by
a multiple of N as the same schedule.

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. Schedule maths | Schedule-aware `computeStock` and rebases, daily tests unchanged | A late-side date on a schedule change |
| 2. Database | Columns, constraints, grants, triggers, pgTAP, types | Breaking deployed code before the new code ships |
| 3. Server | DAL, validation, actions, guard with schedule | A missed guard field letting stale writes through |
| 4. UI | Schedule picker, dosage text, ran-out label | Dialog complexity at phone width |

**Prerequisites:** local Supabase running; cloud push before merge.
**Estimated effort:** ~2 sessions across 4 phases.

## Open Risks & Assumptions

- Assumes weekly users accept "ran out" when 0 pills remain even if the next dose is days away (safe side).
- Deadline 2026-11-27 leaves little slack for S-10 after this slice.

## Success Criteria (Summary)

- A caregiver adds an every-other-day or Mon/Thu medication and sees a correct, never-late run-out date.
- Restock, correction, edit, pause and resume keep dose days stable and dates never later.
- Daily medications are unchanged.
