---
date: 2026-12-10T13:40:00+01:00
researcher: Claude (Opus 5.5) with user Qba
git_commit: 5195a5c
branch: settings/settings-language
repository: out-of-pills
topic: "Settings panel in the sidebar: EN/PL language switch (full Polish translation) and editing the caregiver's display name"
tags: [research, codebase, i18n, settings, caregiver, app-shell, demo, supabase, cache-components]
status: complete
last_updated: 2026-12-10
last_updated_by: Claude (Opus 5.5)
---

# Research: Settings panel with an EN/PL language switch and display-name editing

**Date**: 2026-12-10
**Researcher**: Claude (Opus 5.5) with user Qba
**Git Commit**: 5195a5c
**Branch**: settings/settings-language
**Repository**: out-of-pills

## Research Question

From `context/changes/settings-language/change.md`: add a Settings panel reachable from the sidebar where the caregiver switches the app language between English and Polish (two languages in total, with a full Polish translation) and changes their display name. Account deletion is a separate, later slice.

What exists today for the settings entry point, the caregiver's data, locale handling and user-facing text? Where would each part hook in, and what constraints and choices does the plan face?

## Summary

- **The whole app is English-only by design, with no i18n layer.** No i18n library is installed (`package.json` dependencies), `<html lang="en">` is hardcoded (`src/app/layout.tsx:33`), and dates are formatted with `Intl.DateTimeFormat("en-GB", …)` (`src/lib/medications/format.ts:10`). The first plan settled English-only ("i18n — the UI is English only.", `context/archive/2026-11-04-email-sign-in/plan.md:41`). The PRD has no FR or NFR on language (grep of `context/foundation/prd.md` for language/locale/Polish: no matches).
- **The translation surface is large and spread across server and client code.** A regex estimate by the string-inventory worker found about 350–450 distinct user-facing strings in about 70 files under `src/`, plus 2 auth e-mail templates and their subjects (`supabase/config.toml:251,255`). The count is a heuristic and not exact. Much of the text lives in plain `lib/` functions shared by server actions and by the client-only demo: validation messages, toast wording, `format.ts`, urgency labels in `src/components/medications/urgency.ts`, and the order-list text. A React-hook-only translation API cannot reach those functions; they need a locale or translator passed in.
- **Polish plurals and grammar affect specific, known sites.** Examples include `formatDays` (`format.ts:65`), "every N days" (`format.ts:57`), "day left"/"days left" (`medication-card.tsx:115`), the order-list pack plural (`order-list.ts:70-71`), "N running out!" (`profile-overview.tsx:67`) and the package/medication counts in the add-package and delete-profile dialogs. Toast templates such as `${name} added` (`src/lib/feedback/messages.ts`) are built by concatenation; in Polish they need whole-sentence templates.
- **Display-name editing needs no migration.** `caregivers.display_name` already has an own-row update policy and a 1–40 character check (`supabase/migrations/20261116165228_profiles.sql:9-14, 28`), and `validateDisplayName` mirrors that check (`src/lib/profiles/validation.ts:40, 66`). The existing `saveDisplayName` upserts but then redirects into onboarding (`src/lib/profiles/actions.ts:16-40`, redirect at :39), so it cannot be reused as is. A new update action is needed.
- **Storing the language is the main architecture choice.** No language field or cookie exists today. A DB column on `caregivers` would be read through `getCaregiver()`, which already runs inside `<Suspense>` (`src/lib/profiles/dal.ts:14-29`). The sign-in, sign-up and reset pages and the demo have no caregiver row, though. `cacheComponents` rejects request-time reads such as `cookies()` outside `<Suspense>`; the app layout already avoids reading its own `sidebar_state` cookie for that reason (`src/app/(app)/layout.tsx:36-41`). The root layout's `lang` and every static shell are therefore affected by how the locale is resolved.
- **Settings was in the original mock but was deferred.** The sidebar mock had "Settings → My profile", left out in S-02 ("no way to change the display name after onboarding yet", `context/archive/2026-11-16-create-and-switch-profiles/plan.md:41`). Today the sidebar footer holds only the name, the e-mail and Sign out (`src/components/app-shell/sidebar-account.tsx`). The header user menu holds the same and is hidden on phones (`user-menu.tsx`, `hidden sm:inline-flex`).

## Detailed Findings

### 1. Entry point: sidebar, header menu, routes

- `src/app/(app)/layout.tsx:42-66` is the signed-in shell: `WorkspaceProvider basePath=""` › `SidebarProvider` › `AppHeader` (greeting + `UserMenu` behind `<Suspense>`) + `AppSidebar` + `SidebarInset` (`PendingRegion` + `AppFooter`). Server actions are injected through the `SERVER_ACTIONS` map (`layout.tsx:24-35`).
- `src/components/app-shell/sidebar-frame.tsx:13-41` is shared by the app and the demo: the "Profiles:" nav plus a `SidebarFooter` slot. In the app that slot holds `SidebarAccount` (`app-sidebar.tsx:17-34`): the display name, the e-mail and a "Sign out" POST form to `/auth/sign-out`. When collapsed, the rail shows only icons (`group-data-[collapsible=icon]` classes). On phones the sidebar sheet is the only account surface, because the header menu is `hidden sm:inline-flex`.
- Demo: `src/app/demo/layout.tsx:85-113` uses the same shell, but its header has no user menu. `DemoSidebar` (`src/components/demo/demo-sidebar.tsx:175-216`) reuses `SidebarFrame`/`ProfileNav`, and its footer holds "Reset demo" and "Create account".
- Paths: `src/lib/workspace/paths.ts:115-149` builds hrefs for `""` and `"/demo"` (`home`, `profile(id)`, `newProfile`, `editProfile(id)`, `editedProfileId`) and has no settings path. `ProfileNav` treats any route that is not a profile route as "no profile selected" (`profile-nav.tsx:40-42`, worker-reported).
- Both patterns exist for secondary screens. Profile create/edit are pages (`src/app/(app)/profiles/new/page.tsx`, `[id]/edit/page.tsx`: container + `h1` + `<Suspense fallback={<PageLoader/>}>` + an inner async component calling `getCaregiver()`). Medication and profile-delete actions are dialogs (`src/components/medications/*-dialog.tsx`, `delete-profile-dialog.tsx`, `src/components/dialogs/form-dialog.ts`).
- No settings route or component exists (grep for "settings" in `src/`: no account-related hits). Password change exists only as the recovery flow: `/reset-password` + `updatePassword` (`src/app/(auth)/actions.ts:160-195`).

### 2. Caregiver data and display-name editing

- Schema (`supabase/migrations/20261116165228_profiles.sql:9-14`): `caregivers(user_id uuid PK → auth.users on delete cascade, display_name text not null check (char_length(btrim(display_name)) between 1 and 40), created_at)`. RLS is enabled at :16. There are own-row select, insert and update policies (:18-31), and the grants are `select, insert, update` only (worker-reported :85-89). The table has no language column and no `updated_at`.
- `getCaregiver()` (`src/lib/profiles/dal.ts:17-29`) selects `display_name` only and returns `{ displayName } | null` (type in `src/lib/profiles/types.ts`). It is `cache()`-wrapped and must run inside `<Suspense>` (comment at :14-15). Worker-reported callers: `(app)/page.tsx`, `profiles/new`, `profiles/[id]/edit`, `onboarding/layout.tsx`, `onboarding/name`, `onboarding/profile`, `user-menu.tsx` (×2) and `sidebar-account.tsx`.
- `saveDisplayName` (`src/lib/profiles/actions.ts:16-40`) upserts on `user_id`, then `revalidatePath("/onboarding", "layout")` and `redirect("/onboarding/profile")` (:38-39). Profile actions revalidate `"/"` layout instead (:86, :126, :157). An edit-from-settings action would follow the profile pattern (no redirect, `revalidatePath("/", "layout")`).
- Validation: `NAME_MAX_LENGTH = 40` (`src/lib/profiles/validation.ts:40`) and `validateDisplayName` (:66) mirror the DB check. `ProfileFormState` already carries a `displayName` field and its field error (worker-reported, `src/lib/profiles/form-state.ts`).
- The display name appears in 4 places: the header greeting "Hi: {name}" and the avatar menu (`user-menu.tsx`), the sidebar footer (`sidebar-account.tsx`), onboarding (`onboarding/layout.tsx`, `onboarding/profile/page.tsx`) and the "Me" name chip of the profile form (`profile-form.tsx`).
- No pgTAP test covers a caregiver update happy path or the 40-character limit. `profiles_rls.test.sql` covers cross-user update/insert denial (worker-reported :90-100, `plan(26)` at :4).

### 3. Demo mode

- `DemoState` holds `version: 1` and `caregiverName` (`src/lib/demo/state.ts:7-8`), with `DEMO_STATE_VERSION = 1` (:13). `isDemoState` rejects other versions and falls back to sample data (`src/lib/demo/storage.ts:9-18`). Adding a field (e.g. `language`) means bumping the version. Worker-reported tests pin it: `sample-data.test.ts:25` and `storage.test.ts:31,40,47`.
- Demo mutations are pure `(state, formData, today) → { state, result }` functions (`src/lib/demo/mutations.ts`). A rename-caregiver mutation fits that shape (validate with `validateDisplayName`, return `{ ...state, caregiverName }`). Wiring a shared action means the `WorkspaceActions` type (`src/components/workspace/workspace-provider.tsx:15-26`), `SERVER_ACTIONS` (`(app)/layout.tsx:24-35`) and `demoActions` (`src/components/demo/demo-provider.tsx:72-98`). ESLint forbids `@/lib/*/actions` in `src/components/**` and Supabase/DAL/actions imports in demo code (`eslint.config.mjs:11-46`, worker-reported).
- Demo sample data is English: profiles "Mom", "Dad", "Me" and caregiver "Alex" (`src/lib/demo/sample-data.ts`). It is stored in sessionStorage, so switching the language would not retranslate an already-seeded demo unless the seed or reset is language-aware.

### 4. Locale handling and rendering constraints

- `next.config.ts:3-4` sets `cacheComponents: true` and `partialPrefetching: true`. Layouts are static shells; request-time data (`getCurrentUser()`, which awaits `connection()`, `src/lib/auth/dal.ts:130-144`) sits behind `<Suspense>`. The app layout comment (`(app)/layout.tsx:36-41`) records that reading a cookie there "would be request-time work outside `<Suspense>`, which `cacheComponents` rejects".
- So, on the inspected paths, the locale has to reach text in one of these ways: inside existing `<Suspense>` boundaries (e.g. through `getCaregiver()`), through a request-level mechanism (the proxy, `src/proxy.ts` + `src/lib/supabase/proxy.ts`, which runs on every non-static request and already sets cookies), or on the client (the demo is client-only). This constrains the root `<html lang>` (`src/app/layout.tsx:33`), `metadata` titles (10 page-level `metadata` exports plus the root at `layout.tsx:24-28`, worker-reported) and every server-rendered shell text.
- A Polish locale needs no change to the internal date maths: `todayInWarsaw` uses `Intl.DateTimeFormat("en-CA", …)` purely to get `YYYY-MM-DD` (`src/lib/medications/stock.ts:73`) and must stay as is. Only display formatting in `format.ts` is locale-dependent.
- Number input already accepts a decimal comma (`trimmed.replace(",", ".")` in `src/lib/medications/validation.ts`, worker-reported ~:60). Output is `String(amount)` (`formatTablets`, `format.ts:46`), which renders "1.5"; Polish convention is "1,5".

### 5. Text inventory and its shape

These counts are estimates from the worker's regex heuristic and are not exact.

- `src/app/**`: about 60 strings in about 25 files. They are metadata titles, auth forms, the sign-in marketing intro (`(auth)/_components/sign-in-intro.tsx`), the onboarding stepper and forms, and reset-password.
- `src/components/**`: about 190 strings. The medication dialogs carry most of them (e.g. `stock-dialog-parts.tsx`, `order-list-dialog.tsx`, `medication-details-step.tsx`, `edit-medication-dialog.tsx`). The rest are the profile form (kind labels and hints, "Mom"/"Dad" chips), `avatar-colors.ts` labels, the app shell, the demo provider/banner/sidebar and navigation.
- `src/lib/**`: about 110 strings, in `messages.ts` (16 toast functions), validation messages (`medications/validation.ts`, `auth/validation.ts`, `profiles/validation.ts`), `stock-form.ts` errors, the auth action error strings (`(auth)/actions.ts:16-20, 63-188`) and `format.ts`.
- **Module-level constants** need to become locale-aware lookups: `urgencyLabel`/short labels (`urgency.ts:41-80`), `WEEKDAY_SHORT_NAMES` (`format.ts:51`), the full weekday list and schedule option labels (`schedule-fields.tsx:19-31`), `KIND_OPTIONS` (`profile-form.tsx:67-71`), the stepper labels and the `GENERIC_ERROR`/`STALE_ERROR`/`DAY_CHANGED_ERROR` constants.
- **Dates:** `format.ts` assembles parts in a fixed English order (`${weekday} ${day} ${month}`, :23, :29). In Polish the month needs its genitive form ("13 listopada"), which `Intl.DateTimeFormat("pl-PL")` produces only when it formats the whole date, not from parts reassembled in English order.
- **Server actions return strings:** `(auth)/actions.ts`, `lib/medications/actions.ts` and `lib/profiles/actions.ts` put English text into `message`/`fieldErrors`, which the forms render verbatim. Those strings must be produced in the caller's language on the server, or the actions must return codes that the client translates.
- **E-mails:** `supabase/templates/confirmation.html` and `recovery.html` and their subjects (`supabase/config.toml:251-256`) exist once each. The hosted project's templates are configured in the Supabase dashboard (worker note). Per-user language in Supabase auth e-mails was not verified against Supabase docs.
- **Tests asserting English (worker-reported):** `medications/validation.test.ts` (~50 assertions), `feedback/messages.test.ts`, `order-list.test.ts`, `format.test.ts` (`formatDosage` only; there are no date or `formatDays` tests), `profiles/validation.test.ts`, `demo/sample-data.test.ts` and some literals in `demo/mutations.test.ts`. There are no component or E2E tests, so UI strings themselves are unasserted.

## Code References

- `src/app/layout.tsx:24-28, 33` — root metadata; `<html lang="en">`
- `src/app/(app)/layout.tsx:24-35, 36-41, 42-66` — `SERVER_ACTIONS`; cookie-outside-Suspense note; shell
- `src/components/app-shell/sidebar-frame.tsx:13-41`, `sidebar-account.tsx`, `user-menu.tsx` — sidebar footer slot and account UI
- `src/components/demo/demo-sidebar.tsx:175-216` — demo footer
- `src/lib/workspace/paths.ts:115-149` — workspace hrefs (no settings path)
- `supabase/migrations/20261116165228_profiles.sql:9-31` — `caregivers` table, RLS policies
- `src/lib/profiles/dal.ts:14-29` — `getCaregiver()`
- `src/lib/profiles/actions.ts:16-40` — `saveDisplayName` (redirects into onboarding)
- `src/lib/profiles/validation.ts:40, 66` — `NAME_MAX_LENGTH`, `validateDisplayName`
- `src/lib/demo/state.ts:7-13` — `DemoState` version and `caregiverName`
- `src/components/workspace/workspace-provider.tsx:15-26` — `WorkspaceActions`
- `src/lib/medications/format.ts:10, 23, 29, 46, 51, 54-65` — en-GB dates, part order, tablets, weekdays, dosage, days
- `src/lib/medications/stock.ts:73` — `en-CA` machine date (keep)
- `src/components/medications/urgency.ts:41-80` — urgency labels
- `src/components/medications/medication-card.tsx:115` — "day left"/"days left"
- `src/components/medications/profile-overview.tsx:67` — "N running out!"
- `src/lib/medications/order-list.ts:68-72` — order-line text and pack plural
- `src/lib/feedback/messages.ts` — toast wording (concatenated templates)
- `supabase/config.toml:251-256`, `supabase/templates/*.html` — auth e-mails
- `next.config.ts:3-4` — `cacheComponents`, `partialPrefetching`
- `src/lib/auth/dal.ts:130-144` — `getCurrentUser()` (`connection()`, Suspense-only)

## Architecture Insights

- Shared screens get data as props and side effects through `WorkspaceProvider`. A display-name edit is a data change, so it follows the full pattern: a server action + a demo mutation + a `WorkspaceActions` entry, `runSaveAction` and a toast from `messages.ts` (AGENTS.md Hard Rules).
- A language preference is different from other data: it must also be available where no caregiver row exists (sign-in, sign-up, forgot/reset password, the demo) and in static shells. Storage and resolution decide how much of the rendering has to move behind `<Suspense>` or the proxy.
- Translatable text sits in three kinds of places, which a single translation API has to serve: React server components, client components (dialogs, forms, the demo), and plain shared `lib/` functions called by both.
- `stock.ts` maths is locale-free and stays that way; translation touches only display (`format.ts`, components) and wording (`messages.ts`, validation).

## Historical Context (from prior changes)

- `context/archive/2026-11-04-email-sign-in/plan.md:39-41` and `plan-brief.md:27, 36` — the UI is English only and i18n is out of scope. Account deletion, e-mail change and password change while signed in are also out of scope.
- `context/archive/2026-11-16-create-and-switch-profiles/plan.md:19, 41, 52` and `plan-brief.md:23, 34, 47` — the Figma mocks are Polish, and their copy was translated to English. The mock sidebar's "Settings → My profile" was deferred. The display name lives in `caregivers`, not in auth metadata.
- `context/archive/2026-11-20-rename-and-delete/plan.md:42` — the caregiver's display name was explicitly left unchanged there.
- Dates are en-GB in Europe/Warsaw (e.g. `context/archive/2026-11-16-first-medication-run-out/plan.md:199`), and the Supabase project is in the EU "for users in Poland" (`email-sign-in/plan.md:293`).
- PRD and roadmap: no FR, slice or parked item covers language or display-name editing. FR-023 was added on 2026-12-10 as a precedent for a user-decided addition (`context/foundation/prd.md`, FR-023 note). This change has no Change ID in `context/foundation/roadmap.md`.

## Related Research

- `context/archive/2026-12-02-demo-mode/research.md` — how shared screens are wired for the demo.
- `context/archive/2026-11-20-rename-and-delete/research.md` — profile edit/delete patterns and the "user can delete their own data" NFR.

## Open Questions

Product and architecture choices for `/10x-plan`:

1. **Where the language is stored and how it is resolved.** Options:
   - a `caregivers.language` column (needs a migration with RLS already in place; unavailable before sign-in);
   - a cookie (works signed out and in the demo, but must be read without breaking `cacheComponents`);
   - a column plus a cookie;
   - for the demo, `DemoState` with a version bump, or the same cookie.
   Also: which language a first-time visitor gets (English default, or detected from `Accept-Language`).
2. **Translation mechanism:**
   - add `next-intl` (a new dependency; `tech-stack.md` lists no i18n library); or
   - a small typed in-repo dictionary with `Intl.PluralRules` and `Intl.DateTimeFormat`.
   Either way, the shared `lib/` functions and the server-action error strings need a locale or translator argument, or must switch to error codes.
3. **URL strategy:** no locale in the URL (cookie or DB driven) vs a `/pl` prefix. A prefix would touch `paths.ts`, the proxy and the demo's `/demo` base path.
4. **Scope of "full translation":**
   - the auth e-mails and their subjects (configured in the Supabase dashboard for the hosted project);
   - the signed-out pages (sign-in marketing intro, sign-up, reset);
   - metadata titles;
   - the demo's sample data names ("Mom" → "Mama");
   - the order-list copied text;
   - Polish number formatting ("1,5").
5. **Settings surface:**
   - a page (`/settings` and `/demo/settings`, like the profile pages) or a dialog/sheet;
   - the entry point: the sidebar footer only, or also the header user menu;
   - what the demo's settings show (language only, or also the demo caregiver's name).
6. **Requirements bookkeeping:** new PRD FRs (e.g. FR-024 display name, FR-025 language) and a roadmap slice for this Change ID, following the FR-023 / S-12 precedent; account deletion is a later slice.
7. **Delivery size:** a full translation touches ~70 files. The plan may want to split delivery, e.g. settings + display name + i18n infrastructure first, then translation by area.
