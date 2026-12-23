---
task: read-functionality
artifact: test-report
round: 1
tested_commit: c9654cb
verdict: pass
---

# Test report: read-functionality, round 1

## Environment

- Windows NT 10.0.26300, Node 22.24.0, npm 10.9.0, OpenJDK 24, Firebase CLI 14.14.0, headless Edge.
- Review approved at `4308cb0`. The diff to `c9654cb` outside `work/` was empty. Tested a fresh, hash-checked copy of tracked files to avoid locked native dependencies. Existing services occupied ports 3000 and 5173. Express used an ephemeral loopback port shared with both Vite proxies through `PORT`.
- Only synthetic local data on `demo-gigtrack` at `127.0.0.1:8080`. The CLI used the tracked rules and the example emulator settings. No cloud credentials required.

## Automated tests

- `npm --prefix api ci` and `npm --prefix web ci` passed (305 and 135 packages). `npm --prefix web run build` passed. Neither package defines lint.
- `npm --prefix api test` passed 18/18. `npm --prefix web test` ran Vitest with 21 passed and 1 opt-in skip. Offline total 39 passed, 0 failed, 1 skipped.
- Firebase `emulators:exec` ran the Admin smoke check, rules, `node --test api/integration/read-api.js` and `node api/integration/read-ui.js` serially. Admin read succeeded, all 20 denials passed (21 TAP tests including the parent), 1 HTTP integration test and 1 opt-in UI test passed. No integration failures or skips.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 | yes, read-router.test.js | pass, fixed paths, decoding, invalid IDs and absence |
| T2 | yes, read-router.test.js | pass, absent or unsafe settings, storage errors, deadline, health and logging |
| T3 | yes, read-api.js and read-fixtures.js | pass, cold reads, exact public fields, relationship order and duplicates, invalid data, unaffected details and cleanup after deliberate failure |
| T4 | yes, API regression tests and firestore-rules.js | pass, config, guards, health, logs and 20 direct denials |
| T5 | yes, App.test.js | pass, navigation, fallback and theme |
| T6 | yes, ReadView.test.js | pass, six views, encoding, response states and stale requests |
| T7 | yes, read-ui.js and ReadIntegration.test.js | pass, real Express requests, list and relationship clicks, fixture teardown |
| T8 | yes, exploratory E1–E5 | pass, both Vite modes and unavailable storage |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 List projections and empty arrays | T1, T3, E3 | pass |
| R2 Details and JSON errors | T1, T3, E1, E3 | pass |
| R3 Valid and broken references | T3, T7 | pass |
| R4 Local guard, bounded errors and health | T2, T4, E1, E2 | pass |
| R5 Navigation and related details | T5–T7, E3, E4 | pass |
| R6 Express fetch states and stale response handling | T6, T7, E3, E5 | pass |
| R7 Shell, API and rules regressions | T2, T4, T5, E1, E2, E4 | pass |
| R8 Temporary records and targeted removal | T3, T7, E3 | pass |

## Exploratory checks

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Request /api/artists/bad%2Fid and /unknown | Invalid ID JSON and default 404 | 400 Invalid ID, 404 Cannot GET /unknown, one log per response | pass |
| E2 | With Firestore stopped, fetch artists and concurrent health, then run Admin and rules checks | Safe 500 within 12 s, immediate health, both CLI checks fail closed | Read failed JSON after 10.006 s, health 200 with ok true in 1.1 ms server time, both CLI checks exited nonzero | pass |
| E3 | In dev and preview, request artists and a missing event through Vite, open all lists and a missing artist | Empty arrays, 404 and matching UI states | Empty artists array, missing event 404, all three empty messages and Record not found | pass |
| E4 | Navigate in dark mode, go Back and Forward, reload, recover from /apiary, open About and toggle twice | History works, reload resets light, fallback stays in SPA | Events and Tickets restored, dark persisted until reload, Home and About rendered, About active and toggle returned to light | pass |
| E5 | Delay and abort the events request in both modes | Loading then a safe error | Loading… followed by Could not load events. | pass |

The first outage probe overlapped a separate local emulator run. Repeated the HTTP and Admin probes after shutdown. E2 reports the isolated results. Fixture suites verified removal of tracked documents and the browser started with empty lists. Test servers, browser and emulator stopped.

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| None | | | |

## Known issues to record

| Description | Severity |
| --- | --- |
| Review F1, TD-read-functionality-1. Whitespace-only IDs can leave links without readable labels. | minor |
| The earlier isolated 17/18 API result in development did not recur. Cause unknown. | unconfirmed |
| npm reported deprecated uuid and whatwg-encoding versions during installation. | low |

## Decision

Pass. All eight requirements verified.

Next: task-gitops
