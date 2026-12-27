---
task: dashboard-event-sorting
artifact: critique
round: 1
plan_version: 1
verdict: approved
---

# Plan critique: dashboard-event-sorting, round 1

Independent review of confirmed scope v1 at aa65f0b and plan v1 at 1726b76 on dashboard-event-sorting. The tree was clean before review. No previous critique or implementation was present for this task.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every requirement in scope.md is covered | pass | Step 1 and T1 cover R3 and the preview in R4. Step 2 and T2-T4 cover R1-R6. Step 3 and T5-T7 cover R7-R9. T7-T8 preserve R10. Both views have theme and narrow-screen checks for R11. |
| One logical increment; existing behavior keeps working | pass | Three separately testable commits in roadmap order. The calculations can ship alone, the dashboard works before sorting, and the selector affects only Events lists. |
| Within the increment budget (files, lines, dependencies) | pass | Independent estimates for production churn are 30-50 lines in one helper, 155-235 across the view, router and shell, then 80-130 across the sorting helper, store and list. Zero new dependencies. |
| Testable: essential tests mapped to requirements, commands given | pass | Vitest, offline T12, build and emulator commands match existing entry points. api/integration/read-ui.js enables the CRUD branch in ReadIntegration.test.js. The seed browse path remains separate. |
| Concise: under about 200 lines, snippets only for critical parts | pass | Short examples show derivation, reader use and comparison. |
| Follows docs/standards/ (rule IDs) | pass | JS-1 modules, TEST-1 layered failure and success checks, GIT-1 single branch. SEC-1, API-1 and DATA-1 retain server enforcement, safe responses and relationship checks. |
| Consistent with docs/ARCHITECTURE.md | pass | api/src/read-records.js uses complete snapshots and validates calendar dates and types. web/src/api.js supports all three paths. router.js accepts named protected returns and App.vue keys protected views by generation. |
| No over-engineering | pass | Three existing readers and one session preference suffice. No new cache, endpoint or configurable secondary key. |
| Placeholders recorded, with what removes them | pass | None introduced. Existing cloud configuration and legacy label debt stay separate. |
| Snippets correct and secure | pass | useRead.js accepts the retry getter and initializes synchronously. stores/catalog.js validates lists and invalidates on success. Filter and spread produce separate arrays. The direction applies only to the primary comparison. |
| Risks identified | pass | Independent snapshots, repeated reads, midnight rollover and Windows tooling are documented. The generation watcher is distinct from the role-loss reset, which matters for keeping same-account selection. |

## Required changes

| ID | Plan section | Problem | Required change |
| --- | --- | --- | --- |
| None | All | No blocking findings | None |

## Suggestions

- S1 (low, optional, T7). The two existing fixtures in api/integration/read-fixtures.js are dated 2027-01-01 and 2028-02-29. Derive their expected past and upcoming counts from a captured local day or control the dashboard reference day in the mounted test so the assertions survive those dates. The temporary 2096 event already provides a separate preview navigation target.

## Decision

Approved in round 1. No required changes, waivers or pending resolutions. This is a static plan review. Implementation and test execution remain ahead.

Next: task-development
