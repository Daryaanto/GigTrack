---
task: request-logging
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan: API request logging

## Summary

Register one application-wide Express middleware before routing.
Capture the method and query-free path at entry, then emit one JSON line to stdout when the response finishes.
Use the final status and a monotonic timer so both public health checks and unmatched routes report their actual outcomes.

## Context

- `work/request-logging/scope.md` confirms R1-R4 for Task 1.c on the `request-logging` branch.
- `docs/ARCHITECTURE.md` and `README.md` describe the exported Express app, public health response and default 404. Keep socket binding in `api/src/server.js` and port validation in `api/src/config.js`.
- `api/package.json` already provides Express 5, ES modules and Node's test runner. Reuse the ephemeral listener pattern from the health test.
- `docs/ROADMAP.md` places web and Firebase work later. Neither `docs/TECH_DEBT.md` nor `docs/KNOWN_ISSUES.md` identifies a logging blocker.

## Files

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | `api/src/request-logging.js` | create | Observe completed responses and write the four allowed fields. |
| 2 | `api/src/app.js` | modify | Register the middleware once before all routes. |
| 3 | `api/test/request-logging.test.js` | create | Exercise the exported app and inspect its stdout in isolation. |

## Steps

### Step 1. Observe response completion

Export a named `logRequest(req, res, next)` function using ES modules and local constants (JS-1). Use Node's global monotonic `performance.now()` in milliseconds. Capture Express's `req.path` before downstream routing can change it. Restrict serialization to the explicit fields below (R3, SEC-1).

```js
const started = performance.now()
const { method, path } = req
res.once('finish', () => {
  const status = res.statusCode
  const durationMs = performance.now() - started
  console.log(JSON.stringify({ method, path, status, durationMs }))
})
next()
```

The single string argument produces one newline-terminated stdout record. Attach the listener before handing off exactly once. Omit a close listener because close can follow finish and also covers aborted responses.

### Step 2. Register at the app root

Import the named function from `./request-logging.js` and call `app.use(logRequest)` immediately after `express()`. Leave the health handler and default export intact. Let Express continue to generate its default 404 (API-1). Keep startup scripts and configuration unchanged.

### Step 3. Exercise the real HTTP and output paths

In one Node integration test, use `spawnSync` with `process.execPath`, `--input-type=module` and `--eval` as in the config tests. Pass the app's absolute file URL via `JSON.stringify` into the child script. Use UTF-8 output and a 20-second process timeout. This captures actual stdout independently of the test runner.

In the child, listen on loopback port 0, await listening and issue the three requests below sequentially using fetch with redirects disabled and a five-second timeout each. Consume each body and check the responses. Always await server shutdown in a finally block. In the parent, check for spawn errors, signals and a nonzero exit with stderr as diagnostic context before asserting stdout. Use synthetic markers only (SEC-1).

## Interfaces and data

The sole new external output is one JSON object per completed response on stdout. Its keys are `method` and `path` (strings), `status` (numeric HTTP status) and `durationMs` (finite nonnegative number, possibly fractional). No HTTP contract, persistence, configuration or dependency changes.

## Tests

T1-T4 share the same integration run (TEST-1). Send anonymous `GET /api/health`, `POST /missing?trace=queryMarker` with the markers in T3, then `GET /another-missing`.

| ID | File | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | `api/test/request-logging.test.js` | Split stdout on LF, require a final empty element and exactly three preceding lines, parse each as JSON and match each request once in order. | R1 | new |
| T2 | `api/test/request-logging.test.js` | Check exact key sets, methods GET/POST/GET, paths /api/health, /missing, /another-missing, numeric statuses 200/404/404 and finite durations >= 0. | R2 | new |
| T3 | `api/test/request-logging.test.js` | Set Authorization to Bearer authMarker, Cookie to id=cookieMarker and body to bodyMarker on the POST. Assert all four markers including queryMarker are absent from raw stdout. | R3 | new |
| T4 | `api/test/request-logging.test.js` | Verify anonymous 200 JSON with exactly `{"ok":true}` and both 404 HTML responses containing the corresponding Express Cannot METHOD /path messages. | R4 | new |
| T5 | `api/test/health.test.js` | Recheck public health status, JSON media type and body over HTTP. | R4 | existing |
| T6 | `api/test/config.test.js` | Recheck port parsing, defaults, overrides, validation and startup diagnostics in isolated processes. | R4 | existing |

Run from the repository root during implementation.

- On a clean checkout, `npm --prefix api ci` should install the locked dependencies.
- `node --test api/test/request-logging.test.js` should pass all new HTTP and output assertions.
- `npm --prefix api test` should pass the complete suite. Report HTTP integration results separately from port parsing and startup checks.
- No lint command exists. Review the three files against JS-1, API-1 and SEC-1. The API uses plain JS and has no build step.

## Placeholders and tech debt

None. The confirmed scope requires no deferred work.

## Size

- About 20 changed production lines in two files, one additional test file and zero new runtime dependencies.
- Fits the scope estimate of under 60 production lines and the repository budget of about 300 production lines, ten production files and one new runtime dependency.

## Risks

- Path segments remain visible even for unknown routes. Keep secrets out of paths and test only with synthetic values.
- The finish event measures server-side completion. Client receipt and aborted responses are outside scope.
- Elapsed time varies with scheduling. Check type, finiteness and sign without imposing a timing threshold.
