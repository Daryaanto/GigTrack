---
task: request-logging
artifact: test-report
round: 1
tested_commit: 4a49dd2
verdict: fail
---

# Test report: request-logging, round 1

## Environment

- Node.js v22.11.0 on Windows 10.0.26300. Tests used loopback HTTP and temporary configuration files. No persistent storage, credentials or external services were needed.
- The review approved `6fbdb2b`. The diff from that commit to HEAD was empty outside `work/` on the clean `request-logging` branch.

## Automated tests

- From the repository root, `npm.cmd --prefix api ci` added 65 packages and audited 66 with zero vulnerabilities. `npm.cmd --prefix api test` passed 12 tests with 0 failures and 0 skips.
- From `api/`, `node --test test/request-logging.test.js` passed the single integration test covering T1-T4. A separate `node --test` run passed all 10 configuration and startup checks and both HTTP integration tests. Neither run had failures or skips.
- The user reran `npm.cmd --prefix api test` and saw 7 passes and 5 failures. With NO_COLOR unset, the coordinator reproduced the result from `api/` using `node --test` with FORCE_COLOR=1 (7 passed, 5 failed). FORCE_COLOR=0 restored 12 passes and 0 failures.
- The API has no build or lint command. The web package is absent.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 | yes | pass, three complete JSON lines in request order |
| T2 | yes | pass, exact fields, final statuses and finite nonnegative durations |
| T3 | yes | pass, all four markers absent from raw stdout |
| T4 | yes | pass, health JSON and both Express 404 messages |
| T5 | yes | pass, public health status, media type and body |
| T6 | yes | fail with FORCE_COLOR=1, five port output comparisons failed |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 One record per completed response | T1, E4 | pass |
| R2 Only method, path, status and durationMs | T2, E4 | pass |
| R3 Exclude query, headers and body | T3, E2, E4 | pass |
| R4 Preserve health, default 404 and port configuration | T4-T6, E1-E3, E5, F1 | fail with FORCE_COLOR=1 |

## Exploratory checks

Started the API in a background process from `api/` with the package start command's executable and arguments, `node --env-file-if-exists=.env src/server.js`. Set process PORT to 58176 and sent requests to 127.0.0.1.

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Anonymous GET /api/health | 200 JSON with only ok set to true | 200 application/json, `{"ok":true}` | pass |
| E2 | POST /missing?trace=qSentinel with Bearer aSentinel, cookie id=cSentinel and body bSentinel | Default HTML 404 and query-free log path | 404 text/html with `Cannot POST /missing`, logged /missing | pass |
| E3 | GET /another-missing | Default HTML 404 | 404 text/html with `Cannot GET /another-missing` | pass |
| E4 | Inspect raw stdout after E1-E3 | Three newline-terminated JSON records with only the four allowed fields and no markers | Three matching records with numeric statuses and finite positive durations. No sentinel appeared. | pass |
| E5 | Start another process with PORT=65536 | Reject startup with the documented diagnostic and empty stdout | Exit 1, empty stdout, stderr reported `PORT must be an integer from 1 to 65535` | pass |

Captured stdout for E1-E3 follows.

```jsonl
{"method":"GET","path":"/api/health","status":200,"durationMs":6.3827}
{"method":"POST","path":"/missing","status":404,"durationMs":2.096900000000005}
{"method":"GET","path":"/another-missing","status":404,"durationMs":0.9227000000000203}
```

Stopped the server and awaited process closure. The exploratory checks kept output in memory and left no temporary files or environment changes.

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| F1 | Five configuration tests compare ANSI-colored numeric output against plain decimal text at `api/test/config.test.js:58`. The port values match once formatting is removed. | In `api/`, unset NO_COLOR, set FORCE_COLOR=1 and run `node --test`. Repeat with FORCE_COLOR=0 as a control. | Medium |

Suggested fix for development: have the child fixture in `assertLoadedPort` print `String(port)` instead of passing a number to `console.log`. Keep the exact stdout assertion and rerun both color settings.

## Known issues to record

| Description | Severity |
| --- | --- |
| None | |

## Decision

Fail. R1-R3 passed. R4 requires the existing configuration suite to pass, and five checks failed with color enabled.

Next: task-development
