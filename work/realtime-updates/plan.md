---
task: realtime-updates
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Task 13 — Real-Time Updates

## Summary

Publish one counter change in the catalog transaction. Use one authenticated browser listener to turn confirmed counter advances into collection-specific Express refreshes. Initial reads wait briefly for a server baseline, and successful local writes acknowledge their exact committed version. Keep Task 12 list behavior and the existing edit workflow.

## Context

- `api/src/write-records.js` validates relationships within a transaction and returns the committed projection. `write-router.js` handles response status and representation. Preserve the authorization gates and write and read response bodies (API-1, SEC-1, DATA-1).
- The authenticated read API returns relationship IDs and validates parent records. Parent names are only consumed through the form's dedicated choices request. An Artist rename refreshes Artists and Artist choices, for example, while Event and Ticket API projections still contain the same IDs.
- `App.vue` lives across navigation, the auth store tracks identity separately from claim refresh, and `stores/catalog.js` already owns mutation lifecycle and invalidation. `useRead.js` serves the Dashboard and form; `useCatalogRead.js` serves catalog lists and details.
- Task 12 retained cursor paging for Artists and Tickets and full reads for Events, Dashboard, and selectors. `web/src/api.js` uses relative same-origin requests and `vite.config.js` proxies `/api` in development and preview.

## Files

| Step | File | Action and purpose |
| --- | --- | --- |
| 1 | `api/src/write-records.js` | Modify. Atomically increment the relevant counter and return the exact committed version to the router. |
| 1 | `api/src/write-router.js` | Modify. Set `Catalog-Version` on successful mutations and preserve existing bodies and statuses. |
| 1 | `firestore.rules` | Modify. Permit authenticated `get` only on the exact metadata path. |
| 1 | `api/test/write-router.test.js` | Modify. Assert success header and absence on errors. |
| 1 | `api/integration/firestore-rules.js` | Modify. Extend real/demo identity coverage to metadata and all catalog collections. |
| 1 | `api/integration/write-api.js` | Modify. Verify transactional metadata through Express across CRUD, errors, and concurrency. |
| 1 | `api/integration/write-records.js`, `api/integration/pagination.js` | Modify. Adapt callers to use the internal committed `record` while preserving current assertions. |
| 2 | `web/src/firebase-catalog.js` | Create. Connect the existing Firebase app's Firestore client and expose the document subscription. |
| 2 | `web/src/catalog-realtime.js` | Create. Coordinate one session's baseline, missed changes, pending refreshes, and listener disposal. |
| 2 | `web/src/stores/catalog.js`, `web/src/App.vue` | Modify. Own session start and cleanup, invalidate resources, and offer resubscription on terminal errors. |
| 2 | `web/src/api.js` | Modify. Carry validated version acknowledgements on successful writes and fetch current catalog data on reads. |
| 2 | `web/src/useRead.js`, `web/src/useCatalogRead.js` | Modify. Watch the revision of the requested resource and preserve per-request cancellation. |
| 2 | `web/test/CatalogRealtime.test.js`, `web/test/FirebaseCatalog.test.js` | Create. Exercise real lifecycle logic with mocked subscriptions and configuration. |
| 2 | `web/test/Api.test.js`, `web/test/CatalogStore.test.js`, `web/test/AuthNavigation.test.js` | Modify. Verify the header, resource-scoped refresh and active listener identity lifecycle with offline SDK mocks. |
| 3 | `web/src/useRead.js`, `web/src/useCatalogRead.js`, `web/src/views/CatalogFormView.vue`, `web/src/views/ReadView.vue` | Modify. Refresh mounted consumers while preserving cursors, controls, delete feedback, and draft inputs as described below. |
| 3 | `web/test/ReadView.test.js`, `web/test/DashboardView.test.js`, `web/test/CatalogForms.test.js`, `web/test/Relationships.test.js` | Modify. Keep mounted tests offline and verify affected surfaces, preserved choices/preferences and invalidated requests. |
| 3 | `api/integration/read-ui.js`, `web/test/ReadIntegration.test.js` | Modify. Use the existing emulator Admin fixture for a remote mutation affecting the mounted Vue reader and keep the existing integration compatible with the new transport. |
| 1–3 | `work/realtime-updates/dev-log.md`, `work/realtime-updates/tech-debt.md` | Create during development. Follow the repository templates for measured increments and limitations. |
| 4 | `work/realtime-updates/test-report.md` | Create during Task Testing. Record the actual browser run, exact test outcomes and handoff. |

## Steps

### Step 1. Publish versions through Express and scope the rules

1. Define the fixed reference and map validated collections to `artistsVersion`, `eventsVersion`, and `ticketsVersion`. Finish existing validation, reference checks and transaction reads before any queued write. Read the metadata once on the successful path inside the same transaction. Treat absent counters as zero and reject malformed stored values, negative counters, or overflow. Queue the catalog write and a merged metadata set, initializing the supported fields on the first write. The successful retried transaction returns `{ record, version }` for create/edit and `{ version }` for delete. Both pending writes must commit together (DATA-1).
2. Set `Catalog-Version` from the exact committed counter in successful responses. Keep POST 201 and PATCH 200 projections and empty DELETE 204. Leave error bodies, validation order, and authentication/authorization unchanged. The public header contains only a counter. Reading a subsequent metadata value after commit cannot safely identify this write if another administrator wins that race. Same-origin browser requests already expose the response header (API-1, SEC-1).
3. Keep the existing deny-all rule and add the following exception (SEC-1). Verify it before any cloud handoff.

```text
match /catalog_metadata/versions {
  allow get: if request.auth != null;
}
```

### Step 2. Establish the listener and deliver targeted invalidation

1. Use `browserAuth().app` so Firestore and Auth have the same project and session. On the existing Auth emulator configuration connect Firestore to `127.0.0.1:8080` once per SDK instance before any Firestore operation. In cloud mode use the same validated Firebase app without an emulator. Subscribe to the fixed document with `onSnapshot` and `includeMetadataChanges: true`. Consume server-confirmed snapshots only. Missing document and unset fields represent zero. Ignore or safely report malformed metadata without exposing internals. Keep other Firestore access in Express (SEC-1).
2. Start the coordinator from the app shell after Auth is ready with a signed-in identity. Use the existing auth generation and current UID as ownership guards. The existing synchronous generation reset disposes the old subscription, timers, and waits before stale work can publish, and the next start observes the new signed-in user and settled reactive state. Do not restart on navigation, token refresh, or same-account admin-claim changes. Unmount/store disposal also stops the coordinator. Keep same-account demotion's existing write/notice cancellation.
3. Gate initial catalog requests for at most 250 ms from listener attachment. A first authoritative snapshot normally records the starting counters and releases the reads without invalidating. Start the gate before app children request data. If it times out or listener setup fails, release the existing reads and track which collection GETs actually started without a baseline. When the first authoritative snapshot eventually arrives, reconcile the touched resources with nonzero counters that have not been covered by another acknowledged refresh. This is the only intended initial backfill. Missing metadata is a real server baseline of zero, so its subsequent creation invalidates the first changed collection. Recheck identity, resource revision and request cancellation after waiting before dispatching the GET. A successful write acknowledges a version even when the baseline is pending.
4. Keep a last reconciled counter and pending observed counter per resource. After bootstrap, compare authoritative snapshots against the counter already reconciled or pending. Collect advances in a single non-sliding 100 ms window and publish at most one revision per affected resource per flush. Keep counters across SDK reconnects and explicit retry in the same auth session. Ordinary connectivity recovery uses Firestore's reconnect. A terminal listener error releases waiting reads and offers a small nonblocking retry in the authenticated app shell. Retry replaces the subscription and compares the new server snapshot with the last known counters. Use session and subscription ownership checks on every callback and timer. No retry loop is needed.
5. On a successful local write, parse a positive safe integer header on the same-origin response, for 204 as well as JSON responses. Immediately reconcile the larger of the exact committed counter and any queued snapshot for that resource. If the watch notification was already flushed, the version is covered and requires no second revision. If the response wins, an equal or older snapshot is covered, while a later version is still processed. A missing or malformed response header falls back to one local resource invalidation without falsely advancing the version, and leaves the listener operational. Failed writes never acknowledge a version. Retain the current mutation/navigation/notice and stale-operation behavior (JS-1, API-1).
6. Expose a reactive revision per collection in Pinia. Ordinary invalidation targets one resource, while identity reset and existing global manual invalidation reset all applicable readers. Readers capture the relevant revision, generation and route/request cancellation. Use `cache: 'no-store'` on catalog GETs so read refreshes always reconcile through Express. No catalog GET calls Firestore from the browser.

```text
observe(resource, version): queue only when version exceeds covered and queued
flush(resource): advance covered to queued before invalidating the resource once
acknowledge(resource, committed): queue committed if new, then flush that resource
```

### Step 3. Preserve current views during refresh

1. A paginated Artist or Ticket invalidation aborts the old traversal and starts at page one with fresh cursor/ID sets. Old page promises and disconnected intersection callbacks cannot append to the new list. Reuse the current 20-row page and loading/retry rules. Events still use the whole response and the Pinia sort preference. Dashboard refreshes each affected section independently and recalculates upcoming events when Events changes.
2. For same-resource background reloads of an already loaded unpaginated list or detail, retain mounted data and controls until the replacement settles. Keep the existing loading behavior for first entry, identity/route changes and explicit retries. A detail 404 replaces the data with the current missing state and list link. Do not let a refresh interfere with pending delete feedback or reuse a previous identity's rows. Scope the stale-delete refresh to its collection.
3. Keep form inputs and the original PATCH baseline while the draft is edited, invalid native date/price input is present, or a save is pending. Apply the newest record to a pristine edit form only after the replacement detail succeeds, without clearing the draft at loading time. Fetch complete choices from the existing parent endpoint and preserve selected IDs and search text through refresh, using current unavailable-option feedback when a choice disappears. If the edited record was deleted remotely, keep an existing draft visible, explain the deletion with the existing missing-state wording/link, and disable saving. Initial missing records still use the existing safe return.

### Step 4. Verify the reviewed application

Drive the real local UI in separate Chromium browser contexts with independent Firebase Auth persistence. Start from known fixtures and a disposable project. Make Admin create, edit and delete temporary Artists, Events, and Tickets through the app or authenticated Express API. Confirm version changes and have the open User views show the committed result via fresh, targeted Express GETs without navigation or reload. Include paged refresh and an Event sort selection, Dashboard and detail deletion, offline/reconnect, unsaved edits from a separate admin identity, and logout/switch behavior. Use the Task 12 harness patterns with a network allowlist limited to the local web/API and Auth and Firestore emulator origins. Track created IDs before response assertions, use bounded waits, and close browser contexts, Firebase clients and processes in cleanup.

## Interfaces and data

- `catalog_metadata/versions` contains `artistsVersion`, `eventsVersion`, and `ticketsVersion` as nonnegative integers. Only catalog API transactions increment them. Existing records stay readable without metadata or migration.
- `Catalog-Version: <positive integer>` reports the mutated resource's exact committed version on successful authenticated POST/PATCH/DELETE responses. No change to endpoints, request shape, status codes, or response bodies.
- Reuse the current Firebase mode and local emulator endpoints. No new dependencies, indexes, or environment keys. Manual cloud rule publication can use Firebase Console → Firestore Database → Rules → Publish after local testing and student verification.

## Tests

| ID | Type and file | Coverage | Requirements |
| --- | --- | --- | --- |
| T1 | API router test and `api/integration/write-api.js` | All nine operation/counter combinations, absent metadata, exact header and unchanged response bodies, unchanged counters after unauthorized, invalid, missing, conflict and rejected relationship writes, and concurrent same- and cross-collection successful mutations. Assert distinct acknowledged versions and final deltas. | R1, R2 |
| T2 | Emulator `api/integration/firestore-rules.js` | Both authenticated roles can get and listen to the exact path (including when initially absent); guest gets/listens, sibling reads, metadata list/writes, and catalog get/list/create/update/delete are denied. Assert real Admin SDK operations still succeed. | R2, R7 |
| T3 | Mocked `web/test/FirebaseCatalog.test.js`, `CatalogRealtime.test.js`, `Api.test.js`, `CatalogStore.test.js`, `AuthNavigation.test.js` | Authenticated start, stable attachment, logout/disposal/identity replacement, both snapshot/ack orderings, newer concurrent snapshots, rapid updates, cache and initial race including startup timeout, reconnect and terminal recovery, and failure/stale response isolation. Unit/mounted tests stub SDK subscriptions and transport. | R3, R5, R6, R7 |
| T4 | Mounted `web/test/ReadView.test.js`, `DashboardView.test.js`, `CatalogForms.test.js` | Reset stale cursor and retain infinite scroll, no duplicate records, sort selection, targeted totals and upcoming events, deleted detail, clean versus dirty drafts and choices, ongoing CRUD feedback. | R3, R4, R5 |
| T5 | Emulator/mounted `api/integration/read-ui.js` and `web/test/ReadIntegration.test.js` | A real separate Admin API identity changes records while a regular Vue session receives its snapshot and updates via authenticated Express GETs. Use `withIdentity(true, ...)` within the fixture callback, transfer the disposable token only to the loopback test process, and never print it. Keep existing linked CRUD and cleanup checks. | R1–R8 |
| T6 | Actual browser plus full regressions in Task Testing | Run Step 4 and capture evidence separately from mocked/mounted tests. Run build and all existing suites. | R1–R8 |

Use the established local Node 22.18.x, Java 21+, Firebase CLI and Playwright/Chromium setup documented in the Task 12 report. In a clean copy without personal environment files set the browser's checked-in emulator example settings. Run `npm --prefix api ci`, `npm --prefix web ci --include=optional`, `npm --prefix api test`, `npm --prefix web test`, and `npm --prefix web run build`. No lint command is configured.

Using the local API emulator example settings, run each script with `firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/<entry>"` in a fresh emulator session. Entries are `scripts/check-firestore.js`, `integration/auth.js`, `integration/firestore-rules.js`, `integration/write-records.js`, `integration/write-api.js`, `integration/read-api.js`, `integration/read-ui.js`, `integration/pagination.js`, and `integration/seed.js` with `full`, `recovery`, or `browse` as separate runs. Run the existing opt-in offline seed test separately with `GIGTRACK_SEED_OFFLINE=1` and the Firestore emulator stopped. Never load cloud credentials or connect to a real project (TEST-1, SEC-1).

## Size, limits and handoff

| Increment | Estimated changed production lines | Production files | New runtime dependencies |
| --- | ---: | ---: | ---: |
| 1. Atomic publication and rules | 65 | 3 | 0 |
| 2. Browser lifecycle and targeted revisions | 275 | 7 | 0 |
| 3. Consumer refresh behavior | 115 | 4 | 0 |

Each increment fits the task budget. No implementation placeholders or parallel modes are planned. Record actual changed lines and test outcomes in the dev log. The shared counter document adds one transaction read and one write per successful mutation, plus transaction retry costs under contention. One active snapshot target per signed-in app receives an initial read and metadata document changes, with possible additional reconnect reads. The exact-path rule needs no extra document lookup. Affected views still pay their existing catalog and relationship read costs, bounded for paginated lists. Direct console changes, seeds, and other writes outside the API do not publish; counters are application-maintained and must not be reset during operation. Capture this and the cloud and two-session verification steps in the test report.

Next phase is independent plan critique after the student's manual plan commit.
