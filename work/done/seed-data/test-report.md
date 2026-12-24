---
task: seed-data
artifact: test-report
round: 1
tested_commit: 57fc83b
verdict: pass
---

# Test report: seed-data, round 1

## Environment

- Windows NT 10.0.26300, Node 22.18.0, npm 10.9.3, OpenJDK 24, Firebase CLI 14.14.0 and Firestore emulator 1.19.8.
- Clean branch `seed-data`. Review approved at `bbe5cf1`. The diff from that commit to HEAD outside `work/` was empty.
- Five separate `firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack` runs used synthetic data on 127.0.0.1:8080. Temporary directories held unchanged config and rules copies and local logs. No imports, exports, resets or cloud database access.
- A running Vite instance locked Rolldown during the first web install. Restored dependencies and waited for the user's sessions to stop before retrying. The sandboxed emulator exited at startup. The approved local rerun succeeded. All reported integration results come from fresh sessions.

## Automated tests

| Command or suite | Result |
| --- | --- |
| `npm --prefix api ci` and `npm --prefix web ci` with `--offline --no-audit --no-fund` | Passed, 306 and 135 packages respectively |
| `npm --prefix api test` | 39 passed, 0 failed, 1 gated offline check skipped |
| `npm exec -- vitest run` from web | 21 passed, 0 failed, 1 gated live UI check skipped |
| `npm --prefix web run build` | Passed, 35 modules transformed |
| `GIGTRACK_SEED_OFFLINE=1` with `node --test api/test/seed.test.js` | 9 passed, 0 failed, 0 skipped, including 8 repeated tests |
| Emulator regression, API npm scripts `check:firestore` and `test:rules` | Admin read succeeded. Rules 21 passed, 0 failed, 0 skipped including 20 access denials |
| Same session, `node --test api/integration/read-api.js` and `node api/integration/read-ui.js` | HTTP 1 passed and mounted Vue 1 passed, 0 failed, 0 skipped |
| `node api/integration/seed.js` with full, recovery and browse separately | 3 scenarios passed, 0 failed, 0 skipped. Browse required a passing mounted Vue test |

No lint script is configured. Manual checks included source inspection and `git diff --check bb9e165`.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 | yes, seed-data.test.js | pass, defaults, overrides, parent combinations and limits |
| T2 | yes, seed-data.test.js | pass, malformed arguments, calendar dates and missing parents |
| T3 | yes, seed-data.test.js | pass, shifted clocks, Honolulu and Tokyo, separate IDs and UTC boundaries |
| T4 | yes, seed-data.test.js | pass, complete chains, exact fields, diversity and rejected mutations |
| T5 | yes, seed.test.js | pass, startup isolation, pre-open validation and safe target rejection |
| T6 | yes, seed.test.js | pass, chunk boundaries, ordering, failed reads and late conflicts |
| T7 | yes, seed.test.js | pass, race, interrupted commit, lost acknowledgement, cleanup and deadlines |
| T8 | yes, full | pass, empty run then 100/300/500/100 creates. All 1,000 bodies matched and a repeat skipped all with unchanged timestamps |
| T9 | yes, full | pass, alternate date preserved originals and sentinel. Changed last ticket and invalid arguments left snapshots intact |
| T10 | yes, recovery | pass, 900 persisted, retry added 100 and skipped 900, next run wrote zero. Concurrent winner survived |
| T11 | yes, browse | pass, 4 artists, 8 events, 16 tickets, 31 HTTP 200 JSON comparisons and mounted ticket-to-event-to-artist navigation |
| T12 | yes, seed.test.js | pass, default and empty requests failed safely within each 20-second child limit with zero confirmed writes |
| T13 | yes, existing suites | pass, clean installs, build, offline suites, Admin, rules, HTTP and Vue |
| T14 | yes, manual | pass, E6 and E7 |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 | T5, T8, E6 | pass |
| R2 | T1, T8, T11, E3 | pass |
| R3 | T2, T4, T5, T9, E1 | pass |
| R4 | T3, T4, T8, E4 | pass |
| R5 | T4, T8 | pass |
| R6 | T4, T11 | pass |
| R7 | T5, T7, T12, E2, E5 | pass |
| R8 | T6, T8 | pass |
| R9 | T3, T6, T7, T8, T9, T10, E4 | pass |
| R10 | T7, T10 | pass |
| R11 | T5, T7–T12, E1–E4 | pass |
| R12 | T11, T13 | pass |
| R13 | T13, T14, E7 | pass |
| R14 | T14, E6 | pass |

## Exploratory checks

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Run npm seed for 1 artist, 2 events and 0 tickets dated 2100-02-29 | Reject the non-leap century before generation | Exit 1 at arguments, zero generated and written | pass |
| E2 | Try 2000-02-29 without target settings, then use demo-gigtrack with localhost:8080 | Accept the valid date and reject both targets | Both exited 1 at target with a null target and zero writes | pass |
| E3 | Run npm seed with 1 artist, 3 events, 0 tickets, seed 0 and 2000-02-29 | Three concerts and no ticket batch | Success, 4 confirmed writes in batches of 1 and 3, zero festivals | pass |
| E4 | Repeat E3 with date first and decimal values 01, 03, 00 and 00 | Same dataset, no new writes | Success, skipped 1 artist and 3 events, zero batches | pass |
| E5 | Run Admin and rules scripts separately with correct local settings while offline | Both exit nonzero | Admin timed out and rules failed after about 61 seconds, both exit 1 as expected | pass |
| E6 | Compare scope v2, plan v1, critique, development log, review, commit stats and changed paths | Approved records, traceable choices and bounded increments | Critique approved at d1f0559 and review recorded at 57fc83b. 322b4a6 added 156 production and 182 test lines. 5c84f21 added 139 production and 441 test lines. Three production files each, only development Faker 9.9.0 added. No changes to startup, web or rules, no local settings or credential findings | pass |
| E7 | Inspect listeners before and after each disposable run, temporary files and Git status | Free ports and clean workspace before reporting | Ports 8080, 4400, 4500 and 9150 free after shutdown, temporary directories removed and status clean | pass |

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| None | | | |

## Known issues to record

| Description | Severity |
| --- | --- |
| Existing uuid and whatwg-encoding deprecation warnings during installation | Low |

## Decision

Pass. All planned checks and acceptance criteria passed. Testing stops here for the student's manual commit. GitOps and documentation updates remain outside this phase.
