---
task: express-foundation
artifact: pr
branch: express-foundation
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/1
---

# Initialize the Express API and add a public health check

## Summary

Developers can start GigTrack's API locally and check that it responds over HTTP.
The health endpoint requires no credentials or external services and reports process liveness only.

## Changes

- **R1** — Add a private ES module package in `api/package.json` and pin the dependency tree in `api/package-lock.json`. Express 5 is the only direct runtime dependency.
- **R2** — Export the app from `api/src/app.js` without opening a socket. Only `api/src/server.js` starts the local server on `127.0.0.1:3000`.
- **R3** — Return HTTP 200, the `application/json` media type and exactly `{"ok":true}` for anonymous `GET /api/health`.
- **R4** — Leave unmatched routes to Express's default 404 handler.
- **R5** — Exercise the health contract over HTTP in `api/test/health.test.js`. The test uses an ephemeral loopback port, rejects redirects, limits the request to five seconds and awaits listener closure in `finally`.

## How to test

From the repository root with Node.js LTS, npm and no API running, run these commands in PowerShell.

```powershell
npm.cmd --prefix api ci
npm.cmd --prefix api ls --omit=dev --depth=0
node --input-type=module -e "import './api/src/app.js'"
npm.cmd --prefix api test
$LASTEXITCODE
npm.cmd --prefix api start
```

Confirm that npm lists only Express, the import exits naturally and the integration test exits 0. With the server running, use a second terminal.

```powershell
curl.exe -i http://127.0.0.1:3000/api/health
curl.exe -i http://127.0.0.1:3000/api/unknown
curl.exe -i http://127.0.0.1:3000/unknown
```

Check the health response against R3 and expect HTTP 404 for both unknown paths. Inspect `api/src/app.js` for the absence of a custom fallback. Stop the server with Ctrl+C. The E6 and E7 probes in `test-report.md` reproduce the assertion failure and listener checks without editing the test.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1 | approved |
| Code review | `review.md`, round 1 | approved |
| Tests | `test-report.md`, round 1 | pass |

The human reviewer confirmed scope v1, approved plan v1 and accepted the independent review and test report. Review of `fcde05f` found no issues or required changes.

**Verification at `c458d64`.** All five criteria passed on Windows with Node.js v22.11.0 and npm 8.19.4. Clean installation succeeded with Express 5.3.0. The guarded import made no listen call. The running API returned the exact 11-byte health body with HTTP 200 and `application/json; charset=utf-8`. Both unknown paths returned the default 404.

The suite passed one integration test with zero failures or skips. A deliberate status mismatch produced exit 1. The normal rerun exited 0. The test listener closed on both paths.

**Limitations.** The API has no build or lint command. Review covered the source manually. The smoke-test server was forcibly stopped and port reuse was verified. Graceful Ctrl+C shutdown was not tested. Health does not check Firebase connectivity.

## Tech debt

- None recorded. No confirmed requirement was deferred.

## Follow-ups

- `environment-config` (Task 1.b) will make the fixed local port configurable.
- `request-logging` (Task 1.c) will add request logging.
