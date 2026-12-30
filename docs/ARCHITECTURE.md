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
- `frontend-routing-state` — `web/src/main.js` creates a Pinia instance per app.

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
- `seed-data` — Both seed writers use `api/scripts/seed-metadata.js` for strict comparison excluding only stored top-level `createdAt`. Only missing documents receive a server timestamp during parent-first creation in independent batches of up to 500. Reruns reconcile partial progress without modifying legacy records.
- `catalog-sorting-scroll` — The [cloud-only backfill](../README.md#creation-timestamp-migration) reads each complete collection even in preview. It copies snapshot `createTime` only for absent fields, guarding each update with snapshot `updateTime`. Batches of up to 400 commit independently. Failures including cleanup set a nonzero exit code and use fixed messages. These maintenance writes bypass the versions listener.
- `seed-data` — `api/integration/seed.js` verifies written records, recovery and ticket-to-event-to-artist navigation with separate disposable emulator runs. See the [seed-data test report](../work/done/seed-data/test-report.md).

- `authentication` — `config.js` validates explicit emulator or cloud settings before startup. `firebase-admin.js` lazily shares one Admin app for Auth and Firestore so both use the same project and health stays independent of service availability.
- `authentication` — `authentication.js` verifies one Bearer ID token before catalog reads and retains only UID and strict boolean admin status. Both roles share the existing schema, including seed records, without owner fields.
- `authentication` — `authorization.js` gates `GET /api/auth/admin` on the verified claim because client navigation and request-supplied roles cannot establish privilege.
- `realtime-updates` — Catalog transactions update a per-collection counter on `catalog_metadata/versions` and return its committed value in `Catalog-Version` so clients can reconcile mutation responses with snapshots.
- `realtime-updates` — Firestore rules allow authenticated document reads only at the versions path. Express remains the catalog data and mutation interface.
- `realtime-updates` — The session-owned listener coalesces version advances and invalidates affected catalog reads. Revision checks discard stale results, reset affected cursors and preserve draft edits.
- `authentication` — The operator CLI merges claims by UID to preserve other privileges. Serialize updates per UID. Standard token verification avoids a revocation lookup, so old claims can remain valid until expiry.
- `authentication` — The browser uses Firebase Auth only. SDK session persistence survives same-tab reloads and a single Pinia token observer keeps identity and role state current without app-managed token storage.
- `authentication` — Vue guards wait for session resolution and limit login returns to internal protected routes. The admin view requests server confirmation before displaying success.
- `authentication` — `web/src/api.js` sends tokens only to approved same-origin paths and rejects redirects to prevent leakage. Session changes invalidate pending reads and clear protected views to prevent stale data crossing accounts.

- `api-validation-crud` — `write-router.js` reuses token verification and strict boolean admin authorization before decoding or parsing all nine writes. This protects the shared catalog regardless of origin without ownership fields or migration.
- `api-validation-crud` — Route-local JSON parsing caps input at 1 MiB. Controlled failures use the existing single `error` field and unexpected storage errors return a fixed 500 message to keep SDK details private.
- `api-validation-crud` — `catalog-validation.js` reuses ID and date checks with field allowlists to avoid a new schema dependency. PATCH preserves omitted fields unlike PUT replacement, so the transaction must validate the merged record, including lineup size and uniqueness.
- `catalog-sorting-scroll` — `record-values.js` formats Admin timestamps from whole seconds and nanoseconds as UTC RFC 3339 strings with nine fractional digits. Missing or invalid legacy metadata projects as null. PATCH reads the timestamp from the transaction target and limits validation and updates to business fields. DELETE returns empty 204.
- `catalog-sorting-scroll` — `write-records.js` allocates one ID across transaction retries. POST creates the record with a server timestamp alongside the version update. One post-commit document read supplies only the resolved timestamp. The transaction supplies business fields, ticket summary and version even if another edit intervenes. A failed read, deletion or unresolved transform yields a safe 500 without replay. Reconcile manually before retrying.
- `api-validation-crud` — Transactions read the target for changes and deletions, and verify resulting parents through the artist level before creating or updating dependents. Reading the same parent that a competing deletion writes closes the race left by separate prechecks or blind batches.
- `api-validation-crud` — Restrict deletion with 409 to avoid cascaded loss or orphaned records. Operators must unlink dependents first. Default single-field indexes support `events.artistIds array-contains` and `tickets.eventId ==` queries limited to one match. Tickets have no dependents.
- `api-validation-crud` — Contention can trigger retries or failure, and disabled indexes can block deletion checks. Emulator races do not establish cloud timing or IAM. External Admin writes bypass this coordination. Writes omit the GET timeout because a timed-out commit could still succeed.
- `api-validation-crud` — The separate `seed-cloud.js` keeps the emulator guard intact and reuses deterministic validated Faker data. Cloud-only configuration, read-only preview, explicit project confirmation for writes and create-only batches protect existing data. The CLI closes Admin resources on exit. Independent batches allow partial completion, so serialize maintenance and reconcile with identical options.

- `frontend-crud` — `router.js` generates guarded `/actions/new` and `/:id/edit` routes under each collection. Dedicated pages support direct links and browser history without dialog focus management. The extra path segment keeps a literal ID of `new` reachable.
- `frontend-crud` — `App.vue` keys editors by session, route name and record. During same-account claim refresh it hides the controls while retaining the draft. Account changes and confirmed privilege loss discard the editor. Express remains authoritative.
- `frontend-crud` — `CatalogFormView.vue` owns the draft and original values locally so unsaved edits cannot leak into shared reads. `catalogForm.js` checks required values and builds a changed-fields-only PATCH. Reloading a pristine edit refreshes both values together while preserving dirty drafts.
- `frontend-crud` — `EventFields.vue` and `TicketFields.vue` share a searchable native `RelationshipPicker.vue`. Filtering complete parent lists in memory avoids new endpoints and dependencies at the current catalog size. The server validates references again at write time.
- `frontend-crud` — `api.js` uses current Firebase tokens and fixed same-origin paths for JSON POST and PATCH and bodyless DELETE. The client never retries an uncertain write automatically because the server may already have committed it.
- `frontend-crud` — The per-app Pinia store in `stores/catalog.js` serializes writes and increments a revision on success. `useRead.js` refetches active lists, details and choices and ignores superseded replies. Extra GETs avoid maintaining parallel optimistic caches.
- `frontend-crud` — `useMutation.js` checks the originating route and session before navigation or feedback. A dispatched write can still invalidate reads after navigation. `ReadView.vue` ties pending deletion to the confirmed collection and ID so another detail never inherits its status.
- `frontend-crud` — `DeleteRecord.vue` uses inline confirmation with initial focus on Cancel and focus restoration on dismissal. A 409 keeps the detail visible for explicit dependency changes. Form spacing lets keyboard and pointer users scroll actions above the fixed Auth emulator warning.

- `validation-feedback` — `catalogForm.js` returns errors by field so Vue can show multiple linked messages and focus the first invalid control. Reusing the existing form bindings avoids a library and gives more control than native popups, at the cost of managing interaction and focus explicitly.
- `validation-feedback` — `CatalogFormView.vue` checks native validity as input bubbles so Vue receives date and price edits first. Save and Cancel suppress primary mouse-down focus transfer so blur messages cannot move the buttons before the click.
- `validation-feedback` — After a 400, event and ticket editors refresh the full parent list. The extra GET identifies missing selections without parsing server prose or extending the API. Other rejections receive general guidance. Express validation and the data model stay unchanged.
- `validation-feedback` — `api.js` rechecks cancellation and authorization after pending claims resolve. `useMutation.js` offers catalog inspection for uncertain writes because replay could duplicate a committed change.
- `validation-feedback` — Pinia assigns each notice an owner so failed navigation cannot erase a later confirmation. Unlike timed alerts, these messages stay available for dismissal and require `ReadView.vue` to consume each notice once at its destination.

- `dashboard` — The protected `/dashboard` route uses three independent authenticated catalog reads through `useRead`. Complete lists support client-side totals and selective retries without a new API contract. The existing Pinia revision and session checks refresh readers after writes and discard obsolete responses.
- `dashboard` — The preview compares stored ISO dates with the browser's local calendar date, includes today and shows up to five events by ascending date then document ID.
- `event-sorting` — Task 10.b introduced single-field Events sorting with Date, Earliest first as the default. Task 11 extends the same comparator and catalog preference.
- `advanced-sorting` — `EventSortControls.vue` uses one editor for basic and advanced sorting so both share a single source of truth. The Pinia catalog store accepts one to four unique field/direction pairs, freezes a detached copy and retains the previous selection on invalid updates. Array order defines priority. Catalog revisions and navigation preserve the selection. Account changes and reload reset it.
- `advanced-sorting` — `ReadView.vue` derives the Events list from the complete authenticated API response. `eventSort.js` sorts a copy, comparing ISO dates, explicit type ranks and case-insensitive, accent-sensitive English text. Each direction applies to its own comparison. Ascending raw document ID resolves complete ties. Invalid comparator input falls back to the default. Dashboard computes its preview independently.
- `advanced-sorting` — Client sorting reuses full Events reads. Its cost grows with the collection as described in [technical debt](TECH_DEBT.md#open).
- `infinite-scroll` — The authenticated router validates page parameters and collection-specific cursors in `pagination.js`. For Artists and Tickets, `read-records.js` orders by Firestore document ID, resumes with `startAfter` and requests one extra document to detect another page. It validates relationships only for visible tickets. The cursor stores the last visible ID, so deleting that document does not prevent continuation.
- `infinite-scroll` — `useCatalogRead.js` shares one continuation request between the intersection observer and the manual button. It suppresses duplicate IDs, rejects repeated cursors and discards obsolete responses after navigation, session changes or catalog invalidation. Retry preserves earlier rows. Dashboard, Events and form selectors use separate full reads, so totals, sort order and available choices are independent of loaded pages.
- `ui-ux-polish` — `web/index.html` applies the stored theme before paint, defaulting to dark. Pinia reads that initial value and updates the page before attempting persistence so blocked storage cannot prevent switching.
- `ui-ux-polish` — Electric Night shares CSS tokens, local fonts, Lucide icons and deterministic `EntityImage` artwork so cards and details work without an image service.
- `ui-ux-polish` — `AppNavbar` manages responsive navigation and focus. `LiveStatus` exposes listener recovery across routes and `ReadState` keeps loading, empty and retry feedback consistent.
- `ui-ux-polish` — Ticket reads, including pages, and successful POST and PATCH responses reuse validated event data for a response-only `event` summary (name, venue, date and type). This avoids additional reads and leaves Firestore documents and write inputs unchanged.
- `ui-ux-polish` — `useCatalogRead.js` refreshes visible ticket lists and details on event changes. Grouping event and ticket notifications avoids duplicate requests in a batch while keeping draft and dashboard ticket reads independent.

## Planned decisions

- Consider verified UID ownership for future personal data such as favorites, saved events and My Tickets.
