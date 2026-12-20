# Architecture

## Implemented

- `express-foundation` — The private ES module package in `api/` uses Express 5 as its sole direct runtime dependency. The lockfile makes clean installs reproducible.
- `express-foundation` — `api/src/app.js` exports the app without binding a socket so the HTTP integration test can use an ephemeral port. Only `api/src/server.js` binds the local server to `127.0.0.1:3000`.
- `express-foundation` — Public `GET /api/health` returns a constant JSON response to check process liveness independently of storage and authentication. Express handles unmatched routes with its default 404.

## Planned decisions

- Keep the planned web client alongside the API in the monorepo to coordinate changes.
- Centralize validation and authorization in the Express API to prevent direct browser writes.
- Planned Vue 3, Router and Pinia: course requirements; local component state alone would duplicate shared data.
- Planned Firestore Admin SDK: managed document store rather than SQL; artistIds and eventId preserve relations.
- Planned Firebase Authentication: managed identity rather than custom password storage.
- Planned owner-scoped documents and blocked browser access: simpler security than direct Firestore access.
- Planned deletion restrictions for referenced documents rather than cascading deletion; verify implementation during CRUD task.
