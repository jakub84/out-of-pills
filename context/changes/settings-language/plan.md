# Settings panel with an EN/PL language switch and display-name editing — Implementation Plan

## Overview

Add a Settings page, opened from the sidebar footer and the header avatar menu, where the caregiver changes their display name and switches the whole app between English and Polish. Polish is a full translation: every screen (signed-in, signed-out, onboarding, demo), validation and server errors, toasts, dates, numbers, plurals, page titles, the demo sample data and the copied order list. The language is resolved from a cookie, picked by the proxy into a hidden `[locale]` route segment so every static shell stays static. For signed-in users it is also stored on the account (`caregivers.language`), so it follows them across devices. New requirements: FR-024 (change display name) and FR-025 (app language EN/PL); roadmap slice S-13. Account deletion is a later slice.

## Current State Analysis

- The app is English-only by design, with no i18n layer: `<html lang="en">` is hardcoded (`src/app/layout.tsx:33`), dates use `Intl.DateTimeFormat("en-GB")` (`src/lib/medications/format.ts:10`), and the first plan scoped i18n out (`context/archive/2026-11-04-email-sign-in/plan.md:41`). No i18n library is installed.
- About 350–450 user-facing strings sit in about 70 files (research estimate). Many live in plain `lib/` functions shared by server actions and the client-only demo (validation, `messages.ts`, `format.ts`, `order-list.ts`, `urgency.ts`), so a hooks-only translation API cannot reach them.
- `cacheComponents` (`next.config.ts:3`) forbids request-time reads such as `cookies()` outside `<Suspense>`; the app layout already avoids reading its own `sidebar_state` cookie for that reason (`src/app/(app)/layout.tsx:36-41`). The proxy (`src/proxy.ts`, `src/lib/supabase/proxy.ts`) runs on every non-static request and already sets cookies.
- `caregivers.display_name` already has an own-row update policy and a 1–40 character check (`supabase/migrations/20261116165228_profiles.sql:9-31`); `validateDisplayName` mirrors it (`src/lib/profiles/validation.ts:40, 66`). `saveDisplayName` upserts but redirects into onboarding (`src/lib/profiles/actions.ts:16-40`), so it can't be reused for Settings.
- The sidebar footer (`src/components/app-shell/sidebar-account.tsx`) holds the name, e-mail and Sign out; the header avatar menu (`user-menu.tsx`) holds the same and is hidden on phones. The demo footer (`src/components/demo/demo-sidebar.tsx:175-216`) holds Reset demo and Create account. `paths.ts` (`src/lib/workspace/paths.ts:115-149`) has no settings href.
- The auth screens and reset-password share `AuthCard` (`src/app/_components/auth-card.tsx`). A session begins in `signIn` (`src/app/(auth)/actions.ts:71-105`) and in the e-mail link handler `src/app/auth/confirm/route.ts`.

## Desired End State

- A caregiver opens **Settings** from the sidebar footer (an icon on the collapsed rail; on phones in the sidebar sheet) or the avatar menu, changes their display name (toast, inline errors, the header greeting and the sidebar update) and picks **English** or **Polski**. The page reloads in that language and a toast confirms it in the new language. On another device, signing in brings the same language back.
- A first-time visitor gets Polish if the browser prefers `pl`, otherwise English. The auth screens have a small "English · Polski" toggle. The demo has `/demo/settings` with the language section only, and it never writes to Supabase.
- In Polish, no English text is left in the UI, page titles, toasts, validation/server errors, dates ("pt., 13 listopada"), numbers ("1,5 tabl."), plurals ("2 dni", "5 dni"), the copied order list or a freshly seeded demo ("Mama", "Tata", "Ja"). English output is unchanged from today.
- Verify: `npm run lint`, `npm test`, `npm run build`, `npx supabase test db` pass; walking every screen in both languages shows no mixed-language text.

### Key Discoveries:

- `Intl` gives Polish correctly when it formats the whole date: `pl-PL` → "pt., 13 lis", "pt., 13 listopada", "piątek, 13 listopada"; `Intl.PluralRules("pl-PL")` → 1 one, 2/22 few, 5/12 many, 1.5 other; `Intl.NumberFormat("pl-PL").format(1.5)` → "1,5" (checked with Node).
- `todayInWarsaw` uses `en-CA` only to get `YYYY-MM-DD` (`src/lib/medications/stock.ts:73`); it is not display text and must not change. `stock.ts` stays locale-free.
- `DemoState` (`src/lib/demo/state.ts`) does not need a version bump: the language lives in the cookie, not in the demo store.
- The Figma mocks (file `jThXxph37aBIqtM28HkonX`) carry the original Polish copy (`context/archive/2026-11-16-create-and-switch-profiles/plan.md:5, 15`).
- `eslint-plugin-react` (shipped with `eslint-config-next`) provides `react/jsx-no-literals`, usable as a guard against new untranslated JSX text.

## What We're NOT Doing

- Account deletion (a later slice), e-mail change, password change while signed in.
- Translating the Supabase auth e-mails (confirmation, password reset) and their subjects: they stay English. Per-user e-mail language would need auth metadata and hosted-dashboard template branching.
- A visible `/pl` URL prefix, or any change to `paths.ts` hrefs for the language. URLs stay as they are.
- Adding `next-intl` or any other i18n dependency.
- Display-name editing in the demo (the demo Settings show the language only).
- Retranslating an already-seeded demo when the language changes: the seed follows the language at seed/reset time only.
- More than two languages, or translating user data (profile and medication names).
- Changing the run-out maths, urgency thresholds or `todayInWarsaw`.

## Implementation Approach

- **Dictionary:** `src/lib/i18n/` holds `Locale = "en" | "pl"`, `en.ts` (the source of truth, a nested object of strings and small formatter functions for interpolation/plurals) and `pl.ts` typed as `Messages` (= the type of `en`), so a missing Polish key fails type-checking. `getMessages(locale)` serves plain functions; client components use `useI18n()` from an `I18nProvider` that gets only the `locale` string and imports the dictionaries itself (functions never cross the server→client boundary).
- **Locale reaches code three ways:** server pages/layouts read `params.locale` and pass `locale` to their server children; client components use `useI18n()`; shared `lib/` functions take a `locale: Locale` argument (server actions get it from the request's cookie via `getRequestLocale()`; the demo passes the provider's locale).
- **Routing:** everything under `src/app` except the `auth/` route handlers, `favicon.ico` and `globals.css` moves under `src/app/[locale]/`, whose layout is the new root layout (`<html lang={locale}>`, `generateStaticParams` → en, pl). The proxy computes the locale (cookie → `Accept-Language` → `en`), sets the cookie when missing, and rewrites `/x` to `/<locale>/x` while keeping the Supabase cookies and cache headers, like `redirectWithCookies` does.
- **Language change:** saves (column + cookie for signed-in users through a server action, cookie only in the demo and on auth screens), then does a full page reload so no English RSC payload stays in the client router cache. A one-shot `sessionStorage` flag shows the confirmation toast after the reload.
- **Translation order:** phase 1 is infrastructure with English behaviour unchanged; phase 2 builds Settings bilingual from the start; phases 3–5 move existing text into the dictionaries area by area, adding the Polish at the same time, so every phase builds and lints green.

## Critical Implementation Details

- **Proxy order:** the rewrite happens only on the pass-through branch (after the auth redirects), never for `/auth/confirm`, `/auth/sign-out` or files the matcher already skips. The rewrite response must copy the cookies set by `getClaims()`/`setAll` and the cache headers, exactly as `redirectWithCookies` does, or sessions will silently stop refreshing. Requests whose first segment is already `en`/`pl` must not be double-prefixed (respond 404 instead).
- **Toast after the switch:** the `Toaster` lives in the `[locale]` root layout, which remounts when the language changes, so a toast fired before the reload is lost. Write the one-shot flag before reloading and show `languageChangedMessage(newLocale)` from a client effect on mount.
- **Root params under `cacheComponents`:** pages and layouts must `await params`; validate the value with `hasLocale()` and call `notFound()` otherwise. Don't add segment config (`dynamicParams` etc.), which `cacheComponents` rejects. `revalidatePath("/", "layout")` still revalidates everything under the root layout. Confirm in phase 1 that both `/en` and `/pl` shells refresh after a server action.
- **Sign-in sync:** after a successful `signInWithPassword` or `verifyOtp`, read `caregivers.language`; when non-null, set the cookie before redirecting. When null (existing accounts, or before onboarding), leave the cookie alone. Onboarding's `saveDisplayName` writes the request's language into the new row.

## Phase 1: i18n foundation & locale routing

### Overview

Lay the i18n module, move the app under the hidden `[locale]` segment, detect and rewrite in the proxy, and write the Polish glossary. Users see no change: Polish shells render the same (still English) text until later phases translate it.

### Changes Required:

#### 1. i18n core

**File**: `src/lib/i18n/locales.ts`, `src/lib/i18n/messages/en.ts`, `src/lib/i18n/messages/pl.ts`, `src/lib/i18n/index.ts`, `src/lib/i18n/format.ts`, `src/lib/i18n/negotiate.ts` (+ `*.test.ts`)

**Intent**: One typed place for the locale list, dictionaries and the locale-dependent primitives used by every later phase.

**Contract**: `LOCALES = ["en", "pl"] as const`, `type Locale`, `DEFAULT_LOCALE = "en"`, `hasLocale(value): value is Locale`, `LOCALE_COOKIE = "locale"` (1-year, `path=/`, `sameSite=lax`); `type Messages = typeof en`, `pl: Messages`; `getMessages(locale): Messages`; `plural(locale, n, forms)` on `Intl.PluralRules` (forms: `one`, `few`, `many`, `other`; English uses `one`/`other`); `formatNumber(locale, n)` ("1.5" / "1,5"); `intlTag(locale)` → `"en-GB"` / `"pl-PL"`; `negotiateLocale(acceptLanguage: string | null): Locale` (picks `pl` when it is the highest-weighted supported language, otherwise `en`). Start the dictionaries with an empty-but-typed structure (e.g. a `common` group); later phases add groups per area.

#### 2. Providers and server helpers

**File**: `src/components/i18n/i18n-provider.tsx`, `src/lib/i18n/server.ts`, `src/lib/i18n/cookie.ts`

**Intent**: Client components read the locale and messages from context; server actions read the request's locale; client code can write the cookie (demo and auth toggle).

**Contract**: `I18nProvider({ locale, children })` (client) and `useI18n(): { locale, t: Messages }`; `getRequestLocale(): Promise<Locale>` (reads `LOCALE_COOKIE` via `cookies()`, falls back to `DEFAULT_LOCALE`; for server actions and route handlers only); `writeLocaleCookie(locale)` (client-side `document.cookie`, same attributes as the proxy); `setLocaleCookie(locale)` (server-side `cookies().set`).

#### 3. Move the app under `[locale]`

**File**: `src/app/[locale]/**` (moved from `src/app/(app)`, `(auth)`, `_components`, `demo`, `onboarding`, `reset-password`, `layout.tsx`, `page` files); `src/app/auth/**`, `src/app/favicon.ico`, `src/app/globals.css` stay

**Intent**: Give every page a static shell per language without reading cookies during render.

**Contract**: `src/app/[locale]/layout.tsx` is the root layout: `generateStaticParams()` → `[{ locale: "en" }, { locale: "pl" }]`, awaits `params`, `notFound()` on an unknown value, `<html lang={locale}>`, wraps children in `I18nProvider`. Moves are `git mv` so history follows. `globals.css` import path is adjusted. Route URLs are unchanged.

#### 4. Proxy: detect, set cookie, rewrite

**File**: `src/lib/supabase/proxy.ts`, `src/proxy.ts` (+ unit test of the pure locale/rewrite helper)

**Intent**: Every page request lands on the right language's segment with the cookie set, and Supabase session handling stays intact.

**Contract**: locale = valid cookie → `negotiateLocale(Accept-Language)`; when the cookie is missing or invalid, set it on the response. On pass-through, return `NextResponse.rewrite(/<locale><pathname><search>)` carrying the refreshed cookies and cache headers (shared helper with `redirectWithCookies`). `/auth/*` handlers are not rewritten. A path whose first segment is already a locale is answered with 404.

#### 5. Polish glossary

**File**: `context/changes/settings-language/glossary.md`

**Intent**: Fix the key Polish terms before the bulk translation, taken from the Figma mocks' original copy where it exists.

**Contract**: A two-column EN → PL table: product name/tagline, profile, caregiver, medication, tablets/"tabl.", package/pack, dose, daily / every N days / weekdays, run out / days left, urgency labels, order list, add/edit/pause/resume/remove/delete, demo, sign in/up/out, settings, display name, language. Read from Figma `jThXxph37aBIqtM28HkonX` through the Figma MCP (`create_session` first).

### Success Criteria:

#### Automated Verification:

- Unit tests pass for `plural`, `formatNumber`, `negotiateLocale` and the proxy locale helper: `npm test`
- Lint passes: `npm run lint`
- Production build passes and prerenders both `en` and `pl` shells: `npm run build`

#### Manual Verification:

- Every existing screen (sign-in, onboarding, profiles, medications, demo) works as before at unchanged URLs, signed in and out
- A fresh browser with Polish preferred gets `locale=pl`, and `<html lang="pl">` is set; with English preferred it gets `en`
- Session refresh and auth redirects still work (sign in, sign out, open a protected URL signed out)
- The glossary in `glossary.md` is reviewed and approved by the user

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 2: Settings, display name & language switch

### Overview

The `language` column, the two save actions (server and demo), the Settings pages and their entry points, the auth-screen toggle, the sign-in sync, and the requirements bookkeeping. All new text is written through the dictionaries in both languages.

### Changes Required:

#### 1. Migration and database tests

**File**: `supabase/migrations/<timestamp>_caregiver_language.sql`, `supabase/tests/database/caregiver_settings.test.sql`, `src/lib/supabase/database.types.ts` (regenerated)

**Intent**: Store the caregiver's language so it follows them across devices; cover the display-name update and the new column under RLS.

**Contract**: `alter table public.caregivers add column language text check (language in ('en', 'pl'))`, nullable (null = not chosen yet); RLS is already enabled and the existing own-row update policy covers it. pgTAP: own-row update of `display_name` and `language` succeeds; a 41-character name and `language = 'de'` are rejected; another user's row can't be updated. Types regenerated with `npm run db:types`.

#### 2. Caregiver read and actions

**File**: `src/lib/profiles/dal.ts`, `src/lib/profiles/types.ts`, `src/lib/profiles/actions.ts`, `src/lib/i18n/actions.ts`

**Intent**: Read the stored language, save a new display name from Settings, save a language choice, and remember the language at onboarding.

**Contract**: `getCaregiver()` returns `{ displayName, language: Locale | null }`. `updateDisplayName(prev, formData): ProfileFormState` validates with `validateDisplayName`, updates the own row, `revalidatePath("/", "layout")`, returns `{ status: "success" }` (no redirect). `setLanguage(locale: Locale): Promise<{ status: "success" } | { status: "error", message }>` updates `caregivers.language` (when the row exists) and calls `setLocaleCookie`. `saveDisplayName` also writes `language: await getRequestLocale()`.

#### 3. Workspace action and demo counterpart

**File**: `src/components/workspace/workspace-provider.tsx`, `src/app/[locale]/(app)/layout.tsx`, `src/components/demo/demo-provider.tsx`

**Intent**: The shared language section gets its save function from the workspace, like every other shared form.

**Contract**: `WorkspaceActions.setLanguage: (locale: Locale) => Promise<LanguageResult>`; the app passes the server action; the demo passes a client function that calls `writeLocaleCookie` and never touches Supabase.

#### 4. Settings pages and screen components

**File**: `src/app/[locale]/(app)/settings/page.tsx`, `src/app/[locale]/demo/settings/page.tsx`, `src/components/settings/display-name-form.tsx`, `src/components/settings/language-section.tsx`, `src/components/settings/language-toast.tsx`, `src/lib/workspace/paths.ts`

**Intent**: One Settings page per workspace: the signed-in one shows "Display name" and "Language"; the demo one shows "Language" only.

**Contract**: `paths.settings` → `/settings` / `/demo/settings`. The signed-in page follows the profile-page pattern (container + `h1` + `<Suspense fallback={<PageLoader/>}>` + inner component calling `getCaregiver()`) and passes `updateDisplayName` as a prop to `DisplayNameForm` (`runSaveAction`, toast `displayNameSavedMessage`, inline field and server errors, stays on the page). `LanguageSection`: two options, each labelled in its own language ("English", "Polski"), current one selected; picking the other calls `setLanguage` through `runSaveAction`, writes the one-shot flag, then `window.location.reload()`; an error stays inline. `LanguageToast` (mounted in the root layout) shows `languageChangedMessage(locale)` once when the flag is present. Both new toast texts are added to `src/lib/feedback/messages.ts` as locale-taking functions (`displayNameSavedMessage(locale)`, `languageChangedMessage(locale)`), with tests in both languages.

#### 5. Entry points

**File**: `src/components/app-shell/sidebar-account.tsx`, `src/components/app-shell/user-menu.tsx`, `src/components/demo/demo-sidebar.tsx`

**Intent**: Settings is reachable on every screen size, in the app and in the demo.

**Contract**: a "Settings" `PendingLink` (Settings icon; label hidden on the collapsed rail) above Sign out in the sidebar footer and in the demo footer; a "Settings" item above Sign out in the avatar menu. ProfileNav already treats non-profile routes as "no profile selected".

#### 6. Auth-screen language toggle and sign-in sync

**File**: `src/app/[locale]/_components/auth-card.tsx`, `src/components/i18n/language-toggle.tsx`, `src/app/[locale]/(auth)/actions.ts`, `src/app/auth/confirm/route.ts`, `src/lib/i18n/sync.ts`

**Intent**: Fix a wrong browser guess before signing in, and bring the account's language back on any device.

**Contract**: a compact "English · Polski" toggle in `AuthCard` (cookie only, then reload). `syncLocaleFromAccount(supabase, userId)` reads `caregivers.language` and, when non-null, calls `setLocaleCookie`; called after a successful `signInWithPassword` and `verifyOtp`, before the redirect.

#### 7. Requirements bookkeeping

**File**: `context/foundation/prd.md`, `context/foundation/roadmap.md`

**Intent**: Record the user-decided additions, following the FR-023 / S-12 precedent.

**Contract**: FR-024 "User can change their display name in Settings" and FR-025 "User can switch the app language between English and Polish in Settings; signed-out screens and the demo can switch it too", each with an "Added 2026-12-10 (user decision)" note. Roadmap: S-13 (`Change ID: settings-language`, PRD refs FR-024, FR-025), an At-a-glance row and a Backlog Handoff row; the Scope anchors line gains FR-024–FR-025.

### Success Criteria:

#### Automated Verification:

- Local database rebuilds and pgTAP passes, including the new caregiver settings tests: `npx supabase db reset` then `npx supabase test db`
- Generated types include `caregivers.language` and start with `export type`: `npm run db:types`
- Unit tests pass: `npm test`
- Lint passes: `npm run lint`
- Production build passes: `npm run build`

#### Manual Verification:

- Changing the display name in Settings shows a toast, updates the header greeting and sidebar; an empty or 41-character name shows an inline error
- Picking Polski reloads in Polish with a Polish toast; picking English switches back with an English toast
- After switching to Polski, signing out and signing in in a browser with `locale=en` brings Polish back
- Settings is reachable from the sidebar footer (expanded, collapsed rail, phone sheet) and from the avatar menu
- `/demo/settings` shows only the language section and changes the language with no Supabase request (network tab)
- The toggle on sign-in, sign-up, forgot-password and reset-password switches the language

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 3: Translate shared logic

### Overview

Every plain `lib/` function that produces text takes a locale; server actions pass the request's locale, the demo passes the provider's locale. English output stays byte-identical, and existing tests keep passing with `"en"`.

### Changes Required:

#### 1. Display formatting

**File**: `src/lib/medications/format.ts` (+ `format.test.ts`)

**Intent**: Polish dates with genitive months, Polish decimals, plurals and dosage wording.

**Contract**: every exported function takes `locale` as its last argument. English keeps today's part order ("Fri 13 Nov", "Fri, 13 November", "Friday, 13 November"); Polish formats the whole date with `Intl` ("pt. 13 lis", "pt., 13 listopada", "piątek, 13 listopada"). `formatTablets` uses `formatNumber`; `WEEKDAY_SHORT_NAMES` becomes `weekdayShortNames(locale)`; `formatDays` and "every N days" use `plural`. Tests pin both languages, including 1/2/5/12/22 days.

#### 2. Wording modules

**File**: `src/lib/feedback/messages.ts`, `src/lib/medications/order-list.ts`, `src/components/medications/urgency.ts`, `src/lib/medications/stock-form.ts` (+ their tests)

**Intent**: Toasts as whole-sentence templates per language, the copied order list in the UI language with Polish pack plurals, and the urgency labels.

**Contract**: each message function takes `locale` (e.g. `medicationAddedMessage(locale, name)`), like the two phase 2 already added. `formatOrderLine`/`buildOrderListText` take `locale`. Urgency labels become `urgencyLabel(locale, …)` lookups. Tests add Polish cases (e.g. "Dodano Aspirin", "1 opakowanie / 2 opakowania / 5 opakowań", glossary wording).

#### 3. Validation and server errors

**File**: `src/lib/medications/validation.ts`, `src/lib/profiles/validation.ts`, `src/lib/auth/validation.ts`, `src/lib/medications/actions.ts`, `src/lib/profiles/actions.ts`, `src/app/[locale]/(auth)/actions.ts` (+ tests)

**Intent**: Field and server errors appear in the caller's language, in the app and in the demo.

**Contract**: validators take `locale`; `GENERIC_ERROR`/`STALE_ERROR`/`DAY_CHANGED_ERROR` and the auth error strings move into the dictionary. Each server action resolves `const locale = await getRequestLocale()` once. Existing English assertions keep passing; add Polish spot checks per validator.

#### 4. Demo seed and mutations

**File**: `src/lib/demo/sample-data.ts`, `src/lib/demo/mutations.ts`, `src/components/demo/demo-provider.tsx` (+ tests)

**Intent**: A demo seeded or reset in Polish has Polish names and Polish errors.

**Contract**: `seedDemoState(today, locale)` ("Mom/Dad/Me/Alex" in English; "Mama/Tata/Ja" and a Polish caregiver name in Polish); `DemoMutation` gains a `locale` argument passed by `DemoProvider` from `useI18n()`. A stored demo is not reseeded when the language changes.

### Success Criteria:

#### Automated Verification:

- Unit tests pass, with new Polish cases for format, messages, order list, validation and the demo seed: `npm test`
- Lint passes: `npm run lint`
- Production build passes: `npm run build`

#### Manual Verification:

- In Polish, adding a medication with a wrong value shows Polish errors (app and demo); a save shows a Polish toast
- In Polish, cards show Polish dates, "1,5 tabl.", and correct day plurals; the copied order list is Polish
- Reset demo in Polish brings "Mama", "Tata", "Ja"
- English output is unchanged from before this change

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 4: Translate the app screens

### Overview

Move the text of the signed-in shell, medication screens, profile form and demo components into the dictionaries, using the glossary.

### Changes Required:

#### 1. App shell and navigation

**File**: `src/components/app-shell/**`, `src/components/navigation/**`, `src/components/brand/**`, `src/app/[locale]/(app)/**`

**Intent**: Header greeting, menu, sidebar ("Profiles:", running-out dot label), footer button, loaders and the signed-in pages in both languages.

**Contract**: server components receive `locale` from their page/layout's `params`; client components use `useI18n()`. `aria-label`, `title` and `sr-only` text are translated too.

#### 2. Medication screens

**File**: `src/components/medications/**` (cards, tiles, overview, add/edit/stock/order-list dialogs, schedule fields, options menu, header illustration alt text)

**Intent**: Every medication screen and dialog reads in Polish, with correct plurals ("N running out!", "days left", package counts).

**Contract**: module-level label constants (`schedule-fields.tsx` weekday list and options, etc.) become functions of `locale` or dictionary entries; plurals go through `plural`.

#### 3. Profiles and demo

**File**: `src/components/profiles/**` (form, kind options and hints, "Mom"/"Dad" chips, `avatar-colors.ts` labels, delete dialog), `src/components/demo/**` (banner, sidebar, provider messages)

**Intent**: Profile create/edit/delete and the whole demo chrome in both languages.

**Contract**: `KIND_OPTIONS` and avatar colour labels become locale lookups; the quick-name chips use the dictionary ("Mama", "Tata", "Ja").

### Success Criteria:

#### Automated Verification:

- Unit tests pass: `npm test`
- Lint passes: `npm run lint`
- Production build passes: `npm run build`

#### Manual Verification:

- In Polish, the main screen, every medication dialog, the profile form, delete dialog and order-list dialog show no English text (app and demo, desktop and phone)
- Screen-reader labels (avatar menu, sidebar button, icon buttons) are Polish in Polish
- Long Polish strings don't break layouts (dialog buttons, sidebar footer, cards on phone width)

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Phase 5: Translate entry screens, metadata & guardrails

### Overview

Translate the auth, onboarding and reset-password screens and every page title, add a lint guard against new untranslated JSX text, sweep for leftovers, and update the project docs.

### Changes Required:

#### 1. Entry screens

**File**: `src/app/[locale]/(auth)/**` (forms, sign-in intro, try-demo button), `src/app/[locale]/onboarding/**` (stepper, forms), `src/app/[locale]/reset-password/**`, `src/app/[locale]/_components/**`

**Intent**: A Polish visitor signs up, confirms, onboards and resets their password entirely in Polish (except the e-mails).

**Contract**: as in phase 4; the stepper labels become a locale lookup.

#### 2. Metadata

**File**: `src/app/[locale]/layout.tsx` and the 10 page-level `metadata` exports

**Intent**: Browser tab titles and the description are in the page's language.

**Contract**: each `export const metadata` becomes `generateMetadata({ params })` reading `locale` and the dictionary.

#### 3. Lint guard and sweep

**File**: `eslint.config.mjs`

**Intent**: Keep new English text from slipping into components.

**Contract**: enable `react/jsx-no-literals` (`noStrings: false`, `allowedStrings` for punctuation and symbols such as "·", "+", ":") for `src/components/**` and `src/app/**`; fix every hit. Then grep `src/` for remaining quoted English sentences outside `src/lib/i18n/messages/` and tests, and move or justify each.

#### 4. Docs

**File**: `AGENTS.md`, `context/foundation/tech-stack.md`

**Intent**: Future changes keep both languages complete.

**Contract**: AGENTS.md — project structure entries for `src/lib/i18n/` and `src/app/[locale]/`; a Hard Rule: "User-facing text lives only in `src/lib/i18n/messages/{en,pl}.ts`; add both languages in the same change; shared `lib/` text functions take a `locale`." tech-stack.md — i18n: in-repo typed dictionary, hidden locale segment via the proxy.

### Success Criteria:

#### Automated Verification:

- Lint passes with `react/jsx-no-literals` enabled: `npm run lint`
- Unit tests pass: `npm test`
- Production build passes: `npm run build`

#### Manual Verification:

- In Polish, sign-up, the "check your e-mail" screen, onboarding, sign-in (with its intro), forgot and reset password show no English text; tab titles are Polish
- A full walk-through in each language (signed out → sign up → onboarding → add medication → order list → Settings → demo) shows no mixed-language text
- AGENTS.md and tech-stack.md describe the i18n rule and structure

**Implementation Note**: After completing this phase and all automated verification passes, pause here for manual confirmation from the human that the manual testing was successful before proceeding to the next phase.

---

## Testing Strategy

### Unit Tests:

- `plural` (pl: 1, 2, 5, 12, 22, 1.5; en: 1, 2), `formatNumber`, `negotiateLocale` (`pl-PL,pl;q=0.9`, `en-US,pl;q=0.5`, empty, garbage), and the proxy's locale/rewrite helper.
- `format.ts` in both languages, including dates across months and day plurals; `messages.ts`, `order-list.ts` (pack plurals), validators and `seedDemoState` in both languages; demo mutations with `locale`.
- The `pl: Messages` type is the completeness check: a missing key fails `npm run build`.

### Integration Tests:

- pgTAP `caregiver_settings.test.sql`: own-row name/language update, 41-character and invalid-language rejection, cross-user denial.

### Manual Testing Steps:

1. Fresh browser with Polish preferred → sign-in page in Polish; switch to English with the toggle; sign up and onboard in English.
2. Settings → change the display name → toast, header and sidebar update.
3. Settings → Polski → reload in Polish with a Polish toast; sign out, clear the cookie, sign in → Polish again.
4. Demo → `/demo/settings` → language only; Reset demo in Polish → "Mama", "Tata", "Ja"; no Supabase requests.
5. Walk each screen and dialog in Polish on phone width looking for English text and broken layouts.

## Performance Considerations

Both dictionaries ship in the client bundle (two small objects of a few hundred strings), which is negligible. Static shells double (one per language), and that's built at deploy time. The proxy adds one header parse and one rewrite per request, with no extra network calls. Sign-in adds one `caregivers` select.

## Migration Notes

The migration is additive (nullable column, no backfill): existing caregivers keep `null` and their cookie decides until they pick a language in Settings. Release order per AGENTS.md: `db reset`, `test db`, `db:types` locally → `npx supabase db push --remote --dry-run`, then push → check the PR preview → merge. Never edit the migration after pushing.

## References

- Research: `context/changes/settings-language/research.md`
- Change identity: `context/changes/settings-language/change.md`
- Display-name schema and policies: `supabase/migrations/20261116165228_profiles.sql:9-31`
- Onboarding name action (pattern and the redirect to avoid): `src/lib/profiles/actions.ts:16-40`
- Proxy and cookie handling: `src/lib/supabase/proxy.ts`
- Shared-screen wiring: `src/components/workspace/workspace-provider.tsx:15-26`, `src/app/(app)/layout.tsx:24-35`
- Profile page pattern: `src/app/(app)/profiles/new/page.tsx`
- Precedent for a user-decided FR + slice: `context/foundation/prd.md` (FR-023), `context/foundation/roadmap.md` (S-12)
- Figma mocks with Polish copy: file `jThXxph37aBIqtM28HkonX`

## Progress

> Convention: `- [ ]` pending, `- [x]` done. Append ` — <commit sha>` when a step lands. Do not rename step titles. See `references/progress-format.md`.

### Phase 1: i18n foundation & locale routing

#### Automated

- [x] 1.1 Unit tests pass for `plural`, `formatNumber`, `negotiateLocale` and the proxy locale helper: `npm test` — 12e1b3b
- [x] 1.2 Lint passes: `npm run lint` — 12e1b3b
- [x] 1.3 Production build passes and prerenders both `en` and `pl` shells: `npm run build` — 12e1b3b

#### Manual

- [x] 1.4 Every existing screen (sign-in, onboarding, profiles, medications, demo) works as before at unchanged URLs, signed in and out — 12e1b3b
- [x] 1.5 A fresh browser with Polish preferred gets `locale=pl`, and `<html lang="pl">` is set; with English preferred it gets `en` — 12e1b3b
- [x] 1.6 Session refresh and auth redirects still work (sign in, sign out, open a protected URL signed out) — 12e1b3b
- [x] 1.7 The glossary in `glossary.md` is reviewed and approved by the user — 12e1b3b

### Phase 2: Settings, display name & language switch

#### Automated

- [x] 2.1 Local database rebuilds and pgTAP passes, including the new caregiver settings tests: `npx supabase db reset` then `npx supabase test db` — 2f1efc8
- [x] 2.2 Generated types include `caregivers.language` and start with `export type`: `npm run db:types` — 2f1efc8
- [x] 2.3 Unit tests pass: `npm test` — 2f1efc8
- [x] 2.4 Lint passes: `npm run lint` — 2f1efc8
- [x] 2.5 Production build passes: `npm run build` — 2f1efc8

#### Manual

- [x] 2.6 Changing the display name in Settings shows a toast, updates the header greeting and sidebar; an empty or 41-character name shows an inline error — 2f1efc8
- [x] 2.7 Picking Polski reloads in Polish with a Polish toast; picking English switches back with an English toast — 2f1efc8
- [x] 2.8 After switching to Polski, signing out and signing in in a browser with `locale=en` brings Polish back — 2f1efc8
- [x] 2.9 Settings is reachable from the sidebar footer (expanded, collapsed rail, phone sheet) and from the avatar menu — 2f1efc8
- [x] 2.10 `/demo/settings` shows only the language section and changes the language with no Supabase request (network tab) — 2f1efc8
- [x] 2.11 The toggle on sign-in, sign-up, forgot-password and reset-password switches the language — 2f1efc8

### Phase 3: Translate shared logic

#### Automated

- [x] 3.1 Unit tests pass, with new Polish cases for format, messages, order list, validation and the demo seed: `npm test` — ffb03c0
- [x] 3.2 Lint passes: `npm run lint` — ffb03c0
- [x] 3.3 Production build passes: `npm run build` — ffb03c0

#### Manual

- [x] 3.4 In Polish, adding a medication with a wrong value shows Polish errors (app and demo); a save shows a Polish toast — ffb03c0
- [x] 3.5 In Polish, cards show Polish dates, "1,5 tabl.", and correct day plurals; the copied order list is Polish — ffb03c0
- [x] 3.6 Reset demo in Polish brings "Mama", "Tata", "Ja" — ffb03c0
- [x] 3.7 English output is unchanged from before this change — ffb03c0

### Phase 4: Translate the app screens

#### Automated

- [x] 4.1 Unit tests pass: `npm test` — c1f24f0
- [x] 4.2 Lint passes: `npm run lint` — c1f24f0
- [x] 4.3 Production build passes: `npm run build` — c1f24f0

#### Manual

- [x] 4.4 In Polish, the main screen, every medication dialog, the profile form, delete dialog and order-list dialog show no English text (app and demo, desktop and phone) — c1f24f0
- [x] 4.5 Screen-reader labels (avatar menu, sidebar button, icon buttons) are Polish in Polish — c1f24f0
- [x] 4.6 Long Polish strings don't break layouts (dialog buttons, sidebar footer, cards on phone width) — c1f24f0

### Phase 5: Translate entry screens, metadata & guardrails

#### Automated

- [x] 5.1 Lint passes with `react/jsx-no-literals` enabled: `npm run lint` — 4a9f7fa
- [x] 5.2 Unit tests pass: `npm test` — 4a9f7fa
- [x] 5.3 Production build passes: `npm run build` — 4a9f7fa

#### Manual

- [x] 5.4 In Polish, sign-up, the "check your e-mail" screen, onboarding, sign-in (with its intro), forgot and reset password show no English text; tab titles are Polish — 4a9f7fa
- [x] 5.5 A full walk-through in each language (signed out → sign up → onboarding → add medication → order list → Settings → demo) shows no mixed-language text — 4a9f7fa
- [x] 5.6 AGENTS.md and tech-stack.md describe the i18n rule and structure — 4a9f7fa
