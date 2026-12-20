---
task: environment-config
artifact: pr
branch: environment-config
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/2
---

# Allow developers to configure the local API port

## Summary

Developers can set the API port without editing source code. With no PORT setting or environment file, both startup commands still listen on `127.0.0.1:3000`.

## Changes

- Load the optional `api/.env` through Node.js in `api/package.json`. A process-level PORT takes precedence. The tracked `api/.env.example` contains only `PORT=3000`.
- Validate PORT in `api/src/config.js` before starting the watcher or opening a socket. Accept only ASCII decimal digits representing 1 through 65535. Reject empty or invalid values without printing them.
- Keep `api/src/server.js` bound to loopback and cover parsing, precedence and startup failures in isolated processes in `api/test/config.test.js`. No dependencies or HTTP contracts changed.

## How to test

Use Node.js with `--env-file-if-exists` support (tested on v22.11.0). From the repository root, run

```bash
npm --prefix api ci
npm --prefix api test
```

In a disposable copy, run `npm --prefix api start` and `npm --prefix api run dev` separately for each case. Stop each successful run before continuing.

1. With PORT unset and no local file, expect port 3000. Copy `api/.env.example` to `api/.env` and expect the same result.
2. Set `PORT=4101` in the file and expect 4101. Then set PORT to 4102 in the shell and expect 4102.
3. For each successful launch, verify that only `127.0.0.1` is listening on the expected port and that `GET /api/health` returns HTTP 200 with JSON `{"ok":true}`.
4. Set the shell PORT to `invalid-sentinel`. Both commands should exit 1 with `PORT must be an integer from 1 to 65535`, leaving no watcher or listener and never echoing the value.
5. Run `git check-ignore --no-index api/.env api/.env.example` in the repository. Only `api/.env` should appear.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1 | approved for plan version 1 |
| Code review | `review.md`, round 1 | approved at `3c11354` |
| Tests | `test-report.md`, round 1 | pass at `a39a81b` |

All 11 automated tests passed (1 unit, 9 process integration and 1 HTTP integration). All manual checks passed. The API has no build or lint command.

## Tech debt

None.

## Follow-ups

- Task 1.c (`request-logging`) remains a separate increment.
