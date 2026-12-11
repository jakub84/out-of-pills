# Order List Implementation Plan

## Overview

FR-023 (roadmap S-12): on the selected profile's screen, the user opens an "Order list" dialog, gets a list of medications to order and copies it as plain text, for example into a notes app or an email. Red and ran-out medications are ticked automatically, using the same rule as the profile's red marker (FR-019). The user can tick any other medication of the profile, including paused ones, and set how many packs each line asks for. The list works the same way in the signed-in app and in the demo, and writes nothing anywhere.

## Current State Analysis

- `ProfileOverview` (`src/components/medications/profile-overview.tsx:15-91`) is shared by the signed-in page and the demo screen. It already builds `OverviewItem[]` with `computeStock` and calls `groupByUrgency(items)` (`profile-overview.tsx:24-36`). Each item carries `name` (name + strength, FR-007) and `packageSize` (`src/components/medications/medication-card.tsx:11-18`).
- `groupByUrgency` (`src/lib/medications/stock.ts:461-476`) returns `{ red, yellow, green, paused }`. `red` holds ran-out and red items (ran-out first), and each group is sorted by `compareByRunOut` except `paused`, which is sorted by name. `groups.red` is the same set that `overallUrgency` (`stock.ts:482-486`) and the FR-019 marker (`src/lib/profiles/nav-items.ts:30-31`) treat as red.
- The "Medication stock" header row (`profile-overview.tsx:76-85`) holds the `<h2>` and, when the profile has medications, the "Add medication" button, in a wrapping flex row.
- Missing: no clipboard code in `src/`, no `checkbox` in `src/components/ui/`, no "copied" wording in `src/lib/feedback/messages.ts`. `radix-ui` is installed, and `components.json` uses the `radix-nova` style.
- There are no writes: no server action, no demo mutation, no `WorkspaceProvider` change.

## Desired End State

On a profile with at least one medication, an outline **Order list** button sits next to **Add medication**. It opens a dialog that:

- lists every medication of the profile in the on-screen urgency order: ran-out/red, yellow, green, then paused;
- ticks the red and ran-out ones unless the user unticked them, plus whatever the user ticked; the ticks and pack counts are kept per profile for the browser tab (`sessionStorage`, never Supabase);
- has a −/+ pack stepper per ticked row, from 1 to 9 packs, starting at 1;
- shows the text in an editable field, one line per ticked medication and no heading (changing a tick or a pack count writes the list again), e.g.
  ```
  - Aspirin 75 mg — 1 pack (28 tabl.)
  - Metformin 500 mg — 2 packs (120 tabl.)
  ```
- has an outline **Copy** on the left and a primary **Close** on the right. **Copy** copies the field's text, shows the toast "Order list copied" and keeps the dialog open; only Close (or Esc) closes it. If copying fails, the text is selected and an inline note tells the user to copy it by hand. **Copy** is disabled while the text is blank.

It works the same way under `/` (signed in) and `/demo`, and nothing is written to Supabase or the demo store.

### Key Discoveries:

- `groups.red` is the automatic set. Reusing it keeps FR-015, FR-019 and FR-023 consistent (`stock.ts:470-473`, `nav-items.ts:30-31`).
- `ProfileOverview` has no `"use client"`. It renders `AddMedicationDialog` as a client child with plain props (`profile-overview.tsx:39`), and the new dialog follows the same pattern.
- Dialog content unmounts on close (`pause-medication-dialog.tsx:48`), so the ticks and pack counts reset on every opening without extra code.
- `formatTablets` (`src/lib/medications/format.ts:46`) formats tablet totals, including halves.
- Tests for pure helpers live next to them, e.g. `src/lib/profiles/nav-items.test.ts`.

## What We're NOT Doing

- No suggested pack count from the run-out maths. Each line starts at 1 pack, and `stock.ts` is not changed.
- No run-out date or tablets-left figure in the copied lines (the user chose name + packs).
- No heading line in the copied text.
- No list covering all profiles at once (FR-023 is per profile).
- No native share sheet (`navigator.share`), only the clipboard with a manual-copy fallback.
- No storing the edited text, and no persistence beyond the browser tab: only ticks and pack counts are kept, in `sessionStorage`.
- No count badge on the "Order list" button (the user chose a plain label).
- No E2E/Playwright tests (no Playwright setup in the repo).

## Implementation Approach

The selection and text logic goes into a pure module, `src/lib/medications/order-list.ts`, written test-first with Vitest. The dialog is a thin client component that holds the ticks and pack counts in state, renders the preview from the pure builder and copies it. `ProfileOverview` passes it `groups` and the profile name as props, so the app and the demo get it without touching `WorkspaceProvider`.

## Critical Implementation Details

**Clipboard fallback.** `navigator.clipboard.writeText` exists only in secure contexts (HTTPS or localhost) and must run inside the click handler. Treat a missing `navigator.clipboard` the same as a rejected promise. In both cases keep the dialog open, focus the preview and select all its text, then show the inline note. The preview must therefore be a selectable element, such as a read-only `<textarea>` styled with existing tokens or an element selected through the Selection API. A paragraph the user cannot select programmatically is not enough.

## Phase 1: Order-list text builder

### Overview

A pure, unit-tested module that turns the urgency groups into the dialog's rows, the default ticks and the copied text, plus the toast wording.

### Changes Required:

#### 1. Order-list helpers

**File**: `src/lib/medications/order-list.ts` (new) and `src/lib/medications/order-list.test.ts` (new, written first)

**Intent**: Single place for which medications the list offers, which are ticked by default and how a line reads, so the dialog holds no rules of its own and the rules are tested.

**Contract**:
- `ORDER_PACKS_MIN = 1`, `ORDER_PACKS_MAX = 9`.
- `orderCandidates(groups)` takes the `groupByUrgency` result (generic over `StockItem & { packageSize: number }`) and returns the items in the order `red` (ran-out first, as grouped), `yellow`, `green`, `paused`, each group keeping its order.
- `defaultOrderSelection(groups)` returns the ids of `groups.red`, nothing else.
- `formatOrderLine(name, packs, packageSize)` returns `- <name> — <packs> pack|packs (<formatTablets(packs × packageSize)> tabl.)`, with "pack" for exactly 1 and "packs" otherwise. The separator is an em dash with spaces.
- `buildOrderText(candidates, selection)` takes `selection` as a map from id to pack count and returns the lines of the selected candidates in candidate order, joined with `\n`, with no heading and no trailing newline. An empty selection gives `""`. Pack counts are clamped to `ORDER_PACKS_MIN`–`ORDER_PACKS_MAX`.

#### 2. Copy toast wording

**File**: `src/lib/feedback/messages.ts`

**Intent**: Keep the "copied" confirmation wording with the other toast wording.

**Contract**: `orderListCopiedMessage(): string` returns `"Order list copied"`.

### Success Criteria:

#### Automated Verification:

- Tests in `order-list.test.ts` are written first and fail before the module exists
- `npm test` passes, with cases for: red and ran-out ticked by default with paused, yellow and green not ticked; candidate order red → yellow → green → paused; "1 pack (28 tabl.)" vs "2 packs (56 tabl.)"; a half-tablet package size formatted by `formatTablets`; empty selection → `""`; text follows candidate order whatever order the items were ticked in; pack count clamped to 1–9
- `npm run lint` passes

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 2: Order list dialog in the app and demo

### Overview

The checkbox primitive, the dialog and its trigger on the profile screen, checked by hand in both modes.

> **Change 2026-12-10 (user feedback after the first build):** the text field is editable (changing a tick or a pack count writes the list again); ticks and pack counts are kept per profile for the browser tab in `sessionStorage` (`src/lib/medications/order-list-storage.ts`, key `out-of-pills-order-list`, never Supabase), and red medications stay ticked unless the user unticked them (`tickedOrderIds`); footer buttons are an outline **Copy** on the left and a primary **Close** on the right; Copy shows the toast and keeps the dialog open (only Close or Esc closes it). Copy is disabled while the text is blank. These replace the "Cancel / Copy" footer and the read-only preview described below.

### Changes Required:

#### 1. Checkbox primitive

**File**: `src/components/ui/checkbox.tsx` (new)

**Intent**: Add the shadcn checkbox for the selectable rows, matching the existing `radix-nova` components.

**Contract**: Added with the shadcn CLI (`npx shadcn@latest add checkbox`), backed by the installed `radix-ui`. No new dependency. Any style changes go in this file, not at call sites.

#### 2. Order list dialog

**File**: `src/components/medications/order-list-dialog.tsx` (new, `"use client"`)

**Intent**: Let the user review, adjust and copy the list. The dialog holds the ticks and pack counts in local state and gets every rule from `order-list.ts`.

**Contract**:
- Props: `{ profileName: string; groups: UrgencyGroups }`, with no actions and no workspace hooks.
- Trigger: `<Button variant="outline" size="lg">Order list</Button>` through `DialogTrigger asChild`. `DialogContent` uses `FORM_DIALOG_CONTENT_CLASS`, and the body is a child component so the state resets when the dialog closes.
- Header: title "Order list", with a description that names the profile and says the medications running out are already ticked.
- One row per `orderCandidates(groups)` item: a checkbox with a label showing the medication name, its urgency dot (`urgencyBgClass`), and the −/+ stepper with the pack count, enabled only while the row is ticked. A pack count changed on a row is kept if the row is unticked and ticked again within the same opening.
- The preview shows `buildOrderText(...)`, or a muted "Tick a medication to add it to the list." when it is empty.
- Footer: outline **Cancel** (`DialogClose`) and primary **Copy**, disabled while the text is empty. A successful copy runs `toast.success(orderListCopiedMessage())` and closes the dialog. A failed copy keeps the dialog open and uses the fallback described in Critical Implementation Details, with an inline `Alert`: "Couldn't copy automatically. The list is selected — copy it with your device's copy command."
- The stepper buttons have accessible labels, e.g. "Fewer packs of Aspirin 75 mg" / "More packs of Aspirin 75 mg", and are disabled at 1 and at 9 respectively.

#### 3. Trigger on the profile screen

**File**: `src/components/medications/profile-overview.tsx`

**Intent**: Put the Order list button next to Add medication, shown only when the profile has medications.

**Contract**: In the "Medication stock" header row (`profile-overview.tsx:76-85`), when `items.length > 0`, render the two buttons in one wrapping group: `<OrderListDialog profileName={profile.name} groups={groups} />` before the primary `addButton`. The empty-state path (`NoMedications`) is unchanged.

### Success Criteria:

#### Automated Verification:

- `npm test` passes
- `npm run lint` passes, including the demo import boundaries
- `npm run build` passes

#### Manual Verification:

- Signed in, on a profile with red, ran-out, yellow, green and paused medications: the dialog opens with only the red and ran-out rows ticked, the rows are in the on-screen order, and the preview matches the line format
- Ticking a yellow and a paused medication adds their lines in candidate order; −/+ changes "1 pack (N tabl.)" to "2 packs (2N tabl.)"; Copy is disabled with nothing ticked
- Copy on the Vercel preview (HTTPS) puts the exact preview text on the clipboard, shows "Order list copied" and closes the dialog; reopening starts again from the red ticks
- On a plain-HTTP origin (e.g. the dev server opened from a phone over the LAN), Copy keeps the dialog open, selects the preview text and shows the inline note
- In `/demo` the dialog works the same on the sample data, and no request goes to Supabase (network tab)
- Under 420px, the header row wraps cleanly, and the dialog rows and stepper fit without horizontal scrolling
- A profile with no medications shows no Order list button

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Testing Strategy

### Unit Tests:

- `order-list.test.ts`: default selection = red + ran-out only; candidate order across all five urgencies, with ran-out ahead of red; singular and plural packs; tablet totals including halves; empty text; output order independent of tick order; clamping to 1–9. Fixtures follow `nav-items.test.ts`: build items with `computeStock` on a fixed date, then `groupByUrgency`.

### Integration Tests:

- None automated (no E2E setup). The demo's no-write guarantee is enforced by its ESLint import boundaries and by the component taking props only.

### Manual Testing Steps:

1. Signed in, open a profile with mixed urgencies → Order list → check the default ticks, the order and the preview.
2. Tick extra rows, change pack counts, untick and re-tick a row → the preview updates and keeps the changed count.
3. Copy on HTTPS → paste into a notes app and check the text matches the preview exactly.
4. Copy on plain HTTP from a phone → the fallback selects the text and shows the note.
5. Repeat 1–3 in `/demo` with the network tab open.

## Performance Considerations

None. The data is already computed for the page, and the dialog only reformats a handful of items.

## Migration Notes

None. There are no schema or data changes.

## References

- Related research: `context/changes/order-list/research.md`
- Requirement: `context/foundation/prd.md` FR-023; roadmap S-12 (`context/foundation/roadmap.md`)
- Shared screen and grouping: `src/components/medications/profile-overview.tsx:24-39, 76-85`, `src/lib/medications/stock.ts:461-486`
- Dialog pattern: `src/components/medications/pause-medication-dialog.tsx`, `src/components/dialogs/form-dialog.ts`
- Pure-helper test pattern: `src/lib/profiles/nav-items.test.ts`

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Order-list text builder

#### Automated

- [x] 1.1 Tests in `order-list.test.ts` are written first and fail before the module exists — ca2cc48
- [x] 1.2 `npm test` passes, with cases for: red and ran-out ticked by default with paused, yellow and green not ticked; candidate order red → yellow → green → paused; "1 pack (28 tabl.)" vs "2 packs (56 tabl.)"; a half-tablet package size formatted by `formatTablets`; empty selection → `""`; text follows candidate order whatever order the items were ticked in; pack count clamped to 1–9 — ca2cc48
- [x] 1.3 `npm run lint` passes — ca2cc48

### Phase 2: Order list dialog in the app and demo

#### Automated

- [x] 2.1 `npm test` passes — a5bb4d0
- [x] 2.2 `npm run lint` passes, including the demo import boundaries — a5bb4d0
- [x] 2.3 `npm run build` passes — a5bb4d0

#### Manual

- [x] 2.4 Signed in, on a profile with red, ran-out, yellow, green and paused medications: the dialog opens with only the red and ran-out rows ticked, the rows are in the on-screen order, and the preview matches the line format — a5bb4d0
- [x] 2.5 Ticking a yellow and a paused medication adds their lines in candidate order; −/+ changes "1 pack (N tabl.)" to "2 packs (2N tabl.)"; Copy is disabled with nothing ticked — a5bb4d0
- [x] 2.6 Copy on the Vercel preview (HTTPS) puts the exact preview text on the clipboard, shows "Order list copied" and closes the dialog; reopening starts again from the red ticks — a5bb4d0
- [x] 2.7 On a plain-HTTP origin (e.g. the dev server opened from a phone over the LAN), Copy keeps the dialog open, selects the preview text and shows the inline note — a5bb4d0
- [x] 2.8 In `/demo` the dialog works the same on the sample data, and no request goes to Supabase (network tab) — a5bb4d0
- [x] 2.9 Under 420px, the header row wraps cleanly, and the dialog rows and stepper fit without horizontal scrolling — a5bb4d0
- [x] 2.10 A profile with no medications shows no Order list button — a5bb4d0
