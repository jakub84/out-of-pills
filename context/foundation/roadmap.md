---
project: Out of Pills
version: 1
status: draft
created: 2026-11-04
updated: 2026-12-10
prd_version: 1
main_goal: speed
top_blocker: time
milestone_id: first-usable-tracker
milestone_seq: 1
milestone_status: open
---

# Roadmap: Out of Pills

> Derived from `context/foundation/prd.md` (v1) + auto-researched codebase baseline.
> Edit-in-place; archive when superseded.
> Slices below are listed in dependency order. The "At a glance" table is the index.

## Milestone

**M-01: First usable tracker** — Status: open

- **Intent:** Deliver the full v1 MVP flow from the PRD — a caregiver signs up, creates profiles, adds medications and always sees how many pills are left and when each one runs out — plus a public demo mode, before the 2026-11-27 deadline.
- **Source materials:** `context/foundation/prd.md` (v1)
- **Done when:** every F-NN and S-NN below is `done`.
- **Scope anchors:** FR-001–FR-015, FR-019–FR-025 (all must-have FRs; FR-023–FR-025 added 2026-12-10); US-01. FR-016–FR-018 (nice-to-have) are out of scope — see `## Parked`.

## Vision recap

People taking many medications only notice they are running out when a medication is already gone and there is no prescription at hand. Out of Pills removes manual counting: the caregiver enters the stock and dosage once, and the app calculates how many pills are left and when each medication will run out, so nobody has to remember to check.

## North star

**S-03: Caregiver adds a medication and sees when it runs out** — it is US-01 and the primary success criterion verbatim; with `main_goal: speed`, the whole roadmap is arranged to reach it after only two thin prerequisite slices.

> "North star" here means the smallest end-to-end slice whose successful delivery proves the product works — it is placed as early as its prerequisites allow, because everything else only matters if this works.

## At a glance

| ID   | Change ID                  | Outcome (user can …)                                                                 | Prerequisites                     | PRD refs                       | Status   |
| ---- | -------------------------- | ------------------------------------------------------------------------------------ | --------------------------------- | ------------------------------ | -------- |
| F-01 | deploy-pipeline            | (foundation) every merge to `master` is linted, built and deployed to a public URL      | —                                 | NFRs (browsers), Access Control | done |
| S-01 | email-sign-in              | sign up and sign in with email + password and land on an empty main screen           | —                                 | FR-001                         | done |
| S-02 | create-and-switch-profiles | create profiles ("Mom", "Me") and switch between them on the main screen             | S-01                              | FR-003, FR-006                 | done |
| S-03 | first-medication-run-out   | add a medication with a daily dosage and see pills left, run-out date, days left and urgency colour, sorted | S-02                  | US-01, FR-007, FR-014, FR-015  | done |
| S-04 | google-sign-in             | sign in with a Google account                                                        | S-01, F-01                        | FR-002                         | proposed |
| S-05 | irregular-dosage           | define a dosage as an irregular schedule (e.g. every other day, once a week)         | S-03                              | FR-008                         | done |
| S-06 | restock-and-correct        | add a new package in one action and correct the pill count                           | S-03                              | FR-009, FR-011                 | done |
| S-07 | edit-and-pause-medication  | edit a medication's dosage and pause / resume it, with the calculation following from that moment | S-03                 | FR-010, FR-012                 | done |
| S-08 | rename-and-delete          | rename profiles, change their avatar, and delete profiles and medications after a confirmation | S-02, S-03, S-11          | FR-004, FR-005, FR-013, FR-022 | done |
| S-09 | profile-urgency-marker     | see on the profile list which profiles have a medication running out (red marker)  | S-02, S-03                        | FR-019                         | done |
| S-10 | demo-mode                  | try the app without signing in on pre-filled sample data that is never persisted     | S-05, S-06, S-07, S-08, S-09, S-11 | FR-020                        | done |
| S-11 | profile-avatars            | optionally choose a ready-made avatar, matching the profile type, when creating a profile | S-02                         | FR-021                         | done |
| S-12 | order-list                 | get a copyable list of medications to order for the selected profile: red ones automatically, others added by choice | S-03                         | FR-023                         | done |
| S-13 | settings-language          | change their display name and switch the whole app between English and Polish in Settings | S-02, S-10                   | FR-024, FR-025                 | in-progress |

## Streams

Navigation aid — groups items that share a Prerequisites chain. Canonical ordering still lives in the dependency graph below; this table is the proposed reading order across parallel tracks.

| Stream | Theme                  | Chain                                   | Note                                                                                  |
| ------ | ---------------------- | --------------------------------------- | ------------------------------------------------------------------------------------- |
| A      | Core loop              | `S-01` → `S-02` → `S-03` → `S-09`       | Shortest path to the north star; `speed` puts this stream first.                      |
| B      | Keeping stock accurate | `S-05` · `S-06` · `S-07` (parallel)     | Joins Stream A at `S-03`; the three slices can run as separate agent runs.            |
| C      | Access & reach         | `F-01` → `S-04`                         | Runs alongside Stream A; Google sign-in needs the public URL from `F-01`.             |
| D      | Housekeeping & demo    | `S-11` → `S-08` → `S-10`                | Joins Stream A at `S-03`; demo comes last so it reflects the full feature set.        |
| E      | Ordering               | `S-12`                                  | Joins Stream A at `S-03`; added after the demo, so the demo must gain the list too.   |
| F      | Settings & language    | `S-13`                                  | Joins after `S-02` and `S-10`; the translation covers every screen, the demo included. |

## Baseline

What's already in place in the codebase as of `2026-11-04` (auto-researched + user-confirmed).
Foundations below assume these are present and do NOT re-scaffold them.

- **Frontend:** partial — create-next-app scaffold only (`src/app/layout.tsx`, `src/app/page.tsx`, Tailwind v4); no product screens.
- **Backend / API:** absent — no route handlers or server actions.
- **Data:** absent — Supabase chosen in `tech-stack.md`, but no dependency, no `supabase/` folder, no migrations.
- **Auth:** absent — no `@supabase/ssr`, no middleware; Supabase Auth planned per `tech-stack.md`.
- **Deploy / infra:** absent — Vercel + GitHub Actions planned per `tech-stack.md`; no `.github/workflows`.
- **Observability:** absent — no logging or error tracking (parked for this milestone, see `## Parked`).

## Foundations

### F-01: Deploy pipeline to a public URL

- **Outcome:** (foundation) every merge to `master` runs lint + build and deploys to a public URL; pull requests get a preview deployment.
- **Change ID:** deploy-pipeline
- **PRD refs:** NFRs (browsers), Access Control
- **Unlocks:** S-04 (Google sign-in needs a stable public callback URL); verification path for every slice on real mobile browsers (browser NFR); public access for S-10.
- **Prerequisites:** —
- **Parallel with:** S-01, S-02, S-03, S-05, S-06, S-07, S-08, S-09, S-10
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Sequenced early because it is cheap now and expensive in the final week before the deadline; scope stays at pipeline + hosting — no Supabase or auth work here.
- **Status:** done

## Slices

### S-01: Sign up and sign in with email

- **Outcome:** user can sign up and sign in with email + password, sign out, and land on an empty main screen that only signed-in users can reach.
- **Change ID:** email-sign-in
- **PRD refs:** FR-001
- **Prerequisites:** —
- **Parallel with:** F-01
- **Blockers:** —
- **Unknowns:**
  - Must a new user confirm their email before the first sign-in? Requiring it may break the "within 2 minutes of signing up" success criterion. — Owner: user. Block: no.
- **Risk:** First contact with Supabase Auth and session handling — the layer flagged as least familiar in `tech-stack.md`; keeping it in its own slice isolates that learning from the medication logic.
- **Status:** done

### S-02: Create and switch profiles

- **Outcome:** user can create several profiles (e.g. "Mom", "Dad", "Me") and switch between them using the profile list on the main screen.
- **Change ID:** create-and-switch-profiles
- **PRD refs:** FR-003, FR-006
- **Prerequisites:** S-01
- **Parallel with:** F-01, S-04
- **Blockers:** —
- **Unknowns:** —
- **Risk:** First table holding user data — establishes the per-caregiver privacy rule (row-level security scoped to the signed-in user) that every later slice copies; getting it wrong here leaks health data.
- **Status:** done

### S-03: Caregiver adds a medication and sees when it runs out

- **Outcome:** user can add a medication to a profile (name + strength, pills per package, pills left, daily dosage) and see, for every medication of the profile, pills left, run-out date, days left and an urgency colour (red ≤ 14 days, yellow ≤ 30, green above), sorted from the one running out soonest.
- **Change ID:** first-medication-run-out
- **PRD refs:** US-01, FR-007, FR-014, FR-015
- **Prerequisites:** S-02
- **Parallel with:** F-01, S-04
- **Blockers:** —
- **Unknowns:**
  - Does the dose on the day the stock is entered count as already taken? The answer shifts the run-out date by one day; the PRD rule says to err on the early side. — Owner: user. Block: no.
- **Risk:** Holds the core calculation the whole product depends on; it must always round toward the earlier date, so it gets the deepest verification of any slice.
- **Status:** done

### S-04: Sign in with Google

- **Outcome:** user can sign up and sign in with a Google account, as an addition to email + password.
- **Change ID:** google-sign-in
- **PRD refs:** FR-002
- **Prerequisites:** S-01, F-01
- **Parallel with:** S-02, S-03, S-05, S-06, S-07, S-08, S-09, S-10
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Depends on configuration outside the codebase (Google OAuth client, allowed redirect URLs); off the critical path so delays here never hold up the north star.
- **Status:** proposed

### S-05: Irregular dosage schedules

- **Outcome:** user can define a medication's dosage as an irregular schedule (e.g. every other day, once a week) and the run-out date follows that schedule.
- **Change ID:** irregular-dosage
- **PRD refs:** FR-008
- **Prerequisites:** S-03
- **Parallel with:** S-04, S-06, S-07, S-08, S-09
- **Blockers:** —
- **Unknowns:**
  - Resolved: v1 supports every day, every N days (2–14) and chosen weekdays (#34).
- **Risk:** Extends the run-out calculation with the most edge cases; sequenced after S-03 so the daily case is proven first.
- **Status:** done

### S-06: Restock and correct the pill count

- **Outcome:** user can add a new package of a tracked medication in one action (pill count pre-filled, editable before confirming) and correct the current number of pills left.
- **Change ID:** restock-and-correct
- **PRD refs:** FR-009, FR-011
- **Prerequisites:** S-03
- **Parallel with:** S-04, S-05, S-07, S-08, S-09
- **Blockers:** —
- **Unknowns:** —
- **Risk:** The fast "+ package" action is the PRD's main UX guardrail for repeat use; both actions reset the stock baseline the calculation runs from.
- **Status:** done

### S-07: Edit dosage and pause a medication

- **Outcome:** user can edit a medication (including its dosage) and pause / resume it; from that moment the calculation follows the new values, and a paused medication does not decrease.
- **Change ID:** edit-and-pause-medication
- **PRD refs:** FR-010, FR-012
- **Prerequisites:** S-03
- **Parallel with:** S-04, S-05, S-06, S-08, S-09
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Changes to dosage and pause state must not retroactively alter pills already consumed; one risk boundary — calculation over time segments.
- **Status:** done

### S-08: Rename and delete profiles and medications

- **Outcome:** user can rename a profile, change or remove its avatar, delete a profile together with its medications, and delete a single medication — each deletion after a confirmation.
- **Change ID:** rename-and-delete
- **PRD refs:** FR-004, FR-005, FR-013, FR-022
- **Prerequisites:** S-02, S-03, S-11
- **Parallel with:** S-04, S-05, S-06, S-07, S-09
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Covers the NFR "a user can delete their own data"; profile deletion is modelled as the last caregiver detaching so later sharing (FR-016) does not break it.
- **Status:** done

### S-09: Urgency marker on the profile list

- **Outcome:** user can see, on the profile list, a red marker on each profile with a medication running out (red or ran out), so an urgent medication in another profile is not missed.
- **Change ID:** profile-urgency-marker
- **PRD refs:** FR-019
- **Prerequisites:** S-02, S-03
- **Parallel with:** S-04, S-05, S-06, S-07, S-08
- **Blockers:** —
- **Unknowns:** —
- **Risk:** Small slice reusing S-03's urgency logic; must stay consistent with the per-medication colours. S-11 (PR #23) already shows a red dot for profiles with a red or ran-out medication; a yellow dot was tried and removed at the user's request. Resolved by the 2026-11-23 frame (`frame.md` in the archived change): red only is enough, FR-019 was reworded to match, and no code change was needed. Known limitation: in a tab left open past Warsaw midnight, the dot can lag until reload or any medication change.
- **Status:** done

### S-10: Try without signing in (demo mode)

- **Outcome:** visitor can open "Try without signing in", click through pre-filled sample profiles and medications and edit them, with a clear test-mode label; nothing is persisted or visible to other users.
- **Change ID:** demo-mode
- **PRD refs:** FR-020
- **Prerequisites:** S-05, S-06, S-07, S-08, S-09, S-11
- **Parallel with:** F-01, S-04
- **Blockers:** —
- **Unknowns:**
  - When does demo data reset — on leaving the page, on a timer, or both? — Owner: user. Block: no.
- **Risk:** Sequenced last so the demo mirrors the complete feature set in one pass; it must never write to the database (hard rule), which is the main thing to verify.
- **Status:** done

### S-11: Choose an avatar when creating a profile

- **Outcome:** user can optionally choose a ready-made avatar, from a set that depends on the profile type, when creating a profile; the avatar appears on the profile list and the main screen, and a profile without one keeps showing its first letter.
- **Change ID:** profile-avatars
- **PRD refs:** FR-021
- **Prerequisites:** S-02
- **Parallel with:** S-04, S-05, S-07, S-09
- **Blockers:** —
- **Unknowns:** —
- **Risk:** The migration reaches production before the code, so the existing `create_profile` signature must keep working; changing an avatar later belongs to S-08.
- **Status:** done

### S-12: Copy a list of medications to order

- **Outcome:** user can get, for the selected profile, a list of medications to order as plain text and copy it (e.g. into a notes app or an email): red and ran-out medications are on it automatically, and the user can add any other medication of the profile.
- **Change ID:** order-list
- **PRD refs:** FR-023, FR-015, FR-019
- **Prerequisites:** S-03
- **Parallel with:** S-04
- **Blockers:** —
- **Unknowns:**
  - What each line says — name and strength only, or also how many packages to buy? — Owner: user. Block: no.
- **Risk:** Added after the demo (S-10), so the list must also work on demo data without writing anything; the automatic threshold must stay the same red rule as the profile marker, or the two will disagree.
- **Status:** done

### S-13: Settings with display name and language

- **Outcome:** user can open Settings from the sidebar or the avatar menu, change their display name, and switch the whole app between English and Polish; the language follows them to other devices, and the signed-out screens and the demo can switch it too.
- **Change ID:** settings-language
- **PRD refs:** FR-024, FR-025
- **Prerequisites:** S-02, S-10
- **Parallel with:** S-04
- **Blockers:** —
- **Unknowns:** —
- **Risk:** A full translation touches every screen, so English text can slip back in later; the language must reach static shells without reading cookies during render, and the demo must switch it without writing to Supabase.
- **Status:** in-progress

## Backlog Handoff

| Roadmap ID | Change ID                  | Suggested issue title                                   | Ready for `/10x-plan` | Notes | Issue |
| ---------- | -------------------------- | ------------------------------------------------------- | --------------------- | ----- | ----- |
| F-01       | deploy-pipeline            | Set up CI and auto-deploy to a public URL               | yes                   | Run `/10x-plan deploy-pipeline` | #8 |
| S-01       | email-sign-in              | Sign up and sign in with email and password             | yes                   | Run `/10x-plan email-sign-in` | #9 |
| S-02       | create-and-switch-profiles | Create profiles and switch between them                 | no                    | Needs S-01 | #10 |
| S-03       | first-medication-run-out   | Add a medication and show its run-out date and urgency  | no                    | North star; needs S-02 | #11 |
| S-04       | google-sign-in             | Sign in with Google                                     | no                    | Needs S-01, F-01 | #12 |
| S-05       | irregular-dosage           | Support irregular dosage schedules                      | no                    | Needs S-03 | #13 |
| S-06       | restock-and-correct        | Add a package in one action and correct pill count      | no                    | Needs S-03 | #14 |
| S-07       | edit-and-pause-medication  | Edit dosage and pause / resume a medication             | no                    | Needs S-03 | #15 |
| S-08       | rename-and-delete          | Rename and delete profiles, delete medications          | no                    | Needs S-02, S-03, S-11 | #16 |
| S-09       | profile-urgency-marker     | Show each profile's urgency on the profile list         | no                    | Needs S-02, S-03 | #17 |
| S-10       | demo-mode                  | Demo mode without signing in                            | no                    | Needs S-05–S-09, S-11 | #18 |
| S-11       | profile-avatars            | Choose an avatar when creating a profile                | yes                   | Plan: `context/changes/profile-avatars/plan.md` | #22 |
| S-12       | order-list                 | Copy a list of medications to order                     | yes                   | Run `/10x-plan order-list` | — |
| S-13       | settings-language          | Settings: display name and English/Polish language      | yes                   | Plan: `context/changes/settings-language/plan.md` | — |

## Open Roadmap Questions

1. **What sensible role could AI play in the product?** — Owner: user. Block: roadmap-wide, but not blocking any slice in this milestone (from PRD Open Questions).

## Parked

- **Dose-taking reminders** — Why parked: PRD §Non-Goals — the product watches the stock, not whether a dose was taken.
- **Medication database and e-prescription / pharmacy integration** — Why parked: PRD §Non-Goals — names are typed in manually.
- **Native mobile app and offline support** — Why parked: PRD §Non-Goals — browser only, internet required.
- **Profile sharing between caregivers (FR-016)** — Why parked: PRD nice-to-have, outside v1.
- **Email notification when a medication is running out (FR-017)** — Why parked: PRD nice-to-have, outside v1.
- **History of stock changes (FR-018)** — Why parked: PRD nice-to-have, outside v1.
- **Error tracking and logging** — Why parked: not required by the PRD; `main_goal: speed` and `top_blocker: time` defer it to a later milestone.
- **AI features** — Why parked: role undecided (Open Roadmap Question 1).

## Milestone History

## Done
- **F-01: (foundation) every merge to `master` runs lint + build and deploys to a public URL; pull requests get a preview deployment.** — Archived 2026-11-16 → `context/archive/2026-11-16-deploy-pipeline/`. Lesson: —.
- **S-01: user can sign up and sign in with email + password, sign out, and land on an empty main screen that only signed-in users can reach.** — Archived 2026-11-16 → `context/archive/2026-11-04-email-sign-in/`. Lesson: —.
- **S-02: user can create several profiles (e.g. "Mom", "Dad", "Me") and switch between them using the profile list on the main screen.** — Archived 2026-11-16 → `context/archive/2026-11-16-create-and-switch-profiles/`. Lesson: —.
- **S-03: user can add a medication to a profile (name + strength, pills per package, pills left, daily dosage) and see, for every medication of the profile, pills left, run-out date, days left and an urgency colour (red ≤ 14 days, yellow ≤ 30, green above), sorted from the one running out soonest.** — Archived 2026-11-17 → `context/archive/2026-11-16-first-medication-run-out/`. Lesson: —.
- **S-06: user can add a new package of a tracked medication in one action (pill count pre-filled, editable before confirming) and correct the current number of pills left.** — Archived 2026-11-18 → `context/archive/2026-11-17-restock-and-correct/`. Lesson: —.
- **S-11: user can optionally choose a ready-made avatar, from a set that depends on the profile type, when creating a profile; the avatar appears on the profile list and the main screen, and a profile without one keeps showing its first letter.** — Archived 2026-11-18 → `context/archive/2026-11-18-profile-avatars/`. Lesson: —.
- **S-07: user can edit a medication (including its dosage) and pause / resume it; from that moment the calculation follows the new values, and a paused medication does not decrease.** — Archived 2026-11-20 → `context/archive/2026-11-20-edit-and-pause-medication/`. Lesson: —.
- **S-08: user can rename a profile, change or remove its avatar, delete a profile together with its medications, and delete a single medication — each deletion after a confirmation.** — Archived 2026-11-23 → `context/archive/2026-11-20-rename-and-delete/`. Lesson: —.
- **S-09: user can see, on the profile list, a red marker on each profile with a medication running out (red or ran out), so an urgent medication in another profile is not missed.** — Archived 2026-11-23 → `context/archive/2026-11-23-profile-urgency-marker/`. Lesson: —.
- **S-05: user can define a medication's dosage as an irregular schedule (e.g. every other day, once a week) and the run-out date follows that schedule.** — Archived 2026-12-02 → `context/archive/2026-11-23-irregular-dosage/`. Lesson: the plan's manual checks were deferred and not run before merging #34.
- **S-10: visitor can open "Try without signing in", click through pre-filled sample profiles and medications and edit them, with a clear test-mode label; nothing is persisted or visible to other users.** — Archived 2026-12-09 → `context/archive/2026-12-02-demo-mode/`. Lesson: —.
- **S-12: user can get, for the selected profile, a list of medications to order as plain text and copy it (e.g. into a notes app or an email): red and ran-out medications are on it automatically, and the user can add any other medication of the profile.** — Archived 2026-12-10 → `context/archive/2026-12-10-order-list/`. Lesson: —.
