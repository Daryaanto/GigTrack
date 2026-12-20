# Architecture

## Implemented

- `express-foundation` — The private ES module package in `api/` uses Express 5 as its sole direct runtime dependency. The lockfile makes clean installs reproducible.
- `express-foundation` — `api/src/app.js` exports the app without binding a socket so the HTTP integration test can use an ephemeral port. Only `api/src/server.js` binds the local server to loopback.
- `environment-config` — The npm startup scripts use Node's `--env-file-if-exists` to load optional `api/.env` settings while preserving process overrides without adding a dependency.
- `environment-config` — `api/src/config.js` defaults a missing PORT to 3000 and validates supplied values before binding. The predev script runs the same check so an invalid port cannot leave a watcher running.
- `express-foundation` — Public `GET /api/health` returns a constant JSON response to check process liveness independently of storage and authentication. Express handles unmatched routes with its default 404.
- `request-logging` — `api/src/app.js` registers `logRequest` before routing so the same middleware observes both matched routes and default 404s.
- `request-logging` — `api/src/request-logging.js` captures the method and query-free path at entry. A one-time `finish` listener adds the final status and monotonic elapsed milliseconds, limiting each stdout record to four fields without storing request data.

## Planned decisions

- Keep the planned web client alongside the API in the monorepo to coordinate changes.
- Centralize validation and authorization in the Express API to prevent direct browser writes.
- Planned Vue 3, Router and Pinia: course requirements; local component state alone would duplicate shared data.
- Planned Firestore Admin SDK: managed document store rather than SQL; artistIds and eventId preserve relations.
- Planned Firebase Authentication: managed identity rather than custom password storage.
- Planned owner-scoped documents and blocked browser access: simpler security than direct Firestore access.
- Planned deletion restrictions for referenced documents rather than cascading deletion; verify implementation during CRUD task.
