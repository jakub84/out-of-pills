# Settings panel with an EN/PL language switch and display-name editing — Plan Brief

> Full plan: `context/changes/settings-language/plan.md`
> Research: `context/changes/settings-language/research.md`

## What & Why

Caregivers can't change their display name after onboarding, and the app is English-only although its main audience is in Poland (the Figma mocks were Polish). This change adds a Settings page, opened from the sidebar and the avatar menu, for the display name and the language. It also adds a full Polish translation of the app, so a caregiver can use it entirely in Polish. Account deletion is a later slice.

## Starting Point

There is no i18n layer: `<html lang="en">`, `en-GB` dates and about 400 English strings in about 70 files, many of them in plain `lib/` functions shared by server actions and the client-only demo. `cacheComponents` forbids reading cookies outside `<Suspense>`. `caregivers.display_name` already has an own-row update policy and a 1–40 character check, but its only save action redirects into onboarding.

## Desired End State

Settings lets the caregiver rename themselves and pick English or Polski. The page reloads in that language with a confirmation toast, and the choice follows them to other devices. First-time visitors get Polish when their browser prefers it, and the auth screens and the demo can switch too. In Polish nothing is left in English: screens, titles, errors, toasts, dates ("pt., 13 listopada"), numbers ("1,5 tabl."), plurals, the copied order list and a fresh demo ("Mama", "Tata", "Ja"). The only exception is the Supabase auth e-mails. English output is unchanged.

## Key Decisions Made

| Decision | Choice | Why (1 sentence) | Source |
| --- | --- | --- | --- |
| Language storage | `locale` cookie + nullable `caregivers.language`, copied into the cookie at sign-in | Follows the caregiver across devices while signed-out pages and the demo still work. | Plan |
| First visit | Detect from `Accept-Language` in the proxy (pl → Polish, else English) | Polish users get Polish with no clicks. | Plan |
| Resolution under `cacheComponents` | Hidden `app/[locale]/` segment, `generateStaticParams` en/pl, proxy rewrite; URLs unchanged | Static shells, correct `<html lang>` and titles, no extra Suspense or href changes. | Research → Plan |
| Mechanism | In-repo typed dictionary (`en.ts` source of truth, `pl: Messages`), `Intl` plurals/dates/numbers | No dependency; the same API serves server components, client components, actions and pure `lib/`/demo code; a missing key fails the build. | Research → Plan |
| Shared `lib/` text | Functions take a `locale` argument; server actions read it from the cookie | Validation and toasts are shared by the server and the demo. | Research → Plan |
| Settings surface | Page `/settings` + `/demo/settings`; links in the sidebar footer and the avatar menu | Room for account deletion later; reachable on phones. | Plan |
| Demo | Language section only (cookie), no name editing | Kept small at the user's choice; never writes to Supabase. | Plan |
| Switch UX | Apply on select, full reload, one-shot toast in the new language | Instant; the reload clears cached English pages; the toast survives the root-layout remount. | Plan |
| Signed-out switching | "English · Polski" toggle in `AuthCard` | Fixes a wrong browser guess before sign-in. | Plan |
| Translation scope | + page titles, Polish numbers, demo sample data, order list; e-mails out | E-mails would need auth metadata and dashboard template branching. | Plan |
| Polish copy | From the Figma mocks + a glossary reviewed in phase 1 | Consistent terms across ~400 strings. | Plan |
| Delivery | One change, 5 green phases | One PR delivers a usable switch; each phase is reviewable. | Plan |

## Scope

**In scope:**
- Settings page (app + demo), display-name editing, the language switch, entry points, the auth toggle, sign-in/confirm sync
- Migration `caregivers.language` + pgTAP tests; FR-024/FR-025 in the PRD, S-13 in the roadmap
- Full Polish translation of UI, metadata, validation/server errors, toasts, dates, numbers, plurals, order list, demo seed
- A `react/jsx-no-literals` lint guard and an AGENTS.md rule for bilingual text

**Out of scope:**
- Account deletion, e-mail/password change while signed in
- Translated Supabase auth e-mails; a visible `/pl` URL prefix; `next-intl`
- Display-name editing in the demo; retranslating an already-seeded demo; more languages

## Architecture / Approach

The proxy resolves the locale (cookie → `Accept-Language` → `en`), sets the cookie and rewrites `/x` → `/<locale>/x`, keeping the Supabase cookies. `app/[locale]/layout.tsx` is the root layout: `<html lang>`, an `I18nProvider` (client: `useI18n()`), with static shells for en and pl. Server pages pass `locale` down; shared `lib/` functions take `locale`; server actions call `getRequestLocale()`. A language change goes through `WorkspaceActions.setLanguage` (server action: column + cookie; demo: cookie only), then reloads the page.

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. i18n foundation & locale routing | `src/lib/i18n`, app moved under `[locale]`, proxy detection + rewrite, glossary; no visible change | The rewrite dropping Supabase cookies; moving the whole route tree |
| 2. Settings, name & language | Migration, actions, `/settings` + demo, entry points, auth toggle, sign-in sync, FR/roadmap | Toast and cache behaviour around the reload |
| 3. Translate shared logic | Locale-aware `format.ts`, toasts, validation, order list, urgency, demo seed/mutations | Keeping English output byte-identical |
| 4. Translate app screens | Shell, medication screens and dialogs, profile form, demo chrome | Long Polish strings breaking layouts |
| 5. Entry screens, metadata & guardrails | Auth/onboarding/reset in Polish, `generateMetadata`, lint guard, docs | Leftover English text missed by the sweep |

**Prerequisites:** local Supabase (Docker), Figma MCP access to file `jThXxph37aBIqtM28HkonX`, the user available for the glossary review after phase 1.
**Estimated effort:** ~4–6 sessions across 5 phases; one large PR.

## Open Risks & Assumptions

- The proxy rewrite under `cacheComponents`/`partialPrefetching` is new to this app; phase 1 confirms both shells refresh after a server action.
- The Polish wording depends on the glossary review; late term changes ripple through the dictionaries.
- The auth e-mails stay English, so a Polish sign-up gets an English confirmation e-mail.
- The PR is large (~70+ files); reviewing phase by phase keeps it manageable.

## Success Criteria (Summary)

- A caregiver changes their name and language in Settings, and the language comes back on another device.
- Walking every screen in Polish (signed out, onboarding, app, demo) shows no English text except the auth e-mails, and English is unchanged.
- Lint (with the literal guard), unit tests, pgTAP and the build all pass.
