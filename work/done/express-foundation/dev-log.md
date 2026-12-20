---
task: express-foundation
artifact: dev-log
plan_version: 1
round: 1
status: done
---

# Development log: express-foundation

## Increment 1: 1. Bootstrap the API package

- Commit: Uncommitted by user instruction.
- Changes: `api/package.json` declares a private ES module package, three scripts and Express 5.
- Changes: `api/package-lock.json` pins the generated dependency tree.
- Decisions: None beyond the plan.
- Tests: T1 verified clean installation and the sole direct runtime dependency (R1).
- Review focus: Manifest and lockfile agree.
- Deviation from the plan: None.

## Increment 2: 2. Define the HTTP boundary

- Commit: Uncommitted by user instruction.
- Changes: `api/src/app.js` exports the app with one public health route (R2-R4).
- Decisions: None beyond the plan.
- Tests: T2 import exited naturally. T4 source inspection confirmed default routing.
- Review focus: No listener on import, internal data or custom fallback.
- Deviation from the plan: None.

## Increment 3: 3. Start locally

- Commit: Uncommitted by user instruction.
- Changes: `api/src/server.js` starts the app once on 127.0.0.1 port 3000 (R2).
- Decisions: None beyond the plan.
- Tests: T2 confirmed startup and anonymous HTTP access. T4 confirmed both default 404 responses.
- Review focus: Only the entry point binds the fixed loopback port.
- Deviation from the plan: The smoke check ran in a hidden process, so the launched npm tree was stopped by PID instead of Ctrl+C. This did not test graceful shutdown.

## Increment 4: 4. Exercise a real HTTP listener

- Commit: Uncommitted by user instruction.
- Changes: `api/test/health.test.js` exercises the imported app over loopback on an OS-assigned port.
- Decisions: Adopted the critique's optional five-second fetch timeout to bound a stalled response.
- Tests: T3 checks anonymous status, normalized JSON media type and exact parsed body (R3, R5). A deliberate status mismatch confirmed nonzero exit.
- Review focus: Redirects fail, assertions propagate and the finally block awaits listener closure.
- Deviation from the plan: None.

## Commands

| Command | Result |
| --- | --- |
| `git status --short --branch --untracked-files=all` | Clean express-foundation branch before development |
| `node --version`, `npm --version` | v22.11.0 LTS, 8.19.4 under the owner account after sandbox npm hit EPERM |
| `npm --prefix api install express@5` | 65 packages added, 0 vulnerabilities reported |
| `npm --prefix api ci` | Passed twice, 65 packages added, 0 vulnerabilities reported |
| `npm --prefix api ls --omit=dev --depth=0` | Only express@5.3.0 |
| `node --input-type=module -e "import './api/src/app.js'"` | Natural exit 0 |
| `npm --prefix api test` after steps 1-3 | Each exited 0 with 0 tests before T3 existed |
| `npm --prefix api start` | Served on 127.0.0.1:3000, stopped after checks |
| `curl.exe -i http://127.0.0.1:3000/api/health` | 200, application/json with UTF-8 charset, `{"ok":true}` |
| `curl.exe -i http://127.0.0.1:3000/api/unknown` | 404 |
| `curl.exe -i http://127.0.0.1:3000/unknown` | 404 |
| `npm --prefix api test` with T3 | 1 integration passed, 0 failed, exit 0 |
| Same command temporarily expecting 201 | 0 passed, 1 failed as intended (actual 200), natural exit 1 |
| Same command after restoring 200 | 1 passed, 0 failed, natural exit 0 |
| API build and lint | No commands defined. Inspected source against JS-1 and API-1. |

## Notes for testing

- Run from the repository root with Node LTS and npm. Windows commands used npm.cmd. The integration test needs no running server, credentials or data.
- Keep port 3000 free for manual startup. Health measures process liveness only.
- Staging and commits were omitted throughout at the user's request.
