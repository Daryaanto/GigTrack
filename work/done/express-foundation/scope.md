---
task: express-foundation
artifact: scope
version: 1
status: confirmed
branch: express-foundation
roadmap_item: express-foundation
---

# Task 1.a — Express foundation

**Approved by the human reviewer.**

## Goal

Developers can start GigTrack's API locally and verify over HTTP that it is running without credentials or external services.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Initialize an npm project in `api/` with Express. | From a clean checkout, `npm --prefix api ci` succeeds using the package manifest and lockfile, with Express as the only direct runtime dependency. |
| R2 | Separate the Express application from the server entry point. | Importing the application opens no listening socket, and `npm --prefix api start` starts the server and accepts local HTTP requests. |
| R3 | Expose a public liveness check. | An unauthenticated `GET /api/health` returns HTTP 200 with an `application/json` media type and a body that parses to exactly `{"ok":true}`. |
| R4 | Use Express's default response for unmatched routes. | With the server running, `GET /api/unknown` and `GET /unknown` each return HTTP 404 without a custom fallback handler. |
| R5 | Automate the health endpoint check. | With no server already running, `npm --prefix api test` sends an HTTP request, asserts all R3 response properties, closes its listener and exits with zero on success or nonzero on assertion failure. |

## Out of scope

- Environment configuration, including dotenv, and request logging.
- Firebase, database connectivity checks, authentication, CRUD operations and frontend development.
- Custom 404 bodies or error middleware.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Express 5 with its default 404 | Matches the architecture and handles unmatched routes automatically | No project-specific 404 format | Chosen |
| Custom JSON fallback | Predictable error body | Adds an unrequested response contract | Rejected |
| Node.js test runner and fetch | Exercises HTTP without extra packages | Test manages a temporary listener | Proposed |
| Supertest | Simplifies HTTP assertions | Adds a development dependency | Rejected for this increment |

Sources include [Express version support](https://expressjs.com/en/support/), [Express 404 handling](https://expressjs.com/en/starter/faq.html), [Node.js releases](https://nodejs.org/en/about/previous-releases) and the [Node.js test runner](https://nodejs.org/api/test.html).

## Constraints and assumptions

- Use a supported Node.js LTS release and plain JavaScript ES modules following JS-1.
- The proposed health body reports process liveness only. No external service checks or internal details are included.
- Run commands from the repository root. Classify the HTTP check as an integration test.

## Impact

- Affected areas are the API package files, application, server entry point and health test.
- Risk is low because the API has no existing consumers or persistent data in this increment.
- The work fits the budget of roughly 300 production lines, at most 10 production files and one new runtime dependency. No split is needed.

## Follow-ups

- Task 1.b (`environment-config`) adds environment configuration.
- Task 1.c (`request-logging`) adds request logging.

## Open questions

- None beyond approval of the proposed scope.
