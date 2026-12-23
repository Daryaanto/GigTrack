---
task: firestore-setup
artifact: test-report
round: 1
tested_commit: 93a79c4
verdict: pass
---

# Test report: firestore-setup, round 1

## Environment

- Windows NT 10.0.26300, Node 22.24.0, npm 10.9.0, OpenJDK 24. Firebase CLI 14.14.0 and Firestore emulator 1.19.8 per the development log.
- Clean branch `firestore-setup`. Round 1 approved `31c321e`. Comparing that commit with HEAD outside `work/` produced no diff.
- Disposable `demo-gigtrack` on `127.0.0.1:8080` only. No live storage, credentials or cloud IAM checks. The coordinating session ran the installs, browser checks and emulator launch on this revision.

## Automated tests

- `npm --prefix api ci --no-audit --no-fund` installed 305 packages. The equivalent web install added 135. Both succeeded with transitive deprecation warnings for uuid and whatwg-encoding.
- `npm --prefix api test` passed 13 offline and 2 HTTP tests, 0 failed, 0 skipped.
- `npm --prefix web test` ran Vitest with 6 passed, 0 failed, 0 skipped. `npm --prefix web run build` succeeded. Neither package defines lint.
- `firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "npm --prefix api run check:firestore && npm --prefix api run test:rules"` passed the Admin read and 21 rules tests including the parent, 0 failures. The CLI exited 0 and stopped the emulator.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 | yes | Pass. Exact example accepted, 15 invalid settings rejected, both CLI override markers withheld. |
| T2 | yes | Pass. E1 and E2 verified stopped and working targets. |
| T3 | yes | Pass. E3 checked ignore behavior, tracked files and output. |
| T4 | yes | Pass. Port configuration, health, request logging and 404 tests passed without Firebase settings. |
| T5 | yes | Pass. Routing, theme isolation and build passed. |
| T6 | yes | Pass. E4 through E6 covered exact denials, unavailable storage and assertion controls. |
| T7 | yes | Pass. E2 and E4 shared one emulator run. |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 | T2, E2 | pass |
| R2 | T1, E1, E5 | pass |
| R3 | T1, T3, E3, E7 | pass |
| R4 | T4, T5, E7, E8 | pass |
| R5 | T6, E4 | pass |
| R6 | T6, T7, E2, E4, E5, E6 | pass |

## Exploratory checks

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Run the Admin script without target settings, then run `check:firestore` with the example and emulator stopped. | Reject missing settings and bound the read to 10 seconds plus startup. | Both exited 1. The first requested the local emulator. The second printed `Local Firestore check timed out` after 10.93 s including npm. | pass |
| E2 | Inspect the Admin path and run it against fresh Firestore. | One missing-document read, no writes, success after cleanup. | The script calls get once on a random connectionChecks ID, requires exists to be false and awaits close. The run reported success. | pass |
| E3 | Compare local settings with the tracked example, check Git exclusions and inspect logs, staged changes and web assets. | Only demo settings tracked, local files ignored, no credentials exposed. | Files matched byte for byte. The example had only the two demo settings and check-ignore returned 1 for it. Local settings, four credential samples and both debug logs were ignored. No staged changes, web source changes, sensitive output or Firebase configuration in the bundle were found. | pass |
| E4 | Load root firebase.json and firestore.rules. Test anonymous and signed-in clients at checks and checks/parent/children. | Each get, list, create, update and delete returns permission-denied. | All 20 returned the exact code. The suite used server reads and bypassed rules only for fixture setup and cleanup. | pass |
| E5 | Run test:rules with an invalid project override and separately with Firestore stopped. | Reject the override safely and fail within 60 seconds plus startup on outage. | Both exited 1. The invalid value stayed hidden. Loopback connection refusals ended in the rules timeout after 61.28 s including npm. | pass |
| E6 | Run the suite's denied helper in memory with three promise doubles. | Accept only permission-denied. | Exact denial passed. Resolution and unavailable each raised ERR_ASSERTION. | pass |
| E7 | Start the API without Firebase on loopback port 37182. Request health with dummy query and authorization markers and request /missing. Try an invalid PORT separately. | Constant health JSON, 404, sanitized logs and rejected invalid port. | HTTP 200 application/json with `{"ok":true}`, then 404. Two JSON records contained no markers. Invalid port exited 1 with the range diagnostic. Server stopped. | pass |
| E8 | Exercise Home, About, theme, history and missing-route recovery in headless Edge 159 on Vite dev and production preview. | Theme survives navigation and resets on reload. History and recovery work without API calls. | Both runs passed. Back and Forward worked, reload restored light mode, /missing preserved its URL and Home recovered. No page errors or XHR/fetch requests. Browser and servers closed. | pass |

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| None | | | |

## Known issues to record

| Description | Severity |
| --- | --- |
| Transitive uuid 8/9 and whatwg-encoding deprecation warnings during installation. | Low |

## Decision

Pass. Next: task-gitops
