---
date: 2026-12-10T00:00:00+01:00
researcher: Claude (Opus 5.5) with user Qba
git_commit: 4c74a44
branch: medications/order-list
repository: out-of-pills
topic: "Where and how to build FR-023: a copyable list of medications to order for the selected profile"
tags: [research, codebase, medications, urgency, profile-overview, demo, clipboard]
status: complete
last_updated: 2026-12-10
last_updated_by: Claude (Opus 5.5)
---

# Research: a copyable list of medications to order (FR-023)

**Date**: 2026-12-10
**Researcher**: Claude (Opus 5.5) with user Qba
**Git Commit**: 4c74a44 (plus the uncommitted FR-023 / S-12 edits to `context/foundation/prd.md` and `roadmap.md` on this branch)
**Branch**: medications/order-list
**Repository**: out-of-pills

## Research Question

FR-023 (`context/foundation/prd.md:119`): for the selected profile, the user can get a list of medications to order as plain text to copy (notes app, email). Red (≤ 14 days) and ran-out medications are on it automatically; the user can add any other medication of the profile. It must work in the signed-in app and in the demo, where nothing is written to Supabase (roadmap S-12, `context/foundation/roadmap.md:235`).

What does the codebase already provide for this, where does the feature hook in, and what is missing?

## Summary

- **The data is already on the profile screen, in both modes.** `ProfileOverview` (`src/components/medications/profile-overview.tsx`) is shared by the signed-in page and the demo screen; it builds `OverviewItem[]` with `computeStock` and calls `groupByUrgency(items)` (`profile-overview.tsx:24-36`). `groups.red` is exactly the automatic set FR-023 needs (red + ran-out, paused excluded).
- **The automatic rule matches the profile marker.** The FR-019 red dot uses `overallUrgency([item]) === "red"` (`src/lib/profiles/nav-items.ts:30-31`), which is true exactly for urgency `red` or `ran-out` (`src/lib/medications/stock.ts:482-486`); `groupByUrgency` puts the same two urgencies into `red` (`stock.ts:470-473`). Using `groups.red` keeps the list and the dot consistent without new maths in `stock.ts`.
- **No writes, no workspace actions.** The feature is read-only: it needs no server action, no demo mutation and no change to `WorkspaceProvider` (whose `WorkspaceActions` holds only mutating actions, `src/components/workspace/workspace-provider.tsx:15-26`). Passing the items from `ProfileOverview` as props makes it work in the app and the demo alike, and keeps the "demo never writes to Supabase" rule trivially true.
- **Missing pieces:** there is no clipboard code anywhere in `src/` (grep for `clipboard|execCommand`: no matches), no `checkbox` and no `textarea` component in `src/components/ui/`, and no toast message for copying in `src/lib/feedback/messages.ts`. `radix-ui` is installed (`package.json:23`), so a shadcn checkbox can be added without a new dependency.
- **Natural placement:** next to "Add medication" in the "Medication stock" header row (`profile-overview.tsx:76-83`), shown only when the profile has medications, as a dialog that opens with the red items ticked.

## Detailed Findings

### Urgency and grouping (`src/lib/medications/stock.ts`)

- `Urgency = "ran-out" | "red" | "yellow" | "green" | "paused"` (`stock.ts:13`).
- `urgencyFor(daysLeft)` (`stock.ts:119-124`, not exported): `0` → `ran-out`, `≤ 14` → `red`, `≤ 30` → `yellow`, else `green`.
- `computeStock(input, today)` (`stock.ts:261`) returns `{ pillsLeft, daysLeft, runOutDate, lastCoveredDay, urgency }`; a paused medication gets urgency `paused` with a frozen count (`stock.ts:272-281`, per the inspected function).
- `groupByUrgency(items)` (`stock.ts:461-476`) returns `{ red, yellow, green, paused }`; `ran-out` items go into `red` and sort first via `compareByRunOut`; paused items go only to `paused`, sorted by name.
- `overallUrgency(items)` (`stock.ts:482-486`): `red` if any item is `ran-out` or `red`; paused ignored.

### Data flow to the profile screen (app and demo)

- Signed-in: `src/app/(app)/page.tsx` (Server Component) selects the profile from `?profile=` or the oldest one, loads `listMedications(selected.id)` and renders `<ProfileOverview profile medications today={todayInWarsaw()} />` (`page.tsx:37-48`, per the worker's read).
- Demo: `src/components/demo/demo-profile-screen.tsx` (`"use client"`) takes `{ state, today }` from `useDemo()`, filters `state.medications` by profile and renders the same `<ProfileOverview … />` (`demo-profile-screen.tsx:19, 42-43`). In the demo, `today` is `todayInWarsaw()` from the browser clock (`src/components/demo/demo-provider.tsx:131`).
- `ProfileOverview` has no `"use client"` directive, hooks or data access, so it is a Server Component in the app and client code under the demo. The only client component it renders on this path is `AddMedicationDialog` (`profile-overview.tsx:39`). A new client component rendered from `ProfileOverview` with plain props follows the same pattern.

### What a list line can contain

`OverviewItem` (`src/components/medications/medication-card.tsx:11-18`) = `StockItem` (`id`, `name`, `stock`) plus `dailyDose`, `packageSize`, `pillsCounted`, `countedOn`, `pausedOn`, `schedule`. Available formatters in `src/lib/medications/format.ts`: `formatTablets` (`:46`), `formatShortDate` (`:22`), `formatDosage(dose, schedule)` (`:54`). The medication name field already holds name and strength (FR-007: "name + strength").

### UI building blocks and conventions

- Dialog pattern: trigger `<Dialog><DialogTrigger asChild><Button size="lg">…` (`add-medication-dialog.tsx:69-80`); header/footer as in `pause-medication-dialog.tsx` (title `font-heading text-2xl font-normal`, footer `flex flex-wrap gap-3 sm:justify-end`, outline Cancel via `DialogClose`). `FORM_DIALOG_CONTENT_CLASS` (`src/components/dialogs/form-dialog.ts`) sizes form dialogs. `useSaveGuard` is for dialogs that save; a read-only dialog does not need it.
- Dialog content unmounts on close in this codebase's dialogs, so the selection would reset to the automatic set on every opening.
- `src/components/ui/` has: alert, avatar, button, card, dialog, dropdown-menu, input, label, radio-group, select, separator, sheet, sidebar, skeleton, sonner, toggle, toggle-group, tooltip. No checkbox, no textarea.
- Toasts: `toast.success(message())` from `sonner`, wording in `src/lib/feedback/messages.ts` (exports include `medicationAddedMessage`, `packageAddedMessage`, `demoResetMessage`, `connectionErrorMessage`, …). AGENTS.md's toast rule is written for data changes; a "copied" confirmation is not a data change, but keeping its wording in `messages.ts` follows the same convention.
- Clipboard: no existing helper. `navigator.clipboard.writeText` needs a secure context (HTTPS or localhost) and a user gesture; the Vercel URLs are HTTPS, but a phone hitting the dev server over the LAN via plain HTTP would not have it. A fallback (select the visible text so the user can copy by hand) or an error message is needed.

### Placement

`profile-overview.tsx:76-83`: the "Medication stock" `<h2>` and `{items.length > 0 ? addButton : null}` share a `flex flex-wrap items-center justify-between gap-3` row. A second button can sit beside "Add medication" there, under the same `items.length > 0` condition. On phones below 420px the cards were just reworked (commit `ed5cc01`); the row already wraps.

## Code References

- `src/lib/medications/stock.ts:13` — `Urgency` type
- `src/lib/medications/stock.ts:119-124` — thresholds (`urgencyFor`)
- `src/lib/medications/stock.ts:461-476` — `groupByUrgency` (ran-out merged into red, paused separate)
- `src/lib/medications/stock.ts:482-486` — `overallUrgency`
- `src/lib/profiles/nav-items.ts:27-34` — FR-019 red-dot predicate
- `src/components/medications/profile-overview.tsx:24-39, 76-83` — items, groups, `addButton`, header row
- `src/components/demo/demo-profile-screen.tsx:19, 42-43` — demo renders the same `ProfileOverview`
- `src/components/medications/medication-card.tsx:11-18` — `OverviewItem`
- `src/lib/medications/format.ts:22, 46, 54` — date, tablet and dosage formatters
- `src/components/workspace/workspace-provider.tsx:15-26` — `WorkspaceActions` (mutations only)
- `src/lib/feedback/messages.ts` — toast wording
- `package.json:23` — `radix-ui` installed

## Architecture Insights

- Shared screens get their data as props and their side effects through `WorkspaceProvider`; a feature with no side effects can skip the provider entirely and still work in both modes.
- Urgency classification lives in `stock.ts` and is reused through `groupByUrgency` / `overallUrgency`; the list should reuse `groups.red` rather than re-test thresholds, so FR-015, FR-019 and FR-023 cannot drift apart.
- The text building (which items, in which order, how each line reads) is pure and can be unit-tested with Vitest like `nav-items.test.ts`; the dialog itself is UI.

## Historical Context (from prior changes)

- No prior change mentions a shopping or order list or clipboard use (grep over `context/archive/` and `context/foundation/` for `shopping list|clipboard|order list|to order`: only the new FR-023 / S-12 lines match).
- The red-only automatic rule was settled for the profile marker in the 2026-11-23 frame (roadmap S-09 risk note, `context/foundation/roadmap.md`), and FR-023's note records the same choice for this list.
- The demo's guard (ESLint forbids `@/lib/*/actions`, `@/lib/*/dal` and Supabase imports in demo code, `AGENTS.md`) does not affect a component under `src/components/medications/` that takes props only.

## Related Research

- `context/archive/2026-12-02-demo-mode/research.md` — how shared screens are wired for the demo.

## Open Questions

1. **What each line says** (roadmap S-12 unknown): name and strength only, or also how many packages / tablets to buy, or the run-out date? — product choice for the plan.
2. **Text header:** should the copied text start with a line such as "Medications to order for Mom:"? Useful in an email; noise in a notes app.
3. **Paused medications:** offered as optional additions, or left out? `groupByUrgency` already separates them.
4. **Clipboard failure path:** fallback to selectable text, or an error toast only?
5. **Checkbox component:** add shadcn `checkbox` (uses the installed `radix-ui`) or use another control (e.g. toggle-style rows).
