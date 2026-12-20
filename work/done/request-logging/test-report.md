---
task: request-logging
artifact: test-report
round: 2
tested_commit: 6daacc8
verdict: pass
---

# Test report: request-logging, round 2

## Environment

- Node.js v22.11.0 on Windows 10.0.26300. Tests used loopback HTTP and temporary configuration files. No persistent storage, credentials or external services were needed.
- The review approved `9006c05`. The diff from that commit to HEAD was empty outside `work/` on the clean `request-logging` branch.

## Automated tests

- From the repository root, `npm.cmd --prefix api ci` added 65 packages and audited 66 with zero vulnerabilities. `npm.cmd --prefix api test` passed 12 tests with 0 failures and 0 skips.
- From `api/`, I ran `node --test test/request-logging.test.js` and `node --test` under each setting below. Every run had zero failures and zero skips. With both variables set, Node warned that FORCE_COLOR overrides NO_COLOR. The fixture diagnostics still matched exactly.

| FORCE_COLOR | NO_COLOR | Targeted HTTP test | Full suite configuration and startup | Full suite HTTP integration |
| --- | --- | --- | --- | --- |
| 1 | unset | 1 passed | 10 passed | 2 passed |
| 0 | unset | 1 passed | 10 passed | 2 passed |
| 1 | 1 | 1 passed | 10 passed | 2 passed |

- The API has no build or lint command. The web package is absent.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 | yes | pass, three complete JSON lines in request order |
| T2 | yes | pass, exact fields, final statuses and finite nonnegative durations |
| T3 | yes | pass, all four markers absent from raw stdout |
| T4 | yes | pass, health JSON and both Express 404 messages |
| T5 | yes | pass, public health status, media type and body |
| T6 | yes | pass, including all five port output comparisons with forced color |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 One record per completed response | T1, E4 | pass |
| R2 Only method, path, status and durationMs | T2, E4 | pass |
| R3 Exclude query, headers and body | T3, E2, E4 | pass |
| R4 Preserve health, default 404 and port configuration | T4-T6, E1-E3, E5, F1 | pass |

## Exploratory checks

Started the API in a background process from `api/` with the package start command's executable and arguments, `node --env-file-if-exists=.env src/server.js`. Set process PORT to 60314 and sent requests to 127.0.0.1.

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Anonymous GET /api/health | 200 JSON with only ok set to true | 200 application/json, `{"ok":true}` | pass |
| E2 | POST /missing?trace=qSentinel with Bearer aSentinel, cookie id=cSentinel and body bSentinel | Default HTML 404 and query-free log path | 404 text/html with `Cannot POST /missing`, logged /missing | pass |
| E3 | GET /another-missing | Default HTML 404 | 404 text/html with `Cannot GET /another-missing` | pass |
| E4 | Inspect raw stdout after E1-E3 | Three newline-terminated JSON records with only the four allowed fields and no markers | Three matching records with numeric statuses and finite positive durations. No sentinel appeared. | pass |
| E5 | Start another process with PORT=65536 | Reject startup with the documented diagnostic and empty stdout | Exit 1, empty stdout, stderr reported `PORT must be an integer from 1 to 65535` | pass |

Captured stdout for E1-E3 follows.

```jsonl
{"method":"GET","path":"/api/health","status":200,"durationMs":6.784800000000018}
{"method":"POST","path":"/missing","status":404,"durationMs":2.9196999999999775}
{"method":"GET","path":"/another-missing","status":404,"durationMs":1.2922999999999547}
```

Stopped the server and awaited process closure. The exploratory checks kept output in memory and left no temporary files or environment changes.

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| F1 (resolved) | In round 1 at `4a49dd2`, five configuration tests compared ANSI-colored numeric output against plain decimal text at `api/test/config.test.js:58`. The suite had 7 passes and 5 failures with forced color and all 12 passed with color disabled. | In `api/`, unset NO_COLOR, set FORCE_COLOR=1 and run `node --test`. Repeat with FORCE_COLOR=0 as a control. | Medium |

Commit `419e461` excludes FORCE_COLOR from configuration child processes. All original cases and exact assertions remain in place. The round 2 runs above confirm the fix. No failures remain.

## Known issues to record

| Description | Severity |
| --- | --- |
| None | |

## Decision

Pass. All six planned checks and all four acceptance criteria passed.

Next: task-gitops
