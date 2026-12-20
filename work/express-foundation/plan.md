---
task: express-foundation
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan: Task 1.a — Express foundation

**Approved by the human reviewer.** Independent plan critique approved in round 1.

## Summary

Create a standalone npm package for the GigTrack Express API.
Keep socket binding in the entry point so tests can import the app safely.
Expose public process liveness and verify it over HTTP without credentials or external services.

## Context

- `work/express-foundation/scope.md` is confirmed at version 1. The repository has no API package, application code or existing tests to reuse.
- `docs/ARCHITECTURE.md` places the REST boundary in Express. This increment needs no data access or browser client.
- `docs/ROADMAP.md` assigns configuration and logging to later tasks. The Firebase and browser limitations in `docs/KNOWN_ISSUES.md` do not affect these checks. No relevant debt is recorded.

## Files

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | `api/package.json` | Create | Declare ES modules, scripts and Express 5 (R1, R2, R5). |
| 2 | `api/package-lock.json` | Generate | Pin the npm dependency tree for clean installs (R1). |
| 3 | `api/src/app.js` | Create | Export the Express app and register the public health route (R2–R4). |
| 4 | `api/src/server.js` | Create | Bind the imported app to a local socket (R2). |
| 5 | `api/test/health.test.js` | Create | Exercise the health contract over HTTP and release the listener (R3, R5). |

## Steps

### 1. Bootstrap the API package (R1)

From the repository root, create a private package named `gigtrack-api` in `api/package.json` with `"type": "module"`.
Set `start` to `node src/server.js`, `dev` to `node --watch src/server.js` and `test` to `node --test`.
Run `npm --prefix api install express@5`. Keep the generated lockfile alongside the manifest.
Use a supported Node.js LTS release with npm, built-in fetch and the Node test runner. Follow JS-1 throughout with ES modules, descriptive names, const by default and async/await.

### 2. Define the HTTP boundary (R2–R4)

In `app.js`, create one Express instance and export it as the default export. Register only `GET /api/health`.
Send the constant object via `res.status(200).json({ ok: true })`. No request data, credentials or internal diagnostics enter the response (SEC-1, API-1).
Let unmatched requests reach Express's built-in 404 handling. Add no fallback, error middleware or startup side effects.

### 3. Start locally (R2)

In `server.js`, import the default app from `./app.js` and call `app.listen(3000, '127.0.0.1')` once.
Use this fixed loopback address for local verification until Task 1.b. Keep the entry point out of the test import graph.

### 4. Exercise a real HTTP listener (R3, R5)

Use one asynchronous `node:test` case with `node:assert/strict` and the app imported from `../src/app.js`.
Use `once` from `node:events` and `promisify` from `node:util`. The critical lifecycle is

```js
const server = app.listen(0, '127.0.0.1')
await once(server, 'listening')
try {
  const { port } = server.address()
  const response = await fetch(`http://127.0.0.1:${port}/api/health`, {
    redirect: 'error'
  })
  // Assert status, media type and parsed body here before cleanup.
} finally {
  await promisify(server.close.bind(server))()
}
```

Compare status strictly to 200. Split the Content-Type value at the first semicolon, trim and lowercase the media type, then require exactly `application/json`.
Use deep strict equality on `await response.json()` against `{ ok: true }` to reject extra fields or a string value.
Allow failures to propagate to the runner. Never force process exit.

## Interfaces and data

| Request | Expected result |
| --- | --- |
| Unauthenticated `GET /api/health`, no body | 200, JSON media type, exactly `{"ok":true}` after parsing |
| `GET /api/unknown` and `GET /unknown` | 404 each, no body contract |

Express 5.x is the sole direct runtime dependency. No development packages, environment files, secrets, persistent data or schema changes are needed.

## Tests

| ID | File or check | Expected behavior | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | Clean install and package inspection | npm accepts the lockfile and lists only Express 5 as a direct runtime dependency. | R1 | New manual |
| T2 | Import and startup smoke checks | Import exits naturally. The start script serves local requests. | R2 | New manual |
| T3 | `api/test/health.test.js` | Anonymous HTTP request passes all three response assertions and the listener closes even on failure. | R3, R5 | New integration |
| T4 | Unknown paths and app inspection | Both paths return 404 and no custom fallback exists. | R4 | New manual |

TEST-1 classifies T3 as integration. There are no existing suites to rerun or protected resources and data operations to exercise.

### Verification after implementation

Run from the repository root in PowerShell, starting with a clean checkout and no running API.

```powershell
node --version
npm --version
npm --prefix api ci
npm --prefix api ls --omit=dev --depth=0
node --input-type=module -e "import './api/src/app.js'"
npm --prefix api test
$LASTEXITCODE
```

Confirm T1, natural import exit and a passing test with exit code 0. For a local failure check, temporarily change the expected status to 201 in T3, rerun the test command and check for a nonzero exit without hanging. Restore 200 immediately and rerun to confirm success.

Run `npm --prefix api start` in one terminal. From a second terminal at the root run

```powershell
curl.exe -i http://127.0.0.1:3000/api/health
curl.exe -i http://127.0.0.1:3000/api/unknown
curl.exe -i http://127.0.0.1:3000/unknown
```

Compare the responses with the interface table, then stop the server with Ctrl+C.
Review the source for import safety and default 404 handling. AGENTS.md defines no API build or lint command. Use code review for JS-1 and API-1.

## Placeholders and tech debt

No approved requirement is deferred. No stub or debt entry is needed. Task 1.b (`environment-config`) will revisit the fixed port and Task 1.c (`request-logging`) will add logging. Omit `api/.env.example` from this increment.

## Size

Estimate 30–45 hand-written production lines across the manifest and two source files, plus one generated lockfile and about 30 integration test lines.
Counting the lockfile gives four production files. Generated lockfile lines are excluded from the source estimate.
This fits the target of roughly 300 production lines, at most 10 production files and one new runtime dependency in one increment.

## Risks

- An occupied port prevents startup. Free port 3000 before the smoke check. The integration test uses an OS-assigned port to avoid collisions.
- Manifest drift can break clean installs. Generate both package files together and validate them with npm ci.
- A leaked socket can hang the test runner. Await shutdown on both success and assertion failure and verify natural exit.
- A healthy response proves only that the process can answer HTTP requests. It makes no claim about Firebase readiness.
