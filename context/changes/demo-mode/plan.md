# Demo Mode Implementation Plan

## Overview

Let a signed-out visitor "Try without signing in" (FR-020, roadmap S-10): a public `/demo` route shows
the same screens and dialogs as the signed-in app, on sample profiles and medications held only in the
browser tab. Every change works on that local copy; nothing is sent to Supabase (AGENTS.md hard rule),
nothing reaches other users, and a banner says it is a test mode.

## Current State Analysis

- Reads go through `server-only` DAL functions that require a session (`src/lib/auth/dal.ts:17-31`,
  `src/lib/profiles/dal.ts:31,50`, `src/lib/medications/dal.ts:72,90`); writes are server actions that
  start with `getCurrentUser()` and refresh the screen through `revalidatePath("/", "layout")`.
- The proxy sends signed-out visitors on any path outside `PUBLIC_AUTH_PATHS` / `PASS_THROUGH_PATHS`
  to `/sign-in` (`src/lib/supabase/proxy.ts:7,10,55-63`).
- Client components get data as props but import actions directly: the 6 medication dialogs and
  `src/components/app-shell/delete-profile-dialog.tsx:22`. `ProfileForm` already takes its action as a
  prop (`src/components/profiles/profile-form.tsx:37-45`).
- Paths are hardcoded: `ProfileNav` (`/?profile=`, `/profiles/new`, the `/profiles/<id>/edit` regex —
  `profile-nav.tsx:29-38,64,86,121`), `ProfileOptionsMenu` (`navigate` to the edit page),
  `DeleteProfileDialog` (`navigate("/")`), `ProfileForm` (`navigate("/?profile=…")`, `:130-131`).
- The profile screen lives in `SelectedProfile` (`src/app/(app)/page.tsx:51-131`) and the sidebar
  items are built in `SidebarProfiles` (`src/components/app-shell/app-sidebar.tsx:70-102`), both
  server-only because they call the DAL.
- Pure logic usable in the browser: `stock.ts`, `validation.ts`, `format.ts`, `schedule-columns.ts`,
  `src/lib/profiles/validation.ts`, `src/lib/auth/validation.ts` (`readField`), `feedback/messages.ts`.
- No browser storage and no browser Supabase client exist.
- Full mapping: `context/changes/demo-mode/research.md`.

## Desired End State

- Sign-in and sign-up pages show "Try without signing in" → `/demo`, reachable signed in or out.
- `/demo` opens on the first sample profile with the normal header, sidebar, overview, cards and
  dialogs, under a persistent banner "Demo — changes aren't saved and reset when you close this tab"
  with **Reset demo** and **Create account** (→ `/sign-up`, clears the demo). The sidebar footer offers
  the same two actions instead of the account email.
- Three sample profiles (Mom, Dad, Me) with 2–3 medications each; together they show red, yellow,
  green, ran out ("Not enough for a dose"), paused, every-N-days and weekday schedules, an avatar
  portrait and an initial, and the red sidebar dot.
- Every medication action and create / rename / change avatar / delete profile work on the demo copy
  with the same validation messages and toasts as the app. Onboarding is not part of the demo.
- Edits survive reloads and in-app navigation in that tab; closing the tab, Reset demo or Create
  account brings the sample data back.
- No request from `/demo` reaches Supabase; lint fails if demo code imports Supabase, the DAL or the
  server actions.

Verify: `npm run lint`, `npm test`, `npm run build`, and the manual checks per phase.

### Key Discoveries:

- A Server Component layout can pass server actions to a client provider as props, so the shared
  context module never imports the actions itself (`src/app/(app)/layout.tsx` is already a Server
  Component).
- `ProfileFormAction` (`profile-form.tsx:37-40`) and the medication actions share the shape
  `(prev, formData) => Promise<State>` — the seam the demo plugs into.
- `ProfileForm` is also used by onboarding (outside the `(app)` layout), so the context needs a
  signed-in default for paths.
- `MedicationCard` / `medication-overview.tsx` have no `"use client"` and no hooks, so they render
  inside a client tree as well (`medication-card.tsx:1`, `medication-overview.tsx:1`).

## What We're NOT Doing

- Onboarding in the demo (name, first profile); the demo starts on the main screen.
- A time-based reset; the demo resets when the tab closes or on Reset demo / Create account.
- Redirecting signed-in users away from `/demo`.
- Any server-side demo state (cookies, anonymous Supabase sign-in, demo tables).
- Copying demo data into a new account after sign-up.
- Changes to the database, RLS or migrations.
- New Figma mocks; the banner uses existing tokens and components.

## Implementation Approach

Three steps, each verifiable on its own: first add the seams (actions and paths through a context,
shared overview and sidebar building blocks) and prove the signed-in app is unchanged; then build the
demo store as pure, unit-tested code; then wire the `/demo` routes and the entry points. Demo
mutations reuse the same validation and `stock.ts` helpers as the server actions, so results match
the real app. A lint rule makes "demo never writes to Supabase" a structural check rather than a
review item.

## Critical Implementation Details

- **Hydration.** Demo state comes from `sessionStorage`, which the server render cannot see: render the
  demo content only after the client store has loaded (a loader until then), so server and client
  HTML match.
- **Today in the demo.** The demo computes "today" in the browser with `todayInWarsaw()` on each
  render instead of receiving it from the server. Demo data is fictional, so the fast-device-clock
  guardrail behind the server-supplied date does not apply, and this keeps the demo layout static
  under `cacheComponents` (no `connection()` / Suspense for the date).
- **Search params.** `useSearchParams()` in the demo pages needs a `<Suspense>` boundary under
  `cacheComponents`, as `ProfileNav` already documents.

## Phase 1: Shared seams (no behaviour change)

### Overview

Route actions and paths through a workspace context, and move the profile overview and sidebar item
building into shared code, so the demo can reuse them. The signed-in app must behave exactly as today.

### Changes Required:

#### 1. Shared types

**File**: `src/lib/profiles/types.ts`, `src/lib/medications/types.ts` (new); `src/lib/profiles/dal.ts`, `src/lib/medications/dal.ts`

**Intent**: Move `Caregiver`, `Profile`, `Medication` and `ProfileMedication` out of the `server-only`
DAL files so client and demo code can import them without touching the DAL.

**Contract**: Same type shapes; the DAL files import and re-export them so existing imports keep working.

#### 2. Workspace paths

**File**: `src/lib/workspace/paths.ts` (new), `src/lib/workspace/paths.test.ts` (new)

**Intent**: One place that builds in-app hrefs for a base path, so the app (`""`) and the demo
(`"/demo"`) share navigation code.

**Contract**: `workspacePaths(basePath: "" | "/demo")` → `{ home, profile(id), newProfile, editProfile(id), editedProfileId(pathname) }`
(`home` is `/` or `/demo`; ids URI-encoded; `editedProfileId` replaces the regex in `profile-nav.tsx`).
Unit-tested for both base paths.

#### 3. Workspace context

**File**: `src/components/workspace/workspace-provider.tsx` (new, `"use client"`); `src/app/(app)/layout.tsx`

**Intent**: Provide the data-changing actions and the base path to the shared dialogs and navigation.
The signed-in layout passes the server actions as props; the context module itself imports no actions.

**Contract**: `WorkspaceProvider({ basePath, actions, children })`; `useWorkspacePaths()` (defaults to
`basePath ""` without a provider, for onboarding) and `useWorkspaceActions()` (throws without a
provider). `WorkspaceActions` = `addMedication`, `addPackage`, `correctPillCount`, `editMedication`,
`pauseMedication`, `resumeMedication`, `removeMedication`, `createProfile`, `updateProfile`,
`deleteProfile`, typed by the existing form-state types.

#### 4. Dialogs and navigation use the context

**File**: `src/components/medications/{add-medication,add-package,correct-count,edit-medication,pause-medication,remove-medication}-dialog.tsx`, `src/components/app-shell/{delete-profile-dialog,profile-nav,profile-options-menu}.tsx`, `src/components/profiles/profile-form.tsx`

**Intent**: Replace the direct action imports with `useWorkspaceActions()` and the hardcoded hrefs with
`useWorkspacePaths()`. `ProfileForm` keeps its `action` prop and builds its after-save href from the paths.

**Contract**: No file under `src/components/` imports `@/lib/*/actions`. Rendered markup and behaviour
in the signed-in app unchanged.

#### 5. Shared profile overview

**File**: `src/components/medications/profile-overview.tsx` (new, no `"use client"`); `src/app/(app)/page.tsx`

**Intent**: Move the rendering in `SelectedProfile` (stock computation, grouping, header, tiles,
groups, add button) into a component both the app page and the demo page render.

**Contract**: `ProfileOverview({ profile: Profile, medications: Medication[], today: string })`;
`SelectedProfile` keeps the session reads and redirects and renders it.

#### 6. Shared sidebar pieces

**File**: `src/lib/profiles/nav-items.ts` (new) with test; `src/components/app-shell/app-sidebar.tsx`, `profile-nav.tsx`

**Intent**: Move the `ProfileNavItem` building (running-out dot, medication counts) into a pure function,
and split `AppSidebar` into a presentational frame with slots for the profile list and the footer.

**Contract**: `buildProfileNavItems(profiles, medications | null, today): ProfileNavItem[]` (type moves
with it); `SidebarFrame({ profiles: ReactNode, footer: ReactNode })`; `AppSidebar` = frame + the
existing Suspense'd server parts.

#### 7. Lint guard for shared components

**File**: `eslint.config.mjs`

**Intent**: Keep server actions out of shared components so the demo cannot reach them through a
dialog.

**Contract**: `no-restricted-imports` for `src/components/**`: `@/lib/*/actions`.

### Success Criteria:

#### Automated Verification:

- `npm test` passes, including the new `workspacePaths` and `buildProfileNavItems` tests
- `npm run lint` and `npm run build` pass
- No file under `src/components/` imports `@/lib/*/actions` (enforced by lint)

#### Manual Verification:

- Signed in, switching profiles, adding / editing / restocking / correcting / pausing / removing a
  medication, and creating / editing / deleting a profile behave exactly as before
- Onboarding still creates the first profile and lands on it

**Implementation Note**: After completing this phase and all automated verification passes, pause here
for manual confirmation before proceeding to the next phase.

---

## Phase 2: Demo store (test-first)

### Overview

The demo's data and its changes as pure, tested code: sample data relative to today, one mutation per
action with the server actions' field names and validation, and tab-scoped persistence.

### Changes Required:

#### 1. Sample data

**File**: `src/lib/demo/sample-data.ts` (new), `src/lib/demo/sample-data.test.ts` (new)

**Intent**: Seed three profiles with 2–3 medications each, counted on `today`, so the demo always shows
every state regardless of the date.

**Contract**: `seedDemoState(today): DemoState`. Across profiles: Mom (parent, avatar portrait) with a
red and a green daily medication and an every-N-days one; Dad (parent, initial only) with a ran-out
medication and a weekday-schedule one; Me (me) with a yellow medication and a paused one. Tests assert,
for a fixed `today`, the urgency of each medication via `computeStock` and that Mom and Dad get the red
sidebar dot and Me does not.

#### 2. Demo mutations

**File**: `src/lib/demo/mutations.ts` (new), `src/lib/demo/mutations.test.ts` (new)

**Intent**: Apply each action to the demo state from the same `FormData` the dialogs post, returning
the same form-state shapes, so dialogs, inline errors and toasts behave as in the app.

**Contract**: `DemoState = { version: 1; caregiverName: string; profiles: Profile[]; medications: ProfileMedication[] }`.
One function per `WorkspaceActions` entry: `(state, formData, today) => { state: DemoState; result: <FormState> }`.
Uses `validateMedication` / `validateMedicationEdit` / profile validation for field errors and
`addPackage` / `correctCount` / `editStock` / `pauseStock` / `resumeStock` from `stock.ts` for rebases;
new ids from `crypto.randomUUID()`. `createProfile` returns `profileId`; `deleteProfile` removes the
profile's medications. Unknown ids return the generic error. Tests cover valid and invalid input for
each function.

#### 3. Persistence

**File**: `src/lib/demo/storage.ts` (new), `src/lib/demo/storage.test.ts` (new)

**Intent**: Keep the demo in `sessionStorage` for the tab's lifetime and fall back to fresh sample data
when nothing valid is stored.

**Contract**: `loadDemoState(storage, today): DemoState` (missing, unparsable or other-version data →
`seedDemoState(today)`), `saveDemoState(storage, state)`, `clearDemoState(storage)`; key
`out-of-pills-demo`. Storage passed in so tests use a fake.

#### 4. Lint guard for demo code

**File**: `eslint.config.mjs`

**Intent**: Make "demo never writes to Supabase" structural.

**Contract**: `no-restricted-imports` for `src/lib/demo/**`, `src/components/demo/**`, `src/app/demo/**`:
`@/lib/supabase/*`, `@supabase/*`, `@/lib/*/actions`, `@/lib/*/dal`, `@/lib/auth/dal`.

### Success Criteria:

#### Automated Verification:

- New sample-data, mutation and storage tests were written first and failed before the implementation
- `npm test` passes
- `npm run lint` and `npm run build` pass

#### Manual Verification:

- Sample data reviewed: the names, schedules and counts read naturally and cover every state listed above

**Implementation Note**: After completing this phase and all automated verification passes, pause here
for manual confirmation before proceeding to the next phase.

---

## Phase 3: Demo routes, shell and entry

### Overview

Make `/demo` public, render the shared screens from the demo store, add the banner and the entry links.

### Changes Required:

#### 1. Proxy

**File**: `src/lib/supabase/proxy.ts`

**Intent**: Let everyone reach `/demo` and its sub-paths.

**Contract**: New `PUBLIC_PATHS = ["/demo"]`, checked like `PASS_THROUGH_PATHS` (no redirect either way).

#### 2. Demo provider

**File**: `src/components/demo/demo-provider.tsx` (new, `"use client"`)

**Intent**: Load the demo state after mount, save every change, and provide the demo mutations as
`WorkspaceActions` with `basePath "/demo"`; show a loader until loaded.

**Contract**: `DemoProvider({ children })`; `useDemo()` → `{ state, today, reset(), exit() }` where
`exit()` clears the store and navigates to `/sign-up`.

#### 3. Demo shell

**File**: `src/app/demo/layout.tsx` (new); `src/components/demo/{demo-banner,demo-sidebar}.tsx` (new)

**Intent**: Same shell as the app: banner above the sticky header, `AppHeader` with the sidebar trigger,
`SidebarFrame` with the demo profile list (`ProfileNav` from `buildProfileNavItems`) and a footer with
Reset demo / Create account.

**Contract**: Banner text "Demo — changes aren't saved and reset when you close this tab"; buttons from
`src/components/ui`, tokens only. Page title "Demo · Out of Pills".

#### 4. Demo pages

**File**: `src/app/demo/page.tsx`, `src/app/demo/profiles/new/page.tsx`, `src/app/demo/profiles/[id]/edit/page.tsx` (new); client parts under `src/components/demo/`

**Intent**: `/demo` renders `ProfileOverview` for `?profile=` (fallback: first profile); the profile
pages render `ProfileForm` with the demo `createProfile` / `updateProfile` and demo back links. An
unknown profile id on the edit page goes to `/demo`.

**Contract**: Pages are thin Server Components wrapping client parts in `<Suspense>`; `ProfileForm` gets
`displayName` from `DemoState.caregiverName`.

#### 5. Entry links

**File**: `src/app/(auth)/sign-in/page.tsx`, `src/app/(auth)/sign-up/page.tsx`

**Intent**: Offer "Try without signing in" next to the existing footer links.

**Contract**: Link to `/demo`, styled like the existing footer links.

#### 6. Docs

**File**: `AGENTS.md`

**Intent**: Record the workspace context, `src/lib/demo/`, `src/components/demo/`, the `/demo` route and
the lint guards in Project Structure.

**Contract**: Project Structure bullets only.

### Success Criteria:

#### Automated Verification:

- `npm test` passes
- `npm run lint` and `npm run build` pass

#### Manual Verification:

- Signed out, "Try without signing in" on sign-in and sign-up opens `/demo` with the banner and three profiles; Mom and Dad show the red dot
- Every medication action and create / rename / change avatar / delete profile work in the demo, with the usual toasts and inline errors
- A reload keeps the edits; Reset demo restores the sample data; closing the tab and opening `/demo` again starts fresh
- Create account clears the demo and opens `/sign-up`
- The browser network panel shows no requests to Supabase while using `/demo`
- Signed in, `/demo` opens the demo and the real app still shows the account's own data
- Demo works at phone width (sidebar as sheet, banner readable) and with keyboard only
- On the Vercel preview, the demo works the same signed out

**Implementation Note**: After completing this phase and all automated verification passes, pause here
for manual confirmation.

---

## Testing Strategy

### Unit Tests:

- `workspacePaths` for `""` and `"/demo"`, including `editedProfileId`
- `buildProfileNavItems`: running-out dot, counts, `null` medications
- `seedDemoState`: each medication's urgency for a fixed today; dots per profile
- Each demo mutation: valid change, validation errors matching the server messages, unknown id
- `loadDemoState`: missing, corrupt, other-version and valid stored data

### Integration Tests:

- None automated; the manual Phase 3 pass covers the routes end to end.

### Manual Testing Steps:

1. Signed out, open sign-in → Try without signing in; click through all three profiles.
2. Add an every-3-days medication, restock, correct, edit, pause, resume and remove medications.
3. Create, rename, change avatar and delete a profile.
4. Reload, then Reset demo; close the tab and reopen `/demo`.
5. Watch the network panel for Supabase requests throughout.

## Performance Considerations

The demo state is a few kilobytes; saving it to `sessionStorage` on each change is negligible.

## Migration Notes

No database changes. The signed-in app changes only structurally in Phase 1.

## References

- Research: `context/changes/demo-mode/research.md`
- PRD: FR-020 (`context/foundation/prd.md:75-76`), Access Control (`prd.md:151`)
- Roadmap: S-10 (`context/foundation/roadmap.md:208-219`)
- Similar seam: `ProfileForm` action prop (`src/components/profiles/profile-form.tsx:37-45`)

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: Shared seams (no behaviour change)

#### Automated

- [x] 1.1 `npm test` passes, including the new `workspacePaths` and `buildProfileNavItems` tests — 06adcab
- [x] 1.2 `npm run lint` and `npm run build` pass — 06adcab
- [x] 1.3 No file under `src/components/` imports `@/lib/*/actions` (enforced by lint) — 06adcab

#### Manual

- [x] 1.4 Signed in, switching profiles, adding / editing / restocking / correcting / pausing / removing a medication, and creating / editing / deleting a profile behave exactly as before — 06adcab
- [x] 1.5 Onboarding still creates the first profile and lands on it — 06adcab

### Phase 2: Demo store (test-first)

#### Automated

- [x] 2.1 New sample-data, mutation and storage tests were written first and failed before the implementation — a6637ae
- [x] 2.2 `npm test` passes — a6637ae
- [x] 2.3 `npm run lint` and `npm run build` pass — a6637ae

#### Manual

- [x] 2.4 Sample data reviewed: the names, schedules and counts read naturally and cover every state listed above — a6637ae

### Phase 3: Demo routes, shell and entry

#### Automated

- [x] 3.1 `npm test` passes — 958ec59
- [x] 3.2 `npm run lint` and `npm run build` pass — 958ec59

#### Manual

- [x] 3.3 Signed out, "Try without signing in" on sign-in and sign-up opens `/demo` with the banner and three profiles; Mom and Dad show the red dot — 958ec59
- [x] 3.4 Every medication action and create / rename / change avatar / delete profile work in the demo, with the usual toasts and inline errors — 958ec59
- [x] 3.5 A reload keeps the edits; Reset demo restores the sample data; closing the tab and opening `/demo` again starts fresh — 958ec59
- [x] 3.6 Create account clears the demo and opens `/sign-up` — 958ec59
- [x] 3.7 The browser network panel shows no requests to Supabase while using `/demo` — 958ec59
- [x] 3.8 Signed in, `/demo` opens the demo and the real app still shows the account's own data — 958ec59
- [x] 3.9 Demo works at phone width (sidebar as sheet, banner readable) and with keyboard only — 958ec59
- [x] 3.10 On the Vercel preview, the demo works the same signed out
