---
task: frontend-crud
artifact: review
round: 3
plan_version: 1
reviewed_commit: a03cf76
verdict: approved
---

# Code review: frontend-crud, round 3

## Reviewed

- Clean frontend-crud branch at entry, development round 3 done. `git diff main...a03cf76` covers 29 files, +2227 / -74 lines. The whitespace check passed.
- Reviewed the original request, confirmed scope, approved plan and critique, development log, previous findings, debt register, architecture, standards and implementation history.
- Independently compared hashes for 84 tracked API and web files excluding environment examples against the isolated development copy. Ran Node 22.18.0 with cloud and application environment overrides cleared. API `node --test` passed 81, failed 0 and skipped 1. Web Vitest passed 142, failed 0 and skipped 1. Vite production build passed. No lint script is configured.
- The default suites skip the offline seed deadline and mounted emulator integration. Full emulator regression belongs to Task Testing. No browser or cloud testing in this review.

## Increments

| Increment | Commit | Plan step or finding | Notes |
| --- | --- | --- | --- |
| 1 | `e549a02` | 1. Transport | Same-origin allowlist, current token, role checks and response validation. 113 changed production lines in 3 files. |
| 2 | `363f902` | 2. State | Write ownership, revision checks and session reset protect concurrent reads and writes. 128 lines in 2 files. |
| 3 | `650bd0f` | 3. Forms and artists | Guarded routes, local drafts and partial updates. 210 lines in 6 files. F1 resolved below. |
| 4 | `15b17ff` | 4. Events | Explicit lineup changes, calendar validation and refreshable artist choices. 176 lines in 4 files. |
| 5 | `d46e5c7` | 5. Tickets | Search by event context and numeric price comparison. 69 lines in 4 files. |
| 6 | `58ab1e3` | 6. Deletion and integration | Confirmed deletion, conflict recovery and opt-in linked CRUD with child-first cleanup. 83 lines in 2 production files. F2 resolved below. |
| 7 | `aef27f8` | F1 | Pristine edit reload and dirty draft regression coverage. 5 lines in 1 production file. |
| 8 | `fae097f` | F2 | Record-specific deletion feedback and navigation regression coverage. 8 lines in 1 production file. |
| 9 | `df40ba4` | F3 | Scoped form spacing and scroll margins when the Auth emulator warning is present. 5 lines in 1 production file. |

All increments fit the budgets. Shared resource registration and reuse of the mutation helper reduce repeated route and view changes. Keeping the operation in ReadView allows a transient claims refresh to unmount the confirmation without losing the pending result. No dependency or backend contract changes.

## Findings

| ID | Severity | Location | Finding | Rule | Required change |
| --- | --- | --- | --- | --- | --- |
| None | | | | | |

## Previous findings

- F1 (major, R1, R10, TEST-1) fixed in `aef27f8`. CatalogFormView clears a pristine draft and baseline together when a reload begins. The mounted CatalogForms tests resolve the stale GET before PATCH, verify that old values cannot be edited during refetch, then check the saved value, unchanged submission and next PATCH body. A separate test preserves a dirty draft and its baseline. Both passed.
- F2 (major, R10, R11, TEST-1) fixed in `fae097f`. ReadView matches both resource and ID before showing pending deletion. The mounted ReadView test renders another detail before DELETE completes, verifies no transferred status or second delete action, then confirms one DELETE, no redirect and restored controls after refetch. It passed.
- F3 (major, R6, Task Testing round 1) fixed in `df40ba4`. Verified the compiled CSS targets only catalog form sections and action buttons when the warning is a direct child of body. The additional 4rem allows scrolling past the fixed warning without hiding it. Reviewed the existing Chromium log for all three entities in both themes at 360 and 1280 CSS pixels. All 12 checks recorded full clearance and successful Save and Cancel center clicks, including the failing dark event edit. This evidence depends on the current Firebase warning class and placement. Repeat E4 during Task Testing.

## Tech debt

- No new placeholders or TODOs requiring a debt entry.
- No findings accepted as debt.

## Decision

Approved. Continue with task-testing round 2 after the student commits this review.
