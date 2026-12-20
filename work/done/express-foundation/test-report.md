---
task: express-foundation
artifact: test-report
round: 1
tested_commit: c458d64
verdict: pass
---

# Test report: express-foundation, round 1

## Environment

- Windows NT 10.0.26300.0, PowerShell, Node.js v22.11.0, npm 8.19.4. Commands ran from the GigTrack root. HTTP used loopback only. No application storage, credentials or external services were needed.
- Confirmed scope v1, human-approved plan v1, approved critique round 1, completed development and approved review round 1 with human acceptance. No prior test report.
- Git initially rejected sandbox ownership. With a command-local `-c safe.directory=D:/Facultate/Master/an2/pwcc/proiect/GigTrack`, `git status --short --branch --untracked-files=all` showed a clean express-foundation branch. `git diff fcde05f HEAD -- . ':!work'` produced no output (exit 0). `git rev-parse --short HEAD` returned c458d64 (exit 0).
- `node --version` returned v22.11.0. Sandbox `npm.cmd --version` exited 1 with EPERM on the user profile. The owner-account retry returned 8.19.4. All npm verification ran under that account.

## Automated tests

- `npm.cmd --prefix api ci` exited 0. npm added 65 packages, audited 66 and reported 0 vulnerabilities.
- `npm.cmd --prefix api test` ran the entire suite before starting the local server. Initial and final normal runs each exited 0 with 1 integration test passed, 0 failed, 0 skipped and 0 unit tests. E6 records the separate negative control.
- No API build or lint command exists. No web package exists. Inspected both ES modules and the asynchronous test against JS-1, API-1 and TEST-1. This public route accepts no business input and performs no authorization or data operations.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 | yes, manual | pass, clean install and E1 |
| T2 | yes, manual | pass, E2–E3 |
| T3 | yes, integration, `api/test/health.test.js` | pass, E4 and E6–E7 |
| T4 | yes, manual | pass, E5 |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 | T1, E1 | pass |
| R2 | T2, E2–E3 | pass |
| R3 | T3, E4 | pass |
| R4 | T4, E5 | pass |
| R5 | T3, E6–E7 | pass |

## Exploratory checks

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Inspect manifest and run `npm.cmd --prefix api ls --omit=dev --depth=0` | Only Express 5 | Manifest specifies ^5.3.0. Only express@5.3.0 listed, exit 0. | pass |
| E2 | `node --input-type=module -e "import './api/src/app.js'"` and guarded import below | No listen call, natural exit | Both exited 0. Only server.js binds the application port. | pass |
| E3 | Launch `npm.cmd --prefix api start` hidden via Start-Process | Serve requests at 127.0.0.1:3000 | Running after two seconds, served E4–E5. | pass |
| E4 | `curl.exe -sS -i --max-time 5 http://127.0.0.1:3000/api/health` without credentials | 200, JSON, exactly `{"ok":true}` | 200, `application/json; charset=utf-8`, exactly `{"ok":true}` (11 bytes), exit 0. T3 also checks strict parsed equality and rejects redirects. | pass |
| E5 | Repeat E4 with paths `/api/unknown` and `/unknown`. Inspect app.js and server.js. | Default 404 for each | Both HTTP 404, curl exit 0 each. HTML said `Cannot GET` with the respective path. Only the health route is registered, with no custom fallback. | pass |
| E6 | Run npm test with expected status changed to 201 in memory, clear override and rerun | Assertion failure exits nonzero, normal run succeeds | Actual 200 versus expected 201 at health.test.js line 18. One failed, exit 1. Rerun passed, exit 0. Neither hung. | pass |
| E7 | Observe listening and close events during direct T3 runs | Ephemeral loopback socket closes on both paths | Ports 63269 and 63271 respectively. Both emitted close with listening false. Natural exits 0 and 1 respectively. | pass |

PowerShell probes for E2, E6 and E7 used process-local instrumentation. No source or test files changed.

```powershell
node -e "require('net').Server.prototype.listen=()=>{throw Error('unexpected listen')}; import('./api/src/app.js')"
try {
  $env:NODE_OPTIONS="--import=data:text/javascript,import%20a%20from%20'node:assert/strict'%3Bconst%20e=a.equal%3Ba.equal=(x,y)=>e(x,y===200?201:y)"
  npm.cmd --prefix api test
} finally {Remove-Item Env:NODE_OPTIONS}
npm.cmd --prefix api test

foreach ($expected in 200,201) {
  node -e "const s=require('net').Server.prototype, listen=s.listen; s.listen=function(...a){this.once('listening',()=>console.log(this.address())).once('close',()=>console.log('closed',this.listening));return listen.apply(this,a)}; const assert=require('assert/strict'), equal=assert.equal; assert.equal=(a,b)=>equal(a,b===200?${expected}:b);import('./api/test/health.test.js')"
}
```

Cleanup and limitations. The separate smoke server was stopped with `taskkill.exe /PID 16012 /T /F` (exit 0, terminated launcher exit 1). Graceful Ctrl+C shutdown was not exercised. Before testing and after shutdown, `node -e "require('net').createServer().listen(3000,'127.0.0.1',function(){this.close()})"` exited 0. No temporary data remained.

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| None | | | |

The first E7 probe used unbraced PowerShell interpolation before a colon. Both attempts exited 1 with a JavaScript syntax error before loading T3. The corrected probe above produced the recorded results. The deliberate assertion failures in E6 and E7 were expected.

## Known issues to record

| Description | Severity |
| --- | --- |
| None | |

## Decision

Pass. All five criteria were verified. Accepted by the human reviewer.

Next: task-gitops
