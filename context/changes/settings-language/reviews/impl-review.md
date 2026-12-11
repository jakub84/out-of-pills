<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Settings panel with an EN/PL language switch and display-name editing

- **Plan**: context/changes/settings-language/plan.md
- **Scope**: Full plan
- **Reviewed phases**: 1, 2, 3, 4, 5
- **Date**: 2026-12-11
- **Verdict**: APPROVED
- **Findings**: 0 critical, 2 warnings, 6 observations

## Verdicts

| Dimension | Verdict |
|-----------|---------|
| Plan Adherence | PASS |
| Scope Discipline | PASS |
| Safety & Quality | WARNING |
| Architecture | WARNING |
| Pattern Consistency | WARNING |
| Success Criteria | PASS |

Success criteria re-run on 2026-12-11: `npx supabase db reset` + `npx supabase test db` (7 files, 185 tests) PASS; `npm test` (266) PASS; `npm run lint` PASS; `npm run build` PASS. All manual items were confirmed by the user phase by phase.

## Findings

### F1 — Onboarding name save overwrites the account language

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Safety & Quality
- **Location**: src/lib/profiles/actions.ts:35
- **Detail**: `saveDisplayName` upserts `language: <cookie locale>` on every save. `/onboarding/name` stays reachable for a caregiver who has a row but no profiles (`onboarding/name/page.tsx:50` only redirects when both exist). Saving the name there again replaces a language chosen in Settings with this browser's cookie.
- **Fix**: Write `language` only when the row is created (check if the row exists and insert with language, otherwise update only `display_name`).
- **Decision**: FIXED — saveDisplayName inserts language only on row creation; an existing row gets display_name only

### F2 — Language toggle on reset-password changes the cookie only

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Safety & Quality
- **Location**: src/app/[locale]/_components/auth-card.tsx:30, src/app/[locale]/reset-password/page.tsx:26
- **Detail**: `AuthCard` always renders `LanguageToggle`, which writes only the cookie. On reset-password the user is signed in (recovery link) and the cookie has just been synced from the account. Switching there changes the language only until the next sign-in, which quietly switches it back. The plan asked for the toggle on reset-password too, so this is a gap in the plan.
- **Fix**: Add an `AuthCard` prop that hides the toggle and use it on reset-password. Signed-in users change the language in Settings.
- **Decision**: FIXED — AuthCard `languageToggle` prop; hidden on reset-password

### F3 — shadcn primitives now depend on I18nProvider

- **Severity**: 💡 OBSERVATION
- **Impact**: 🔎 MEDIUM — real tradeoff; pause to reason through it
- **Dimension**: Architecture
- **Location**: src/components/ui/dialog.tsx:60,119; src/components/ui/sheet.tsx:59; src/components/ui/sidebar.tsx:166,261
- **Detail**: Dialog, Sheet and Sidebar call `useI18n()`, which throws outside `I18nProvider`. This works today because every page sits under `[locale]/layout.tsx`. It will break any future render outside that tree (e.g. `global-not-found.tsx`), and regenerating these shadcn components would silently revert the strings.
- **Fix**: Make `useI18n()` fall back to English when there is no provider, and note in AGENTS.md that these ui files contain i18n edits.
  - Strength: One small change in i18n-provider.tsx removes the crash risk; the AGENTS note protects against regeneration.
  - Tradeoff: A missing provider would no longer fail loudly; it would show English.
  - Confidence: HIGH — the provider is a single context with one hook.
  - Blind spot: Haven't checked if any test relies on the throw.
- **Decision**: FIXED — useI18n() defaults to English outside the provider; AGENTS.md notes the i18n edits in ui/

### F4 — change-notice.ts has no test and reads sessionStorage directly

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Pattern Consistency
- **Location**: src/lib/i18n/change-notice.ts:10-27
- **Detail**: The other sessionStorage modules (`order-list-storage.ts`, `demo/storage.ts`) take an injected storage getter and have unit tests. The one-shot language-change flag has neither.
- **Fix**: Take a `() => Storage` getter like `order-list-storage.ts`, and add a test: the note is read once, an invalid value returns null, and blocked storage doesn't throw.
- **Decision**: FIXED — injected storage getter (like order-list-storage.ts) + change-notice.test.ts (4 tests)

### F5 — Rewritten pages carry no Vary on the locale cookie

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Safety & Quality
- **Location**: src/lib/supabase/proxy.ts:97-101
- **Detail**: The same visible URL now serves different HTML depending on the `locale` cookie. Vercel caches by the rewritten path (`/en/...` vs `/pl/...`), so production is fine. A cache in front of Vercel that keys on the visible URL could serve the wrong language.
- **Fix**: Add a comment in proxy.ts noting that this relies on Vercel caching by the rewritten path.
- **Decision**: FIXED — comment in proxy.ts on the reliance on Vercel caching by the rewritten path

### F6 — Locale-prefixed URLs get a bare English 404

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Safety & Quality
- **Location**: src/lib/supabase/proxy.ts:43-45
- **Detail**: `/en/...` and `/pl/...` return the plain text `new NextResponse("Not Found", { status: 404 })`, while other unknown paths get the framework 404 inside the layout. Nobody reaches these URLs from the app.
- **Fix**: Accept as is (the plan only asks for a 404).
- **Decision**: ACCEPTED — plain 404 is enough; nothing in the app links to prefixed URLs

### F7 — Caregiver.language is fetched but never used

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Pattern Consistency
- **Location**: src/lib/profiles/dal.ts:31
- **Detail**: The plan's contract asked for `getCaregiver()` to return `language`, but nothing reads it: `sync.ts` reads the column itself and Settings uses the page's locale.
- **Fix**: Keep it as the planned contract (no change), or drop the field.
- **Decision**: ACCEPTED — kept as the planned getCaregiver() contract

### F8 — Small inconsistencies: demo Settings tab title, logo alt text, sidebar icon

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Pattern Consistency
- **Location**: src/app/[locale]/demo/settings/page.tsx; src/components/brand/logo.tsx:10; src/components/settings/settings-links.tsx
- **Detail**: (a) The demo Settings page has no `generateMetadata`, so its tab title is "Demo · Out of Pills", while the signed-in one shows "Settings · Out of Pills". (b) The logo alt text is a hard-coded literal instead of `t.signInIntro.brand` (the same text in both languages). (c) The sidebar Settings icon shows only on the collapsed rail; the plan said "Settings icon", like the text-only footer buttons it sits next to.
- **Fix**: Add the demo Settings title through `pageTitle`; leave (b) and (c) as they are.
- **Decision**: FIXED (a) — /demo/settings has its own tab title via pageTitle; (b) and (c) accepted as they are
