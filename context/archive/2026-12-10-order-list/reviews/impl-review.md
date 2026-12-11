<!-- IMPL-REVIEW-REPORT -->
# Implementation Review: Order List

- **Plan**: context/changes/order-list/plan.md
- **Scope**: Full plan
- **Reviewed phases**: 1, 2
- **Date**: 2026-12-10
- **Verdict**: APPROVED
- **Findings**: 0 critical, 2 warnings, 3 observations

## Verdicts

| Dimension | Verdict |
|-----------|---------|
| Plan Adherence | PASS |
| Scope Discipline | WARNING |
| Safety & Quality | PASS |
| Architecture | PASS |
| Pattern Consistency | WARNING |
| Success Criteria | PASS |

Evidence: `npm test` 204/204, `npm run lint` clean, `npm run build` compiled. All planned files exist and match intent; the editable text, session-kept ticks (`order-list-storage.ts`, `tickedOrderIds`), Copy/Close footer and stay-open-after-copy are user-requested changes recorded in the Phase 2 note. Demo stays write-free (props only, sessionStorage only); run-out maths untouched; toast wording in `messages.ts`.

## Findings

### F1 — Plan and brief still describe the pre-feedback behaviour

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Scope Discipline
- **Location**: context/changes/order-list/plan.md ("What We're NOT Doing", Desired End State); plan-brief.md (Key Decisions, Scope)
- **Detail**: "No storing the list or the ticks between openings" and the read-only preview / Cancel–Copy footer / close-after-copy are still stated as the plan, contradicting the shipped behaviour. Only the Phase 2 note records the change, so a later reader (or /10x-archive) sees two conflicting specs.
- **Fix**: Update the NOT-doing list, Desired End State and the brief's decisions/scope to the session-kept ticks, editable text, Copy left / Close right, stay-open-after-copy (Progress titles stay unchanged).
- **Decision**: FIXED — plan Desired End State and NOT-doing list, brief end state, decisions, scope and architecture updated

### F2 — AGENTS.md project structure doesn't list the new modules

- **Severity**: ⚠️ WARNING
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Pattern Consistency
- **Location**: AGENTS.md:25, AGENTS.md (src/components/medications entry)
- **Detail**: AGENTS.md enumerates every module in `src/lib/medications/` and documents the demo's `sessionStorage` key; `order-list.ts`, `order-list-storage.ts` (key `out-of-pills-order-list`) and the order-list dialog are missing, so the next agent won't know a second sessionStorage key exists.
- **Fix**: Add `order-list.ts` (candidates, ticks, line text; unit-tested), `order-list-storage.ts` (`sessionStorage`, key `out-of-pills-order-list`, per profile) and "order list dialog" to the components list.
- **Decision**: FIXED — AGENTS.md lists order-list.ts, order-list-storage.ts (key out-of-pills-order-list) and the order-list dialog

### F3 — Manual-copy fallback selection may not work on iOS Safari

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Safety & Quality
- **Location**: src/components/medications/order-list-dialog.tsx (copy(), `textRef.current?.select()`)
- **Detail**: On iOS Safari `HTMLTextAreaElement.select()` often leaves nothing selected; `setSelectionRange(0, length)` is the reliable call. Phones on plain HTTP are exactly where this fallback runs.
- **Fix**: Call `setSelectionRange(0, text.length)` after `focus()` alongside `select()`.
- **Decision**: FIXED — setSelectionRange(0, text.length) after select() in the copy failure path

### F4 — `window.sessionStorage` is read outside the storage helpers' try/catch

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Safety & Quality
- **Location**: src/components/medications/order-list-dialog.tsx:82, :94
- **Detail**: With storage blocked (some privacy settings), merely reading `window.sessionStorage` throws, before `loadOrderChoices` / `saveOrderChoices` can catch it, so the dialog would crash on open. The demo provider uses the same pattern, so this is consistent with the codebase rather than a new class of bug.
- **Fix**: Have the helpers take a getter (`() => window.sessionStorage`) and call it inside their try blocks.
- **Decision**: FIXED — storage helpers take a getter (() => window.sessionStorage) called inside their try; new test for a throwing getter

### F5 — HTTPS and plain-HTTP copy checks confirmed only by a general "works"

- **Severity**: 💡 OBSERVATION
- **Impact**: 🏃 LOW — quick decision; fix is obvious and narrowly scoped
- **Dimension**: Success Criteria
- **Location**: plan.md Progress 2.6, 2.7
- **Detail**: 2.6 needs the Vercel preview, which doesn't exist until the PR is opened, and 2.7 needs a phone over LAN HTTP; both were ticked on the user's overall confirmation.
- **Fix**: Re-check copy on the PR preview and the fallback on a phone before merging.
- **Decision**: FIXED — pre-merge check recorded in follow-ups/review-fixes.md
