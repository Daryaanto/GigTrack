---
task: infinite-scroll
artifact: review
round: 2
plan_version: 7
reviewed_commit: a03538a
verdict: approved
---

# Code review for infinite-scroll, round 2

## Reviewed

- Started on clean branch `infinite-scroll` with development marked done. `git diff main...a03538a` against Task 11 `eb14405` covers 23 files, +879 / -38 lines. The diff whitespace check passed.
- Reviewed section 40 of the brief under confirmed scope v3, plan v7, critique approval `b8cf6c8`, the development log, debt record, previous review, branch history, architecture, AGENTS.md and all six project standards.
- Node 22.18.0 ran `node --test --test-concurrency=1` in api with 85 passed, 0 failed and 1 skipped. In web, `node node_modules/vitest/vitest.mjs run --maxWorkers=2` had 249 passed, 0 failed and 1 skipped. `node node_modules/vite/bin/vite.js build` passed. No lint command is configured.
- An additional in-memory ticket query check passed. A dangling event on the lookahead row caused no parent lookup. Only the visible event and artist were fetched. Making the dangling row visible caused the read to reject.
- This review did not rerun emulators, Chromium, local provisioning or cloud operations. The development log records separate emulator results. R9 still requires Task Testing on the reviewed revision.

## Increments

| Increment | Commit | Plan step or finding | Notes |
| --- | --- | --- | --- |
| A | `882fd2e` | Authenticated reads | G2 retains the bounded query, canonical cursor and shared validators. |
| B1, B2 | `0edfe4b`, `97adff9` | Historical dependency and keys | G3 and G5 removed the ordering runtime and packages. |
| C, D | `d3201e4`, `a5460bc` | Historical queries, indexes and migration | G4, G2 and G3 removed these paths. The emulator traversal now covers both retained resources and deleted anchors. |
| E, F | `f3e0902`, `44edea3` | Dashboard and list loading | G1 restored the original Dashboard and limited automatic loading to Artists and Tickets. |
| Round 1 fixes | `ea9ec82`, `de5009c` | F1, F2 | Both former paths were subsequently removed. See the replacement checks below. |
| G1 | `cb1eda9` | Browser behavior | Observer and button share a guarded request. Failed appends preserve rows and wait for retry. Cleanup aborts requests and disconnects observers. Route, session and revision checks discard stale results. Forms keep full parent choices. |
| G4 | `eed5b4c` | Firebase configuration | Generator removed before its dependency. Baseline Firebase configuration and rules need no new indexes or deployment. |
| G2 | `c67bb85` | API reads | Authentication precedes pagination validation. Only Artists and Tickets accept pages. Bare arrays and details remain available. Collection-bound cursors resume after the last visible ID. Firestore limits the primary query to size plus one before projection. |
| G3 | `7ecac58` | Writes and seeds | Configuration, transactional writes and seed scripts match Task 11. No ordering key, migration or runtime switch remains. |
| G5 | `91ed38f` | Dependency cleanup | Exactly +2/-503 across the two approved API package files. Both match Task 11. |
| G6 | `550e6e4`, `a03538a` | Documentation and evidence | Active guidance describes pagination, independent full reads and scaling limits. Earlier operating instructions are explicitly superseded. |

## Findings

No new findings. No required code changes.

## Previous findings

- **F1, major, resolved (DATA-1, R7).** The former preview could link to an event with a missing artist. The fix at `ea9ec82` validated parents before returning the preview. G1 and G2 then restored the Task 11 Dashboard and removed the separate preview endpoint. Full Events reads check all referenced artists through `referencedRecords` and `project`. Missing or malformed parents fail the read safely. `api/integration/read-api.js` covers invalid relationships. The baseline Dashboard tests cover independent totals, local-day preview and selective retry.
- **F2, major, resolved under scope v3 (TEST-1, R3).** The former persisted traversal lacked four-field mixed ordering and independent Unicode expectations. `de5009c` added that check before G2 removed server-side Events sorting. The unchanged Task 11 comparator now runs on the complete Events array. Passing EventSort tests check mixed directions, four priorities, accent sensitivity and ascending raw ID ties. Mounted ReadView tests verify a single bare Events request and no pagination controls. Browser confirmation remains part of Task Testing.

## Tech debt

- All temporary placeholders are accounted for. G2 resolved TD-infinite-scroll-1. No finding was accepted as debt.
- Independent pages have no shared snapshot. Concurrent inserts before the cursor can require reopening the list. Related reads add to the primary ticket query cost. Events, Dashboard and selectors retain collection-sized reads.

## Decision

Approved for Task Testing. Student application verification remains required before GitOps.

Next: task-testing
