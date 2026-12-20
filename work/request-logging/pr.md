---
task: request-logging
artifact: pr
branch: request-logging
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/3
---

# Log completed API requests as JSON

## Summary

Developers can see the method, path, final status and elapsed time for each completed Express response in the server terminal.
Each response produces one JSON line on stdout. Query strings, headers and bodies are excluded. Path segments remain visible.

## Changes

- Register the middleware in `api/src/app.js` before routing so it also covers Express's default 404 responses.
- Capture the method and path in `api/src/request-logging.js` and record the final status and elapsed milliseconds when the server finishes writing the response.
- Verify real HTTP responses and captured stdout in `api/test/request-logging.test.js`, including checks for sensitive data.
- Remove inherited `FORCE_COLOR` from child processes in `api/test/config.test.js` so terminal formatting cannot affect exact output checks. Production configuration and test assertions are unchanged.

## How to test

From the repository root, run

```bash
npm --prefix api ci
node --test api/test/request-logging.test.js
npm --prefix api test
```

Round 2 passed all 10 configuration and startup checks and both HTTP integration tests. To reproduce the regression check, run `node --test` from `api/` with `FORCE_COLOR` set to 1 and then 0, with `NO_COLOR` unset. Repeat with both variables set to 1.

1. Start the API with `npm --prefix api start` and send an anonymous `GET /api/health`. Expect HTTP 200 and `{"ok":true}`.
2. Send `POST /missing?trace=qSentinel` with `Authorization: Bearer aSentinel`, `Cookie: id=cSentinel` and body `bSentinel`. Then send `GET /another-missing`. Expect the default Express HTML 404 responses for both requests.
3. Check stdout for exactly three JSON request records with only `method`, `path`, `status` and `durationMs`. Expect statuses 200, 404 and 404, finite nonnegative durations, and a POST path of `/missing`. All four sentinels must be absent.
4. From `api/`, start `node --env-file-if-exists=.env src/server.js` with `PORT=65536`. Expect exit code 1, empty stdout and `PORT must be an integer from 1 to 65535` on stderr.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1 | approved |
| Code review | `review.md`, round 2 | approved |
| Tests | `test-report.md`, round 2 | pass |

## Tech debt

- None

## Follow-ups

- None
