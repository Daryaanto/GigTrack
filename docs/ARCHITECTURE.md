# Architecture

## Implemented

- `express-foundation` — The private ES module package in `api/` uses Express 5 for HTTP routing. The lockfile makes clean installs reproducible.
- `express-foundation` — `api/src/app.js` exports the app without binding a socket so the HTTP integration test can use an ephemeral port. Only `api/src/server.js` binds the local server to loopback.
- `environment-config` — The npm startup scripts use Node's `--env-file-if-exists` to load optional `api/.env` settings while preserving process overrides without adding a dependency.
- `environment-config` — `api/src/config.js` defaults a missing PORT to 3000 and validates supplied values before binding. The predev script runs the same check so an invalid port cannot leave a watcher running.
- `express-foundation` — Public `GET /api/health` returns a constant JSON response to check process liveness independently of storage and authentication. Express handles unmatched routes with its default 404.
- `request-logging` — `api/src/app.js` registers `logRequest` before routing so the same middleware observes both matched routes and default 404s.
- `request-logging` — `api/src/request-logging.js` captures the method and query-free path at entry. A one-time `finish` listener adds the final status and monotonic elapsed milliseconds, limiting each stdout record to four fields without storing request data.
- `vue-foundation` — The private Vue 3 package in `web/` has its own lockfile so developers can install and run it independently of Express.
- `vue-foundation` — `web/src/main.js` mounts `App.vue` on `#app` in `web/index.html` so the home page renders without API requests.
- `vue-foundation` — Vite and Vitest share the Vue plugin in `web/vite.config.js` so the jsdom integration tests compile the same Vue components as the production build.
- `frontend-routing-state` — `web/src/router.js` uses Vue Router with HTML5 history for direct links and browser navigation. Hosts must serve `index.html` for client routes on refresh.
- `frontend-routing-state` — `App.vue` keeps navigation and the theme button outside `RouterView` so they remain available on Home, About and the missing-page view. The catch-all route preserves the requested URL.
- `frontend-routing-state` — `web/src/main.js` creates a Pinia instance per app. The store in `web/src/stores/theme.js` keeps the theme in memory so it survives navigation and resets to light on reload.

- `firestore-setup` — `api/src/firestore.js` opens a named Firebase Admin app on demand only for `demo-gigtrack` at `127.0.0.1:8080` to prevent cloud access and keep startup independent of storage.
- `firestore-setup` — `api/scripts/check-firestore.js` reads one random missing document and closes the app under a 10-second timeout to verify connectivity without changing data.
- `firestore-setup` — Root `firebase.json` loads `firestore.rules` in the emulator to deny direct client reads and writes recursively. Admin bypasses these rules, so Express must enforce authorization.
- `firestore-setup` — `api/integration/firestore-rules.js` uses temporary fixtures and simulated clients to verify exact denials at two depths without introducing an application schema or browser SDK dependency.

- `read-functionality` — `api/src/read-router.js` validates IDs on six fixed GET routes and limits each read to 10 seconds so storage failures produce safe JSON errors while health stays independent. SDK work may continue after timeout.
- `read-functionality` — `api/src/read-records.js` shares a lazy Admin connection across concurrent requests and returns only document IDs and approved fields to exclude private or spoofed values.
- `read-functionality` — Artists have names, events have names, venues, types, dates and `artistIds`, and tickets have prices and an `eventId`. Batched lookups reject broken references through both levels while preserving artist order and duplicates.
- `read-functionality` — Six named routes share `ReadView.vue` and `useRead.js` to fetch through Express after navigation, encode IDs once and ignore superseded responses.
- `read-functionality` — Vite proxies the API path segment to loopback in development and preview using `PORT` or 3000 so relative requests work without intercepting routes such as `/apiary`.
- `read-functionality` — `api/integration/read-fixtures.js` checks for empty collections and verifies targeted cleanup so real HTTP and mounted Vue tests leave no sample data behind.

- `vue-scaffold-compliance` — After Task 4, GigTrack migrated from the manual Task 2.a setup to an [official create-vue scaffold](../work/done/vue-scaffold-compliance/scaffold.md) to meet the generator requirement while preserving the existing views, router factory and per-app Pinia.
- `vue-scaffold-compliance` — Vite and `web/jsconfig.json` map `@` to `web/src` so the build and editor resolve the same `@/App.vue` import at startup.
- `vue-scaffold-compliance` — `web/vitest.config.js` merges Vite settings and sets the web root and jsdom environment so tests share the Vue plugin and alias while retaining default test discovery.

- `seed-data` — `api/scripts/seed.js` is an explicit CLI that reuses the local-only Admin guard and bounds each storage operation to 10 seconds so seeding stays independent of Express startup and unavailable storage fails promptly.
- `seed-data` — `api/scripts/seed-data.js` uses dev-only Faker 9.9.0, a fixed UTC reference date and IDs derived from the normalized options to reproduce records across reruns and give each configuration distinct paths.
- `seed-data` — Offline validation checks the existing `artistIds` and `eventId` references so generated records work with the existing API and Vue views without schema changes.
- `seed-data` — `api/scripts/seed-store.js` compares complete documents before writing and creates only missing records in parent-first batches of up to 500 so existing data is preserved. Batches commit independently and an identical rerun reconciles partial progress.
- `seed-data` — `api/integration/seed.js` verifies written records, recovery and ticket-to-event-to-artist navigation with separate disposable emulator runs. See the [seed-data test report](../work/done/seed-data/test-report.md).

## Planned decisions

- Centralize validation and authorization in the Express API to prevent direct browser writes.
- Enforce `artistIds` and `eventId` relationships on future writes to prevent dangling references.
- Planned Firebase Authentication: managed identity rather than custom password storage.
- Scope documents to owners and verify identity and ownership in Express. Cloud Admin access will require Application Default Credentials and IAM permissions.
- Planned deletion restrictions for referenced documents rather than cascading deletion; verify implementation during CRUD task.
