---
task: realtime-updates
artifact: critique
round: 2
plan_version: 2
verdict: approved
---

# Task 13 plan critique, round 2

Reviewed plan v2 at `e1cac20` on the clean `realtime-updates` branch against the original request, confirmed scope v1, round 1 findings, project documents, Task 12 results and current source and tests. This review did not run tests or access Firebase.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every scope requirement is covered | Pass | T1–T2 cover atomic publication and access (R1–R2). T3–T4 exercise session ownership, refresh, lists and forms (R3–R7). T5–T6 require mounted integration, separate browser sessions and handoff evidence (R8). |
| One logical increment at a time and existing behavior preserved | Pass | Express publication works before subscription. Local writes exercise selective refresh and consumer protections before live delivery. Artists and Tickets retain cursor paging. Events retain complete reads and client sorting. |
| Increment budget | Pass | My estimates are 50–80 changed production lines in 3 files for publication, 180–260 in 6 for readers and forms, and 220–300 in 5 for listener coordination and integration. Each uses existing dependencies. |
| Essential tests and commands | Pass | Existing router, transaction, rules, mounted view and emulator entry points match the inventory. The plan includes regression and build commands, isolated demo runs and the offline seed test. TEST-1 separates mocked, emulator and browser evidence. |
| Concision | Pass | 133 lines. Snippets cover only the rule and version ordering. |
| Standards | Pass | API-1 preserves statuses and bodies. DATA-1 keeps parent and deletion checks. SEC-1 retains server authorization and restricts direct access. JS-1 fits the existing modules. GIT-1 leaves Git writes to the student. |
| Architecture | Pass | The existing Admin transaction can return an exact counter. The fixed document listener shares the Auth app. Both Pinia loaders still use authenticated Express reads. |
| No over-engineering | Pass | One document, one subscription and per-resource revisions avoid a second catalog cache, polling and additional infrastructure. |
| Placeholders | Pass | None planned. The report will record operational limits and manual publication steps. |
| Snippets correct and secure | Pass | The exact authenticated get exception leaves list and write access denied. Ordered acknowledgements cover queued advances without suppressing a later counter. |
| Risks identified | Pass | Startup races, reconnect, failed reads, stale sessions and cursors, contention, read costs and out-of-band writes have explicit handling or documented limits. |

## Required changes

None. All round 1 findings are resolved in the revised plan.

| ID | Resolution and evidence |
| --- | --- |
| C1 | Steps 2.3 and 3.6 separate dispatch from read completion. Each reader gets one cancellable retry and explicit recovery after exhaustion. T3 checks a failed GET followed by an equal snapshot and acknowledgement. T4 covers cancellation and manual recovery, including the detail path where ReadView currently restricts Retry to lists. |
| C2 | Step 2 changes the Dashboard test that currently counts four calls and aborts the pending Events read after an Artist write. It now requires two calls and keeps that read until the Event write. Both composables and mounted consumers change together. Step 3 installs offline App stubs when subscription begins. |
| C3 | Step 2 guards the fieldset and save handler against an unresolved revision after pending clears. T4 extends the reopened-edit and PATCH baseline cases. The picker change covers the existing empty-label branch that hides unavailable selections, with tests for search, dirty inputs and both empty and nonempty choices. |

## Suggestions

- In T5, associate the baseline assertion with the current App mount. ReadIntegration unmounts an earlier app and creates a second Pinia instance before exercising the catalog.

## Decision

Approved for development. The student performs the critique commit. Implementation and test results remain to be verified in their respective phases.

Next: task-development
