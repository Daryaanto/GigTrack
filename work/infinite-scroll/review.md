---
task: infinite-scroll
artifact: review
round: 1
plan_version: 4
reviewed_commit: 9e722b0
verdict: changes-requested
---

# Code review for infinite-scroll, round 1

## Reviewed

- Clean branch `infinite-scroll` at `9e722b0`. The diff from `main...9e722b0` covers 44 files, +2438 / -61 lines. Git diff checks passed.
- Reviewed the Task 12 brief, scope, approved plan v4 and critique, development log, debt record, architecture, project standards and seven implementation increments.
- Node 22.18.0 with the Windows ICU 74.2 library configured. API `node --test --test-concurrency=1` passed 97, failed 0 and skipped 1. Web `node node_modules/vitest/vitest.mjs run --maxWorkers=2` passed 246, failed 0 and skipped 1. Web `node node_modules/vite/bin/vite.js build` passed. No lint command is configured.
- This review did not rerun emulators, browser checks or cloud operations. The 632-order unit test uses a query double. Live index inventory, migration and production readiness remain unverified.

## Increments

| Increment | Commit | Plan step or finding | Notes |
| --- | --- | --- | --- |
| A | `882fd2e` | Authenticated bounded reads | Canonical cursors bind collection and order. The reader checks relationships only for visible rows. |
| B1 | `0edfe4b` | Native dependency | Student-approved dependency-only budget exception covers the manifest and lockfile. |
| B2 | `97adff9` | Key generation and writes | Uses the approved bounded Chromium reference profile and derives keys from merged transaction data. |
| C | `d3201e4` | Event queries and indexes | Prefix bounds preserve type priority. The two streams each read at most one page plus lookahead. The generator provides 79 partition indexes and one preview index. |
| D | `a5460bc` | Seed, migration and persistence tests | Conditional writes and explicit apply guards conform. See F2 for persisted ordering coverage. |
| E | `f3e0902` | Dashboard | Event counts and preview share a transaction. See F1. |
| F | `44edea3` | Catalog loading | Shared observer and manual request path, stale guards and explicit retry conform. Mounted tests reuse ReadView. Existing relationship fixtures include 100 artists and 300 events. |

## Findings

| ID | Severity | Location | Finding | Rule | Required change |
| --- | --- | --- | --- | --- | --- |
| F1 | major | `api/src/dashboard.js:22` | A ready-mode preview can return an event whose artist is missing. The projection checks ID syntax only. The previous Dashboard and current detail reader reject the same event, so the preview can link to a failing detail. | DATA-1, R7 | Check the distinct artists referenced by the five projected rows in the same read-only transaction. Reject missing or malformed parents with the existing safe error. Add a dangling-parent regression test and keep the preview bounded. |
| F2 | major | `api/integration/pagination.js:70` | The seven persisted orders stop at three criteria. The suite also takes Unicode expectations from host Node via sortEvents, which diverges from the approved Chromium reference on the documented pair. The query double cannot verify native Firestore bounds for the full order. | TEST-1, R3, brief section 32 | Add a mixed-direction four-criterion traversal against the disposable emulator with ties spanning pages. Include browser-derived Unicode expectations and reversed ID ties so host collation cannot mask a mismatch. Assert the exact concatenated order and cursor progression. |

## Previous findings

First review round. F1 and F2 are open.

## Tech debt

- Every temporary placeholder is accounted for. TD-infinite-scroll-1 was resolved by the readiness gate.
- No review findings accepted as debt.

## Decision

Changes requested. Return to task-development for F1 and F2, then repeat independent review before task-testing.
