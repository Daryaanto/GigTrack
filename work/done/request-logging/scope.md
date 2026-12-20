---
task: request-logging
artifact: scope
version: 1
status: confirmed
branch: request-logging
roadmap_item: request-logging
---

# Scope: API request logging

## Goal

Let a developer see which requests the local API handled, the outcome and the elapsed time in the server terminal.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Write one JSON line to standard output per completed Express response. | Given a health request and two requests to missing paths, the server emits exactly three independently parseable request records, one per response. |
| R2 | Include only method, path, status and durationMs. | For GET /api/health and POST /missing, records show the respective methods and paths, numeric final statuses 200 and 404, and finite nonnegative elapsed milliseconds. |
| R3 | Exclude query strings, headers and bodies. | When a request carries distinct test markers in the query, Authorization header, cookie and body, none appears in the log and the path ends before the query. |
| R4 | Preserve Tasks 1.a and 1.b. | With logging active, anonymous GET /api/health returns 200 JSON `{"ok":true}`, unknown routes retain Express's default 404, and existing health and port configuration tests pass unchanged. |

## Out of scope

- Aborted responses, requests rejected before Express, persistent log storage, rotation, external services, request IDs, configuration switches and new routes.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Express middleware with Node response events | Direct control over fields and completion timing | Requires a small formatter and tests | Chosen |
| Morgan | Built-in HTTP tokens | Needs a custom format to omit queries and produce JSON | Rejected |
| pino-http | Structured logging and serializers | Adds dependencies and requires restricting default fields | Rejected |

Research sources include [Node HTTP response finish](https://nodejs.org/api/http.html#event-finish), [Express request path](https://expressjs.com/en/5x/api.html#req.path), [Morgan](https://expressjs.com/en/resources/middleware/morgan.html) and [pino-http](https://github.com/pinojs/pino-http).

## Constraints and assumptions

- Existing Express 5 and Node.js setup, with Node v22.11.0 installed locally.
- Completion means the server finished writing the response, independent of client receipt. Path segments remain visible, including on unmatched routes. Keep secrets out of paths.

## Impact

- Code areas touched include Express middleware registration, request logging and API integration tests.
- Blast radius is low. Logging observes every response without changing routing, startup or configuration.
- Estimated budget fits within two production files, under 60 production lines and zero added dependencies.

## Follow-ups

- None required.

## Open questions

- None.
