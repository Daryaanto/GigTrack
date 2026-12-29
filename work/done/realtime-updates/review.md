---
task: realtime-updates
artifact: review
round: 1
plan_version: 2
reviewed_commit: d881d31
verdict: approved
---

# Code review for realtime-updates, round 1

## Reviewed

- Review began on clean branch `realtime-updates` with development marked done. `git diff main...d881d31` covers 36 files, +1404 / -100 lines. The whitespace check passed.
- I checked the branch history, each implementation commit and the combined changes against the original request, confirmed scope v1, approved plan v2 and critique, development log, debt record, architecture, Task 12 behavior and all six project standards.
- I ran the regressions with Node 22.18.0 in a temporary copy of tracked API and web files, linking installed dependencies and using the web emulator example configuration.
- API `node --test --test-concurrency=1` had 85 passed, 0 failed and 1 opt-in skip. Web `node node_modules/vitest/vitest.mjs run --maxWorkers=2` had 270 passed, 0 failed and 1 opt-in skip. Web `node node_modules/vite/bin/vite.js build` passed with 81 modules. No lint command is configured.
- The development log records separate emulator runs. Clean installs, the full emulator matrix and isolated Chromium sessions remain for Step 4 in Task Testing. This review used no cloud resources.

## Increments

| Increment | Commit | Plan step or finding | Notes |
| --- | --- | --- | --- |
| 1 | `593c763` | 1. Atomic publication and rules | The transaction checks references before queuing writes and returns the successful attempt's version. The router preserves bodies and statuses. The authenticated get exception is confined to the versions document. Tests cover failed writes, concurrency, missing metadata and denied client operations. |
| 2 | `2740db5` | 2. Selective refresh and mounted views | Both readers reject superseded results and own their bounded retries. Paged traversals restart with new cursor and ID sets. Events keep sort controls during refresh. Editors guard submission and retain dirty drafts and PATCH baselines. The additional EventFields change is justified because the old type key discarded search text on remote type changes. |
| 3 | `f6c1d91` | 3. Listener and reconciliation | Auth generation and subscription ownership protect callbacks and cleanup. The startup deadline tracks early reads, and per-resource counters reconcile bursts and local acknowledgements in either order. The mounted integration observes the current subscription, distinct Admin mutation, authenticated GET and changed User DOM. |

All three increments fit the production file and line budgets and add no runtime dependencies. The shared document assumes monotonic counters. Out-of-band writes bypass publication, as documented in the debt record.

## Findings

No findings or required changes.

## Previous findings

This is the first code review round.

## Tech debt

- No implementation placeholders require a TODO or debt row.
- No findings accepted as debt.

## Decision

Approved for Task Testing. The student performs the review commit.

Next: task-testing
