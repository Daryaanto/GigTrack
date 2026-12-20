---
task: environment-config
artifact: test-report
round: 1
tested_commit: a39a81b
verdict: pass
---

# Test report: environment-config, round 1

## Environment

- Windows 10.0.26300, Node.js v22.11.0, npm 8.19.4, PowerShell. Local files and loopback HTTP only. No credentials, storage service or Firebase required.
- Review approved at `3c11354`. The diff through `a39a81b` outside work/ was empty.
- Used a disposable copy of the API manifests, source, tests and example. npm required execution outside the sandbox after a path access error. Removed the copy after testing.

## Automated tests

- `npm.cmd --prefix api ci` installed 65 packages. `npm.cmd --prefix api test` passed 11 tests with 0 failed and 0 skipped.
- The API has no build or lint command. The web package is not present.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 | yes | Pass, 1 unit test covering absence, boundaries, leading zeros, invalid formats and range errors |
| T2 | yes | Pass, 5 process integration tests covering missing and empty files, exact example contents, file settings and process precedence |
| T3 | yes | Pass, 4 process integration tests covering invalid files and empty overrides in server and predev, exit 1, exact stderr and empty stdout |
| T4 | yes | Pass, 1 anonymous HTTP integration test on an ephemeral port |
| T5 | yes, manual | Pass, E1 through E6 below |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Default loopback listener | T1, T2, E1 | pass |
| R2 File and process overrides | T2, T3, E3, E4 | pass |
| R3 Reject invalid input before binding without echoing it | T1, T3, E5, E7 | pass |
| R4 Safe, trackable example and ignored local copy | T2, E2, E6 | pass |
| R5 Isolated configuration tests and public health regression | T1 through T4, E1 through E4 | pass |

## Exploratory checks

Ran `npm.cmd --prefix api start` and `npm.cmd --prefix api run dev` separately for each of E1 through E5. Checked sockets with Get-NetTCPConnection and anonymous GET /api/health with curl.exe. All eight successful launches returned HTTP 200, application/json and exactly `{"ok":true}`. Stopped each successful background process tree with taskkill and verified the test ports were free.

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Unset PORT, no file. Also request /missing | Loopback 3000, health OK, unknown path 404 | Both bound only to 127.0.0.1:3000 and returned 200 and 404 respectively | pass |
| E2 | Copy api/.env.example to api/.env | Loopback 3000, health OK | Both served health only on 127.0.0.1:3000 | pass |
| E3 | Write PORT=4101 to the file | Loopback 4101, health OK | Both served health only on 127.0.0.1:4101 | pass |
| E4 | Set process PORT to 4102 over file 4101 | Loopback 4102, health OK | Both served health only on 127.0.0.1:4102 | pass |
| E5 | Set process PORT to invalid-sentinel over file 4101 | Nonzero exit, fixed error, no input disclosure, watcher or listener | Both exited 1 with stderr `PORT must be an integer from 1 to 65535`. No sentinel appeared. Dev stopped at predev. No new Node process or test listener remained | pass |
| E6 | Run git check-ignore --no-index separately for api/.env and api/.env.example | Ignore only the local file | Local path printed with exit 0. Example produced no output and exit 1 | pass |
| E7 | Inspect app.js, config.js and server.js | Importing the app opens no socket. Invalid configuration cannot bind | Only server.js calls listen, guarded by a defined port and restricted to loopback | pass |

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| None | | | |

## Known issues to record

| Description | Severity |
| --- | --- |
| README and architecture still describe a fixed port. The plan schedules their refresh for the documentation phase. | Low |

## Decision

Pass. All five requirements verified.

Next: task-gitops
