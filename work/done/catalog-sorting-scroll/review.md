---
task: catalog-sorting-scroll
artifact: review
round: 1
plan_version: 1
reviewed_commit: 7e310a5
verdict: approved
---

# Code review: catalog-sorting-scroll, round 1

## Reviewed

- `git diff main...7e310a5` covered 42 files, +1890 / -203 lines. The task branch was clean at review start. `git diff --check main...HEAD` passed.
- Checked the branch history, confirmed scope v1, approved plan v1, critique, completed development log, debt register, architecture and all six standards. All six steps fit the increment limits. No dependency, configuration, authorization, listener or rules changes.
- Ran the package commands directly under Node 22.18 on Windows. In `api`, `node --test --test-concurrency=2` passed 101, failed 0 and skipped offline T12. In `web`, `node node_modules/vitest/vitest.mjs run` passed 341, failed 0 and skipped the mounted integration test. `node node_modules/vite/bin/vite.js build` passed with 1,655 modules. No lint command is configured.
- The development log records separate emulator results. This review used isolated migration doubles and did not verify historical cloud work, run maintenance commands or rerun emulator or browser scenarios. The testing phase still needs to record independent integration and two-session browser evidence, including scroll behavior, keyboard use and both themes at both widths.

## Increments

| Increment | Commit | Plan step or finding | Notes |
| --- | --- | --- | --- |
| 1 | `62de5b6` | 1. Migration and seeds | Verified the sibling SHA-256 against the plan. Only failure handling, cleanup and the final newline differ. Fixtures check field presence including null, stale preconditions, partial batches and reruns. Both seed paths omit only stored top-level creation metadata from comparison. |
| 2 | `c67cb35` | 2. Immutable timestamps | POST resolves the timestamp once after commit and retains the transaction projection and version. PATCH preserves metadata. Tests cover invalid input, precision, failed resolution, retries and relationship checks. |
| 3 | `3f5c2ed` | 3. Global pagination | Canonical typed cursors bind order and resource. Client errors and invalid visible stored values follow separate 400 and 500 paths. Tests include empty names, deleted anchors, ties, six traversals and visible-only joins. |
| 4 | `0c94e70` | 4. Paged controls | Independent selections reset on identity change. The captured order participates in cancellation and distinguishes a sort change from a simultaneous revision. Full reads stay independent. |
| 5 | `e1380b3` | 5. Live range replacement | Rebuilds retain mounted rows and publish only complete current results. Tests exercise supersession, duplicate IDs, cursor cycles, two second-page failures, manual recovery and fresh continuation. |
| 6 | `5307e4f` | 6. Progressive Events | Full ordering precedes slicing. Tests cover unavailable timestamps, explicit priorities, focus, repeated resets, shrinkage and stale observer callbacks. Criteria changes and reveals stay local. |

## Findings

| ID | Severity | Location | Finding | Rule | Required change |
| --- | --- | --- | --- | --- | --- |
| None | | | | | |

## Previous findings

First review round.

## Tech debt

- Every placeholder has a tracked TODO and debt entry. No new placeholders were found.
- No findings accepted as debt.

## Decision

Approved. Next phase is `task-testing`. The student owns Git commits.
