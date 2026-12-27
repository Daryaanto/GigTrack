---
task: advanced-sorting
artifact: review
round: 1
plan_version: 2
reviewed_commit: 8253a80
verdict: changes-requested
---

# Advanced sorting code review, round 1

## Reviewed

- `git diff main...8253a80` covers 14 files, with 706 insertions and 93 deletions. The branch and working tree met the review preconditions, and the diff passed Git's whitespace check.
- Compared Git blob hashes for all eight changed source and test files against the isolated test copy. All matched. The test copy used installed dependencies and no active local environment files. The test and build processes cleared inherited Firebase, Firestore, Google, GigTrack and Vite settings.
- Production build passed with 74 modules using `node node_modules/vite/bin/vite.js build`. The frontend regression run using `node node_modules/vitest/vitest.mjs run --maxWorkers=2` passed 241 tests and skipped the opt-in mounted emulator test.
- The API regression run using `node --test --test-concurrency=1` passed 81 tests and skipped the opt-in offline seed test.
- GigTrack configures no lint command. The dev log records separate passing offline seed and mounted emulator checks. This review did not rerun those opt-in suites or the real-browser checks.

## Increments

| Increment | Commit | Plan step | Notes |
| --- | --- | --- | --- |
| 1 | `ee36481` | Comparison and validation | Preserves all single-option behavior through the temporary adapter. Tests verify independent directions, ties through every priority, raw ID order and source identity. |
| 2 | `6bd5ed3` | Pinia and Events controls | Removes the temporary adapter and ties the native editor and computed order to one validated preference. Reviewed detachment, invalid updates, auth generation reset, same-account refresh, focused actions, request behavior and Dashboard isolation. The integration cleanup has finding F1. |

## Findings

| ID | Severity | Location | Finding | Rule | Required change |
| --- | --- | --- | --- | --- | --- |
| F1 | Major | `web/test/ReadIntegration.test.js:92`, `:228`, `:279` | The request interceptor stops tracking POSTs during the advanced scenario. The dedicated Set gets the ID only after `catalog.create` returns client-validated success. If a committed 201 response includes an ID and an invalid event projection, the client rejects it and the test fails before registering the new document for cleanup. The parent fixture helper only knows its own fixture references. A failed Admin restoration also stops cleanup before deletion attempts. | TEST-1, T4, critique C1 | Register each advanced Event ID from the cloned 201 response before browser validation, retain the separate linked CRUD tracker, and ensure the cleanup handles recovery of Admin authorization and surfaces failures for all tracked IDs. |

## Tech debt

- No implementation placeholders remain. The temporary compatibility adapter was removed in the second increment. The pagination dependency is documented in the plan and technical debt artifact.
- No review findings accepted as debt.

## Decision

Changes requested. Return F1 to task-development before task-testing.
