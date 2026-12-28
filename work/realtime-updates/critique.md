---
task: realtime-updates
artifact: critique
round: 1
plan_version: 1
verdict: changes-requested
---

# Task 13 plan critique, round 1

Reviewed committed plan v1 at `d585b49` on `realtime-updates` against confirmed scope v1, the student's request, the repository standards, and the Task 12 implementation and test report. This was a source review.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Scope coverage | Fail | The proposed refresh recovery can miss changes after an Express read fails. The edit and selector transitions need clarification. See C1 and C3. |
| Independently testable increments and existing behavior | Fail | Step 2 activates behavior whose regression fixes and test updates are assigned to Step 3. See C2. |
| Production lines, files, and dependencies | Recheck | I estimate 55–80 changed lines in 3 files for Step 1, 240–330 in 7 for Step 2, and 85–140 in 4 for Step 3 as written. The installed Firebase SDKs cover the runtime needs. Re-estimate each increment after moving the consumer changes and adding recovery. |
| Essential tests and commands | Fail | Named suites and disposable emulator commands cover the main paths. Add the failure and form cases in C1 and C3, and assign each affected regression to the increment that changes its behavior. |
| Concision and snippets | Pass | 116 lines, with focused rules and counter snippets. |
| Standards and architecture | Pass | API-1 preserves HTTP status and bodies, DATA-1 keeps the existing relationship checks and transaction, and SEC-1 limits browser Firestore access to an authenticated document listener. GIT-1 and separate emulator and browser evidence remain in the plan. |
| Complexity and placeholders | Pass | The existing Vue, Pinia, Express, and Firebase components cover the work. No new service, alternate operating mode, migration, or placeholder is needed. |
| Risks | Fail | The plan identifies startup, session, pagination, and shared-document contention risks. It still needs to address failed snapshot-triggered reads. |

## Required changes

| ID | Plan section | Problem | Required change |
| --- | --- | --- | --- |
| C1 | Step 2.4–2.6, Step 3, T3–T4 | `flush` marks a version covered before the Express read completes. If Firestore delivers a missed version just as connectivity returns and Express is still unavailable, the read can fail. The next authoritative snapshot carrying the same version is ignored, and the current `ReadView.vue` offers no retry for detail GET failures. An active view can miss the change until a later mutation or navigation. | Describe how a failed background read stays eligible for a bounded or event-driven retry of the affected view. Keep snapshot and write acknowledgement deduplication, and avoid polling, retry loops, and retries of obsolete requests. Verify an advance followed by a failed GET, then recovery with the same counter and no intervening mutation. R3, R7, TEST-1. |
| C2 | Files, Steps 2–3, increment budget | Step 2 makes local and remote invalidation resource-specific. The existing successful-write scenario in `DashboardView.test.js` expects one write and three GETs. Its update is assigned to Step 3, so Step 2 as listed fails the required full regression run. Step 2 also enables remote refresh while `useRead.js` still publishes loading for every revision. In `CatalogFormView.vue` this clears the draft when the stored fields match the baseline, unmounting a relationship picker and losing an in-progress search even when the editor stays on the same route. | Put each changed regression assertion and the necessary offline listener stubs in the increment that first changes its behavior. Sequence consumer safeguards before or with activation of live revisions. Give every increment its own check through an existing entry point and keep it buildable and regression-clean. Recount production files and changed lines after the split. R4, R5, TEST-1, and the `AGENTS.md` increment limits. |
| C3 | Step 3.2–3.3, T4 | A retained pristine editor could become writable with its old baseline once an earlier write finishes and the replacement GET is still pending. The existing reopened-edit case in `CatalogForms.test.js` verifies that the editor cannot submit during that gap. Also, the unavailable-option branch in `RelationshipPicker.vue` only renders when there are available labels. When the last parent is deleted, it switches to the empty branch and hides the invalid selection. | Specify how the editor stays mounted, keeps its draft, and retains the existing save guard until the post-write refresh settles. Cover a deleted last available parent as well as a deleted choice among remaining options. Keep selected IDs and search text and give clear unavailable-choice feedback. Update the file inventory for any picker changes and place the tests alongside the behavior. R3, R5, TEST-1. |

## Suggestions

- Assert distinct acknowledged versions within each collection in T1. Different collections may legitimately return the same counter value.
- In T5, settle the reader's initial snapshot and GET before the separate administrator mutates the record. Check the subsequent Express GET and DOM change without navigation. The same mounted test file is also called by `seed browse`, whose child process has no Admin mutation fixture.

## Decision

Changes requested. Revise the plan before development. Git writes remain with the student.

Next: task-planning
