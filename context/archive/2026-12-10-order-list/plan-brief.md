# Order List — Plan Brief

> Full plan: `context/changes/order-list/plan.md`
> Research: `context/changes/order-list/research.md`

## What & Why

FR-023 / roadmap S-12: a caregiver needs to know what to order for one person and pass that on, for example into a notes app or an email to family or the pharmacy. The app already knows which medications are running out. This change turns that into a copyable plain-text list, with the medications running out ticked automatically and anything else added by choice.

## Starting Point

`ProfileOverview` is shared by the signed-in page and the demo, and it already computes each medication's stock and the urgency groups (`groupByUrgency`). Its `red` group (red + ran-out) is the same set the FR-019 profile marker uses. There is no clipboard code, checkbox component or "copied" message yet.

## Desired End State

On a profile with medications, an outline **Order list** button sits next to **Add medication**. The dialog lists every medication in on-screen urgency order, with red and ran-out ones ticked unless the user unticked them, and a 1–9 pack stepper on each ticked row; ticks and pack counts are kept per profile for the browser tab. An editable field shows the text, e.g. `- Aspirin 75 mg — 2 packs (56 tabl.)`. **Copy** (left) puts that text on the clipboard, shows the toast "Order list copied" and leaves the dialog open; **Close** (right) closes it. If copying fails, the text is selected for copying by hand. It works the same in `/demo`, which writes nothing to Supabase.

## Key Decisions Made

| Decision | Choice | Why (1 sentence) | Source |
| --- | --- | --- | --- |
| Automatic set | `groups.red` (red ≤ 14 days + ran-out) | Same rule as the profile marker, so the two can't disagree. | Research / PRD |
| Data path | Props from `ProfileOverview`, no workspace actions | The list only reads data, so it works in the app and the demo and can't write. | Research |
| Line text | Name + packs: `- Name — N pack(s) (T tabl.)` | Directly usable at the pharmacy; the name already holds the strength. | Plan |
| Pack count | Starts at 1, adjustable 1–9 per row | The user knows what the prescription allows, and `stock.ts` stays unchanged. | Plan |
| Heading line | None | Pastes cleanly into an existing note. | Plan |
| Paused medications | Offered unticked, at the end | Matches "any other medication of the profile". | Plan |
| Order | Urgency order as on screen (red → yellow → green → paused) | Matches what the user just saw; most urgent first. | Plan |
| Copy failure | Preview always shown; on failure select it plus an inline note | Never a dead end on plain-HTTP or locked-down browsers. | Plan |
| Text field | Editable; a tick or pack change writes the list again | Lets the user add a note before copying (user feedback after the first build). | Plan |
| Remembering the choice | Ticks and packs per profile in `sessionStorage` (this tab only); red stays ticked unless unticked | Reopening keeps the choice without touching the database (user feedback). | Plan |
| Footer | Outline Copy left, primary Close right; Copy keeps the dialog open | User feedback after the first build. | Plan |
| Trigger | Outline "Order list", no count | Quiet; "N running out!" already shows the count. | Plan |
| Checkbox | Add shadcn `checkbox` (installed `radix-ui`) | Follows the existing UI kit, with no new dependency. | Plan |

## Scope

**In scope:**
- Pure `order-list.ts` (candidates, default ticks, line and text building) with Vitest tests, written test-first
- `orderListCopiedMessage` in `messages.ts`
- shadcn `checkbox`, `OrderListDialog`, the trigger in `ProfileOverview`
- Manual checks in the app, the demo, on HTTPS and plain HTTP, and under 420px

**Out of scope:** suggested pack counts from the run-out maths, run-out dates in the lines, a heading line, a list for all profiles, a native share sheet, storing the edited text or anything beyond the browser tab, a count badge on the button, E2E tests.

## Architecture / Approach

`ProfileOverview` (server in the app, client in the demo) → `groups` → `OrderListDialog` (client; ticks and packs in state, saved per profile to `sessionStorage` via `order-list-storage.ts`) → `order-list.ts` builds the rows and the text → `navigator.clipboard.writeText`, falling back to selecting the preview text. There's no server action, no demo mutation and no `WorkspaceProvider` change.

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. Order-list text builder | Tested pure rules and the toast wording | Order or format drifting from what the screen shows |
| 2. Order list dialog in the app and demo | Checkbox, dialog, trigger, manual checks in both modes | The clipboard fallback on non-secure origins; mobile layout |

**Prerequisites:** S-03 (done); local stack for the signed-in manual checks.
**Estimated effort:** ~1 session across 2 phases.

## Open Risks & Assumptions

- The clipboard API is missing on plain HTTP; the plan assumes selecting the preview text is an acceptable fallback there.
- A pasted list has no date, so pack counts and urgency can go stale; accepted, since a heading was declined.

## Success Criteria (Summary)

- One tap on Order list → Copy gives a ready-to-paste list of what's running out for that person.
- The user can add any other medication and adjust packs before copying, in the app and the demo.
- The automatic ticks always match the red marker and the "running out" count.
