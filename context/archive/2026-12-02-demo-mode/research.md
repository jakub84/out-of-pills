---
date: 2026-12-02T13:38:18+01:00
researcher: Claude (Opus 5.5) with Qba
git_commit: 8755829
branch: demo/demo-mode
repository: out-of-pills
topic: "How can demo mode (FR-020, S-10) let visitors try the app on editable sample data without signing in and without writing to Supabase?"
tags: [research, demo-mode, routing, proxy, dal, server-actions, app-shell, stock]
status: complete
last_updated: 2026-12-02
last_updated_by: Claude (Opus 5.5)
---

# Research: Demo mode without signing in (FR-020, S-10)

**Date**: 2026-12-02T13:38:18+01:00
**Researcher**: Claude (Opus 5.5) with Qba
**Git Commit**: 8755829 (master after #34; archive PR #35 not yet merged)
**Branch**: demo/demo-mode
**Repository**: out-of-pills

## Research Question

What must change so a signed-out visitor can open "Try without signing in", click through and edit
pre-filled sample profiles and medications with a clear test-mode label, while nothing is persisted,
nothing reaches other users and nothing is written to Supabase (AGENTS.md hard rule)?

## Summary

- **Every read and write of app data is server-side and tied to a session.** Reads go through three
  `server-only` DAL modules whose functions all call `getCurrentUser()`, which redirects to `/sign-in`
  without a session (`src/lib/auth/dal.ts:17-31`, `src/lib/profiles/dal.ts:32,51`,
  `src/lib/medications/dal.ts:73,92`). Writes are `"use server"` actions that all start with
  `getCurrentUser()` and refresh the screen only through `revalidatePath("/", "layout")`
  (`src/lib/medications/actions.ts`, `src/lib/profiles/actions.ts`). None of the signed-in pages or
  account components can render for a visitor as they are.
- **The proxy blocks any new public route.** Signed-out requests to any path outside
  `PUBLIC_AUTH_PATHS` (`/sign-in`, `/sign-up`, `/forgot-password`) and `PASS_THROUGH_PATHS`
  (`/auth/confirm`, `/auth/sign-out`) are redirected to `/sign-in` (`src/lib/supabase/proxy.ts:7,10,55-63`).
  A demo route needs its own entry there.
- **Client components never load data; they get it as props and call actions imported directly.**
  On this commit, 11 imports of `@/lib/{medications,profiles}/actions` exist: 6 in medication dialogs,
  1 in `delete-profile-dialog.tsx`, 1 in `display-name-form.tsx`, and 3 in pages that pass
  `createProfile`/`updateProfile` to `ProfileForm` as a prop (grep of `src/`, see Code References).
  Reusing the dialogs in a demo therefore needs a way to swap the action they call.
- **The domain logic is already browser-safe and was deliberately kept that way for this slice.**
  `stock.ts` has no imports; `validation.ts`, `format.ts` and `schedule-columns.ts` import only
  `./stock` (agent inspection of import lines). The S-07 research states that pure `stock.ts`
  functions "are also what demo mode (S-10 …) will reuse"
  (`context/archive/2026-11-20-edit-and-pause-medication/research.md:107`).
- **No browser storage or browser Supabase client exists** (`src/` grep: no `localStorage`,
  `sessionStorage`, `indexedDB` or `createBrowserClient`; the only browser persistence is the sidebar
  cookie at `src/components/ui/sidebar.tsx:85`).
- **Consequence:** the approach that satisfies the hard rule with the least risk is a separate public
  `/demo` route whose state lives only in the browser (seeded sample data, reset per the open product
  decision), reusing the presentational components and the pure logic, with the dialogs' actions
  swapped for local demo functions of the same signature. Server-side alternatives either need
  session-like storage outside Supabase (cookies, ~4 KB) or write to Supabase (anonymous sign-in),
  which the hard rule forbids. See Architecture Insights.

## Detailed Findings

### Routing and the proxy

- Matcher covers every path except Next internals and image files (`src/proxy.ts:9-14`).
- `matches()` compares an exact path or that path followed by `/` (`src/lib/supabase/proxy.ts:12-14`);
  signed-in state comes from `getClaims()` (`:50-51`).
- Pass-through paths are allowed for everyone (`:55-57`); auth paths send signed-in users to `/`
  (`:59-61`); every other path sends signed-out users to `/sign-in` (`:63`).
- Adding `/demo` to `PUBLIC_AUTH_PATHS` would bounce signed-in users to `/`; a new public list (open
  to both) or the pass-through list keeps the demo reachable either way. Which behaviour signed-in
  users should get is a product choice (Open Questions).
- `/` decides between onboarding and the main screen inside `SelectedProfile`
  (`src/app/(app)/page.tsx:51-55`): no caregiver → `/onboarding/name`, no profiles →
  `/onboarding/profile`; then the profile from `?profile=` with the oldest as fallback (`:26-28`) and
  `listMedications` (`:60`).

### Entry point on the auth screens

- Sign-in page footer "Don't have an account? Sign up" (`src/app/(auth)/sign-in/page.tsx:20-25`) and
  sign-up footer "Already have an account? Log in" (`src/app/(auth)/sign-up/page.tsx:13-18`) are the
  natural places for "Try without signing in"; PRD Access Control puts the entry on the sign-in /
  sign-up surface (`context/foundation/prd.md:151`).
- `AuthCard` (`src/app/_components/auth-card.tsx:10-28`) is shared with `/forgot-password` and
  `/reset-password`, so a link there would appear on those pages too.
- No "demo" string exists in `src/` (case-insensitive grep, agent report).

### Data access (reads)

- Types live in the `server-only` DAL files: `Caregiver`, `Profile` (`src/lib/profiles/dal.ts:16-24`),
  `Medication` with `schedule: Schedule`, `ProfileMedication` (`src/lib/medications/dal.ts:10-26`).
  Type-only imports are erased at build, so a client module can import them; moving them to a shared
  module would make the boundary explicit (inference, not tested).
- `(app)/page.tsx:61-72` turns each medication into an `OverviewItem` with
  `computeStock(medication, today)` and groups with `groupByUrgency` (`:74`); `today` comes from the
  server's `todayInWarsaw()` and is passed to the dialogs.
- `AppSidebar` → `SidebarProfiles` (`src/components/app-shell/app-sidebar.tsx:70-102`) calls
  `listProfiles()` and `listAllMedications()` and passes `ProfileNavItem[]` (with `runningOut`,
  `medicationCount`) to the client `ProfileNav`.

### Writes (server actions) and their callers

- Medication actions (`src/lib/medications/actions.ts`): `addMedication`, `addPackage`,
  `correctPillCount`, `editMedication`, `pauseMedication`, `resumeMedication`, `removeMedication`.
  The stock ones run through `guardedUpdate`, which reads the stored row, compares it with the
  hidden baseline fields, rebases with the pure `stock.ts` helpers, writes with an optimistic `.eq`
  guard and calls `revalidatePath("/", "layout")`.
- Profile actions (`src/lib/profiles/actions.ts`): `saveDisplayName` (onboarding, redirects),
  `createProfile` (RPC, returns `profileId`), `updateProfile`, `deleteProfile` (RPC).
- Every client caller follows `useActionState(async (prev, fd) => runSaveAction(() =>
  guardSave(() => action(prev, fd)), initialState))`, then a toast from `messages.ts` and
  `onSaved()` / `navigate(...)` (e.g. `add-medication-dialog.tsx:112-129`,
  `src/lib/feedback/run-save-action.ts:12`, `src/components/dialogs/use-save-guard.ts:11`). Fresh
  data arrives only through the server re-render that `revalidatePath` triggers, so a demo must
  re-render from its own state instead.
- The action signature `(prev: State, formData: FormData) => Promise<State>` is the seam: a demo
  function with the same signature can be passed in place of the server action, and it can reuse
  `validation.ts` for field errors and `stock.ts` for rebases.

### Server vs client components

- Server Components without hooks: `medication-card.tsx`, `medication-overview.tsx` (first line is an
  import, no `"use client"`), `app-header.tsx`, `profile-avatar.tsx`, `stock-illustration.tsx`. A
  component without the directive becomes a client component when imported from a client tree, so
  these can be rendered from a client demo page as long as their imports stay browser-safe.
- `medication-card.tsx` imports `AddPackageDialog` and `MedicationOptionsMenu`, which import server
  actions; importing an action reference into the client is allowed by Next, but in the demo it must
  not be the one that runs.
- Account components need a session: `UserGreeting` / `UserMenu` (`user-menu.tsx:21-33,40-80`),
  `SidebarAccount` (`sidebar-account.tsx:11-43`), both with a sign-out form posting to
  `/auth/sign-out`. A demo needs its own header/footer content (e.g. a test-mode label, "Exit demo",
  "Create account").
- `ProfileNav` (`src/components/app-shell/profile-nav.tsx`, client) takes profiles as props but
  hardcodes `href={`/?profile=…`}` (`:86`), `href="/profiles/new"` (`:121`) and the active-path checks
  (`:64` and around `:30-38`). Demo links need a base path or a different nav.
- Profile create/edit are separate routes (`/profiles/new`, `/profiles/[id]/edit`) rendering
  `ProfileForm` with the action as a prop; a demo needs equivalent routes or an in-page form.

### Dates in a browser-only demo

- Today's date is taken on the server and passed down because a fast device clock could push the
  previewed run-out date later than the real one (`add-medication-dialog.tsx:46-51`,
  `stock-dialog-parts.tsx` `StockDialogProps.today` comment). A browser-only demo has the same
  concern for its "today"; the demo page can still receive `todayInWarsaw()` from its server shell.
  Because demo data is not real, the guardrail matters less there, but keeping one source of
  "today" avoids two code paths.

## Code References

- `src/proxy.ts:9-14` - proxy matcher (all paths except internals and images)
- `src/lib/supabase/proxy.ts:7,10` - `PUBLIC_AUTH_PATHS`, `PASS_THROUGH_PATHS`
- `src/lib/supabase/proxy.ts:55-63` - redirect rules for signed-in / signed-out users
- `src/lib/auth/dal.ts:17-31` - `getCurrentUser()`, redirects to `/sign-in` without a session
- `src/lib/profiles/dal.ts:16-24,31,50` - `Caregiver`, `Profile`, `getCaregiver()`, `listProfiles()`
- `src/lib/medications/dal.ts:10-26,72,90` - `Medication`, `ProfileMedication`, `listAllMedications()`, `listMedications()`
- `src/app/(app)/page.tsx:26-28,51-74` - profile selection, onboarding redirects, stock computation
- `src/app/(app)/layout.tsx:17-38` - shell: header with Suspense account parts, sidebar
- `src/components/app-shell/app-sidebar.tsx:59-102` - sidebar data loading
- `src/components/app-shell/user-menu.tsx:21-80`, `sidebar-account.tsx:11-43` - session-bound account UI
- `src/components/app-shell/profile-nav.tsx:64,86,121` - hardcoded paths
- `src/app/(auth)/sign-in/page.tsx:20-25`, `src/app/(auth)/sign-up/page.tsx:13-18` - entry link location
- Direct action imports (client): `add-medication-dialog.tsx:21`, `add-package-dialog.tsx:28`,
  `correct-count-dialog.tsx:19`, `edit-medication-dialog.tsx:23`, `pause-medication-dialog.tsx:20`,
  `remove-medication-dialog.tsx:20` (all in `src/components/medications/`),
  `src/components/app-shell/delete-profile-dialog.tsx:22`,
  `src/app/onboarding/_components/display-name-form.tsx:11`
- Action passed as prop: `src/app/(app)/profiles/new/page.tsx:7`, `src/app/(app)/profiles/[id]/edit/page.tsx:7`, `src/app/onboarding/profile/page.tsx:7`
- `src/lib/medications/stock.ts` - pure run-out maths (no imports)
- `src/lib/feedback/run-save-action.ts:12`, `src/components/dialogs/use-save-guard.ts:11` - save wrappers
- `src/components/ui/sidebar.tsx:85` - only browser persistence today (sidebar cookie)

## Architecture Insights

Options for where demo state lives, checked against the hard rule and FR-020:

1. **Browser-only state on a public `/demo` route (fits).** A client provider seeded with sample data
   holds profiles and medications; demo functions with the server actions' signature update it using
   `validation.ts` and `stock.ts`; pages render from it. `sessionStorage` (or memory only) gives
   "reset on exit" and keeps each tab private; nothing leaves the browser, so nothing reaches other
   users. Cost: the dialogs need their action injected (prop or context) instead of the direct import,
   the account UI and `ProfileNav` links need demo variants, and the overview page logic
   (`page.tsx:61-74`) should move into a shared function both pages call.
2. **Server-rendered demo with state in a cookie (possible, weaker).** Server actions write to a demo
   cookie instead of Supabase. It keeps the server render path but is limited to ~4 KB per cookie,
   sends visitor-typed data on every request, and still needs every action and DAL call to branch on
   demo mode. More moving parts for no requirement it uniquely meets.
3. **Supabase anonymous sign-in (rejected).** It writes rows to Supabase, which AGENTS.md forbids, and
   would need cleanup of abandoned demo data.

Other observations:

- The S-05 schedule model and the S-11 avatar catalogue are meant to be reused by demo data
  (`context/changes/irregular-dosage/plan.md:59`, `context/archive/2026-11-18-profile-avatars/plan.md:34`).
- The success toast convention (AGENTS.md: toasts from `messages.ts` via `runSaveAction`) can apply
  unchanged if demo functions return the same state shapes.
- The roadmap names "never writes to the database" as the main thing to verify (`roadmap.md:218`);
  a structural guard (demo modules never import `@/lib/supabase/*` or the action modules) is easier
  to check than runtime branching.

## Historical Context (from prior changes)

- `context/foundation/prd.md:75-76` - FR-020 (must-have) and the Socrates resolution: never
  persisted, clearly labelled, nothing reaches other users. Supported as stated.
- `context/foundation/prd.md:151` - demo entry on sign-in / sign-up; changes "reset on exit / after
  time". Reset timing still open.
- `AGENTS.md` Hard Rules - "Demo mode … never writes to Supabase."
- `context/foundation/roadmap.md:210-218` - S-10 outcome, prerequisites S-05–S-09 and S-11, open reset
  question, risk "must never write to the database". S-05 shows `implementing` on this branch only
  because archive PR #35 (which marks it done) is not merged yet.
- `context/archive/2026-11-20-edit-and-pause-medication/research.md:107` - demo will reuse pure
  `stock.ts` functions.
- `context/changes/irregular-dosage/plan.md:59`, `research.md:159` - demo sample data should use the
  schedule model. (Moved to `context/archive/2026-11-23-irregular-dosage/` by PR #35.)
- `context/archive/2026-11-18-profile-avatars/plan.md:34` - demo reuses the avatar catalogue.
- `context/archive/2026-11-20-rename-and-delete/research.md:117` - rename, delete and avatar actions
  will need a demo path.
- `context/archive/2026-11-16-first-medication-run-out/plan.md:19` - the Figma mock's sample numbers
  are one day off the rounding rule; do not copy them into demo data unchecked.
- No Figma node exists for the demo entry or the test-mode banner (search of `context/`).

## Related Research

- `context/archive/2026-11-20-edit-and-pause-medication/research.md`
- `context/archive/2026-11-20-rename-and-delete/research.md`
- `context/changes/irregular-dosage/research.md` (archived by PR #35)

## Open Questions

Product decisions for `/10x-plan` (owner: user):

1. **Reset timing** (`roadmap.md:217`): on leaving the page / closing the tab (`sessionStorage` or
   memory), after a time limit, or both.
2. **Signed-in visitors on `/demo`**: allowed, or redirected to `/`?
3. **Sample data set**: how many profiles and medications, and which states to show (red / yellow /
   green, ran out, paused, every-N-days and weekday schedules, avatars).
4. **Scope of the demo**: every feature (add/edit/restock/correct/pause/remove medication, create /
   rename / delete profile, change avatar) or a subset; whether onboarding (name, first profile) is
   skipped.
5. **Label and exit**: wording and placement of the test-mode label; what "Exit demo" leads to
   (sign-up or sign-in). No mock exists.

Technical choices for the plan: how the action is injected into the dialogs (prop vs context), where
shared types and the overview computation move, and whether `/demo` reuses the `(app)` layout
components with demo variants or gets its own layout.
