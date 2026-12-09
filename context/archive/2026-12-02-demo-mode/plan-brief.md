# Demo Mode — Plan Brief

> Full plan: `context/changes/demo-mode/plan.md`
> Research: `context/changes/demo-mode/research.md`

## What & Why

Visitors can "Try without signing in" (FR-020, S-10): a public `/demo` with sample profiles and
medications they can click through and edit. It is the public showcase of the project, so it must
mirror the real app, be clearly labelled as a test, and never write to Supabase or show anything to
other users.

## Starting Point

Every read and write is server-side and needs a session; the proxy sends signed-out visitors to
`/sign-in`. Dialogs import server actions directly and navigation hardcodes `/?profile=` and
`/profiles/...`. The run-out maths, validation and formatting are already pure and browser-safe.

## Desired End State

Sign-in and sign-up offer "Try without signing in". `/demo` shows the normal app shell with a test-mode
banner, three sample profiles covering every medication state, and all medication and profile actions
working on a tab-local copy. Reloads keep edits; closing the tab, Reset demo or Create account starts
fresh. No request reaches Supabase, and lint enforces it.

## Key Decisions Made

| Decision | Choice | Why (1 sentence) | Source |
| --- | --- | --- | --- |
| Where demo state lives | Browser only, `sessionStorage` | The only option that cannot write to Supabase and keeps each tab private. | Research |
| Reset | On closing the tab, plus Reset demo / Create account | Matches "reset on exit" without losing edits on reload. | Plan |
| Signed-in users on `/demo` | Allowed | Simple proxy rule; the banner prevents confusion. | Plan |
| Scope | Everything except onboarding | Demo mirrors the full feature set, as the roadmap intends. | Plan |
| Sample data | 3 profiles (Mom, Dad, Me), 2–3 medications each, all states covered | Shows profile switching and every card state. | Plan |
| Label and exit | Persistent banner; Create account → `/sign-up` | PRD asks for a clear test-mode message; leads visitors to sign up. | Plan |
| How dialogs call demo code | Workspace context with actions + base path | One change per dialog, no prop threading, app keeps server actions. | Plan |
| Today in the demo | Browser `todayInWarsaw()` | Data is fictional; keeps the demo layout static. | Plan |
| Guard | Lint bans Supabase, DAL and action imports in demo code and shared components | Makes the hard rule a build-time check. | Plan |

## Scope

**In scope:** workspace context and shared overview/sidebar pieces; demo store (sample data, mutations,
`sessionStorage`); `/demo`, `/demo/profiles/new`, `/demo/profiles/[id]/edit`; banner and demo sidebar
footer; proxy rule; entry links; lint guards; AGENTS.md.

**Out of scope:** onboarding in the demo, time-based reset, redirecting signed-in users, server-side
demo state, copying demo data into a new account, database changes, new mocks.

## Architecture / Approach

`(app)/layout.tsx` wraps the app in a `WorkspaceProvider` with the server actions and base path `""`;
`/demo` wraps the same components in a `DemoProvider` that supplies demo mutations and base path
`"/demo"`. Demo mutations take the dialogs' `FormData`, reuse `validation.ts` and `stock.ts`, and
return the same form states, so dialogs, errors and toasts behave identically.

## Phases at a Glance

| Phase | What it delivers | Key risk |
| --- | --- | --- |
| 1. Shared seams | Context for actions and paths, shared overview and sidebar pieces; app unchanged | A refactor regression in the signed-in app |
| 2. Demo store | Sample data, tested mutations, tab-local persistence, lint guard | Demo results drifting from the server actions |
| 3. Demo routes | Public `/demo`, banner, demo sidebar, entry links, docs | Hydration mismatch or a missed hardcoded path |

**Prerequisites:** S-05–S-09 and S-11 merged (done; S-05 archive PR #35 pending).
**Estimated effort:** ~3 sessions, one per phase.

## Open Risks & Assumptions

- A dialog or link not yet covered may still hardcode a path; manual checks walk every action.
- Demo mutations duplicate the server actions' field handling; tests pin them to the same validation.

## Success Criteria (Summary)

- A signed-out visitor can try every feature on sample data from the sign-in page.
- Nothing from the demo reaches Supabase or other users.
- The signed-in app behaves exactly as before.
