---
task: read-functionality
artifact: review
round: 1
plan_version: 1
reviewed_commit: 4308cb0
verdict: approved
---

# Code review: read-functionality, round 1

## Reviewed

- `git diff main...4308cb0` covers 20 files, +1126 / -0 lines. The task branch was clean at review start. The development log is complete. Checked the six commits, confirmed scope, approved plan, architecture and all six standards. The diff passed the whitespace check.
- Node 22.24.0. The web production build passed. API tests passed 18/18 with both `node --test` and `npm --prefix api test`. Vitest from `web/` passed 21 tests and skipped the opt-in integration test. Total offline results were 39 passed and 0 failed. Neither package defines lint.
- Initial npm build and API invocations exited before producing runner output. Both passed with the npm CLI and an explicit Windows cmd.exe script shell. The earlier 17/18 API result in the development log did not recur. Its cause remains unknown.
- Reviewed the T3 and T7 fixtures, T4 rules coverage and the reported T8 browser results separately. Emulator and browser checks were not rerun in this review.

## Increments

| Increment | Commit | Plan step or finding | Notes |
| --- | --- | --- | --- |
| 4.a | `281f54e` | 1-3, API and verification | 124 production lines in 3 files. Fixed routes validate decoded IDs, separate malformed paths from storage failures and bound the read with one timer. Only the handler responds. Projection excludes private fields. Batched lookups check both relationship levels while preserving order and duplicates. |
| 4.b | `2f7c8fa` | 4-5, views and verification | 164 production lines in 5 files. Named links preserve raw IDs and fetch encodes once. Watcher cleanup guards late successes and failures. Both proxies preserve the API path boundary. See F1. |

Both increments fit the budget with no added dependencies. The descriptive commit subjects differ from the planned examples but preserve the split and order (GIT-1). The occupied default port justifies the documented PORT override. Vite retains loopback and defaults to 3000. API validation remains unchanged.

The HTTP and UI contracts agree on public fields and error states (API-1, DATA-1). The synthetic emulator guard, unchanged denial rules and escaped text fit this local scope. SEC-1 identity and ownership checks remain necessary before private data is used. No credentials, debug leftovers, unused files or unnecessary abstractions were found. Names and module boundaries follow JS-1.

T1-T8 cover R1-R8 across offline, integration and manual checks (TEST-1). Fixtures check empty collections, track successful creates, verify targeted deletion in reverse dependency order and release resources even on callback failure. The UI child runs with a timeout and explicit opt-in.

## Findings

| ID | Severity | Location | Finding | Rule | Required change |
| --- | --- | --- | --- | --- | --- |
| F1 | minor | `web/src/views/ReadView.vue:29,52,60` | An ID of three spaces passes validation and resolves to `/artists/%20%20%20`. Relationship links render only whitespace for such IDs. A blank artist or event name also leaves the list link without a visible or accessible label when its ID is whitespace. | R5 | Give whitespace-only labels a readable fallback such as the percent-encoded ID. Preserve the raw route parameter. Test the link text and destination for a blank name and a whitespace-only reference. |

## Previous findings

First round. No previous findings.

## Tech debt

- Every placeholder has a TODO and a matching tech-debt row. No placeholders were introduced.
- Accepted as debt in this review: F1.

## Decision

Approved. F1 affects an unusual valid label and is nonblocking. No blocker or major finding remains.

Next: task-testing
