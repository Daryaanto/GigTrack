---
task: realtime-updates
artifact: plan
version: 2
scope_version: 1
answers_critique_round: 1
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
| 2 | `web/src/stores/catalog.js`, `web/src/useRead.js`, `web/src/useCatalogRead.js` | Modify. Scope local invalidation and stale checks by collection, retain mounted consumers and bound failed refresh retries. |
| 2 | `web/src/views/CatalogFormView.vue`, `web/src/components/RelationshipPicker.vue`, `web/src/views/ReadView.vue` | Modify. Guard retained editors, surface unavailable selections, target stale deletes and allow detail retry. |
| 2 | `web/test/CatalogStore.test.js`, `web/test/ReadView.test.js`, `web/test/DashboardView.test.js`, `web/test/CatalogForms.test.js`, `web/test/Relationships.test.js` | Modify. Test local writes, scoped invalidation and consumer safeguards through existing entry points. |
| 3 | `web/src/firebase-catalog.js`, `web/src/catalog-realtime.js` | Create. Connect the existing app to the metadata listener and coordinate baselines, acknowledgements, bursts and disposal. |
| 3 | `web/src/stores/catalog.js`, `web/src/App.vue`, `web/src/api.js` | Modify. Attach and retry per session, gate GETs, parse committed versions and feed Step 2 invalidation. |
| 3 | `web/test/CatalogRealtime.test.js`, `web/test/FirebaseCatalog.test.js` | Create. Exercise real lifecycle logic with mocked subscriptions and configuration. |
| 3 | `web/test/Api.test.js`, `web/test/AuthNavigation.test.js`, `web/test/App.test.js` and Step 2 mounted suites | Modify. Test header and session ownership. Stub the subscription in every offline App mount, emitting an immediate authoritative baseline and returning a disposer. |
| 3 | `api/integration/read-ui.js`, `web/test/ReadIntegration.test.js` | Modify. Exercise the real transport and separate Admin mutation in the mounted reader. |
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

### Step 2. Make existing local invalidations selective and safe for mounted views

1. Give Pinia a reactive revision per collection. A successful write and stale-delete 404 call `invalidate(resource)`. Preserve no-argument global invalidation for manual refresh and resets. Switch both store loaders and both composables' watchers and stale checks together. Capture resource, ID, revision, generation and abort signal. Keep demotion and identity safeguards. Update store assertions and the Dashboard write regression here. Require one write plus exactly one GET for its collection. Keep the pending Events GET alive through the Artist write, expect Events loading until the Event write supersedes it, then reject its late result and verify totals and preview.
2. On Artist/Ticket list invalidation abort the traversal, discard cursor and ID sets, and restart at page one. Keep the 20-row page, observer ownership, duplicate suppression and manual continuation retry. For the same route, generation and resource, retain loaded full lists and details during revision refresh, marking them refreshing. Keep Events controls and sort criteria mounted. Preserve initial loading and clear previous data on route or session changes. A settled detail 404 shows the existing missing state and link. Preserve pending delete feedback.
3. Treat each revision as a request to refresh. Each mounted reader owns completion independently. On a revision change (including during an initial GET), retry a failed replacement GET returning `error` once after 1 second within that same watcher invocation. Reuse its controller and recheck ownership before dispatch and publication. Clear the timer on cleanup, newer revision, navigation, explicit retry or identity change. Exclude continuations, cancellations, auth failures, 404s and writes. After exhaustion show the existing error with explicit Retry, including on details and retained editors. Manual retry starts an ordinary read. No timer is rearmed by a retry or equal snapshot.
4. Keep an existing draft and picker mounted throughout reloads. Remove the loading-time baseline reset. Disable the fieldset and guard `save()` while saving, while the store has a pending write or while the current edit detail is unresolved. Compare the loaded revision with the current one synchronously so clearing pending cannot unlock the reopened editor before its replacement GET completes. On success update baseline and draft together only if pristine, with no native bad input or active save. Preserve dirty values and their original PATCH baseline. On failure retain the draft with Retry outside disabled controls. On remote deletion retain the draft read-only with missing feedback and list link. Preserve initial missing and existing mutation failure handling.
5. Refresh full parent choices independently. Preserve search and selected IDs, including through an own-record refresh with only search text changed. In RelationshipPicker render unavailable selected IDs even for a successful empty list, retaining the empty message and Retry. Keep removal for multiple selections and allow replacement when choices return. Preserve validation and block submission with missing parents. Exercise these paths with local writes and explicit invalidation before activating snapshots.

### Step 3. Establish the listener and deliver targeted invalidation

1. Use `browserAuth().app` so Firestore and Auth have the same project and session. On the existing Auth emulator configuration connect Firestore to `127.0.0.1:8080` once per SDK instance before any Firestore operation. In cloud mode use the same validated Firebase app without an emulator. Subscribe to the fixed document with `onSnapshot` and `includeMetadataChanges: true`. Consume server-confirmed snapshots only. Missing document and unset fields represent zero. Ignore or safely report malformed metadata without exposing internals. Keep other Firestore access in Express (SEC-1).
2. Start the coordinator from the app shell after Auth is ready with a signed-in identity. Use the existing auth generation and current UID as ownership guards. The existing synchronous generation reset disposes the old subscription, timers, and waits before stale work can publish, and the next start observes the new signed-in user and settled reactive state. Do not restart on navigation, token refresh, or same-account admin-claim changes. Unmount/store disposal also stops the coordinator. Keep same-account demotion's existing write/notice cancellation.
3. Gate initial catalog requests for at most 250 ms from listener attachment. A first authoritative snapshot normally records the starting counters and releases the reads without invalidating. Start the gate before app children request data. If it times out or listener setup fails, release the existing reads and track which collection GETs actually started without a baseline. When the first authoritative snapshot eventually arrives, reconcile the touched resources with nonzero counters that have not been covered by another acknowledged refresh. This is the only intended initial backfill. Missing metadata is a real server baseline of zero, so its subsequent creation invalidates the first changed collection. Recheck identity, resource revision and request cancellation after waiting before dispatching the GET. A successful write acknowledges a version even when the baseline is pending.
4. Keep a last dispatched counter and pending observed counter per resource. After bootstrap, compare authoritative snapshots against the counter already dispatched or pending. Collect advances in a single non-sliding 100 ms window and publish at most one revision per affected resource per flush. Keep counters across SDK reconnects and explicit retry in the same auth session. Ordinary connectivity recovery uses Firestore's reconnect. A terminal listener error releases waiting reads and offers a small nonblocking retry in the authenticated app shell. Retry replaces the subscription and compares the new server snapshot with the last known counters. Use session and subscription ownership checks on every callback and timer. No retry loop is needed.
5. On a successful local write, parse a positive safe integer header on the same-origin response, for 204 as well as JSON responses. Immediately reconcile the larger of the exact committed counter and any queued snapshot for that resource. If the watch notification was already flushed, the version is covered and requires no second revision. If the response wins, an equal or older snapshot is covered, while a later version is still processed. A missing or malformed response header falls back to one local resource invalidation without falsely advancing the version, and leaves the listener operational. Failed writes never acknowledge a version. Retain the current mutation/navigation/notice and stale-operation behavior (JS-1, API-1).
6. Set `cache: 'no-store'` on catalog GETs. Gate both store loaders before dispatch. Feed the Step 2 invalidation path from both acknowledgements and snapshots. A dispatched version deduplicates notifications only. It never suppresses a reader's outstanding retry. A newer revision supersedes that retry and starts its own read. No catalog GET calls Firestore from the browser.

```text
observe(resource, version): queue only when version exceeds dispatched and queued
flush(resource): if queued > dispatched, set dispatched = queued, clear queued and invalidate(resource) once
acknowledge(resource, committed): queue committed if new, then flush that resource
```

7. In this increment install all offline App subscription stubs and update fetch expectations. In the real mounted integration allow only the local Firestore emulator transport alongside existing loopback destinations. Keep the linked CRUD stale-parent 400 deterministic by holding delivery of that deletion notification to the reader until the stale submission reaches Express, then releasing it and checking validation and recovery. Leave the separate real-time scenario unimpeded.

### Step 4. Verify the reviewed application

Drive the real local UI in separate Chromium browser contexts with independent Firebase Auth persistence. Start from known fixtures and a disposable project. Make Admin create, edit and delete temporary Artists, Events, and Tickets through the app or authenticated Express API. Confirm version changes and have the open User views show the committed result via fresh, targeted Express GETs without navigation or reload. Include paged refresh and an Event sort selection, Dashboard and detail deletion, offline/reconnect, unsaved edits from a separate admin identity, and logout/switch behavior. Use the Task 12 harness patterns with a network allowlist limited to the local web/API and Auth and Firestore emulator origins. Track created IDs before response assertions, use bounded waits, and close browser contexts, Firebase clients and processes in cleanup.

## Interfaces and data

- `catalog_metadata/versions` contains `artistsVersion`, `eventsVersion`, and `ticketsVersion` as nonnegative integers. Only catalog API transactions increment them. Existing records stay readable without metadata or migration.
- `Catalog-Version: <positive integer>` reports the mutated resource's exact committed version on successful authenticated POST/PATCH/DELETE responses. No change to endpoints, request shape, status codes, or response bodies.
- Reuse the current Firebase mode and local emulator endpoints. No new dependencies, indexes, or environment keys. Manual cloud rule publication can use Firebase Console → Firestore Database → Rules → Publish after local testing and student verification.

## Tests

| ID | Type and file | Coverage | Requirements |
| --- | --- | --- | --- |
| T1 | API router test and `api/integration/write-api.js` | All nine operation/counter combinations, absent metadata, exact header and unchanged response bodies, unchanged counters after unauthorized, invalid, missing, conflict and rejected relationship writes, and concurrent same- and cross-collection successful mutations. Assert distinct acknowledged versions within each collection and exact final deltas. Equal values across collections are valid. | R1, R2 |
| T2 | Emulator `api/integration/firestore-rules.js` | Both authenticated roles can get and listen to the exact path (including when initially absent); guest gets/listens, sibling reads, metadata list/writes, and catalog get/list/create/update/delete are denied. Assert real Admin SDK operations still succeed. | R2, R7 |
| T3 | Mocked `web/test/FirebaseCatalog.test.js`, `CatalogRealtime.test.js`, `Api.test.js`, `CatalogStore.test.js`, `AuthNavigation.test.js` | Authenticated start, stable attachment, logout/disposal/identity replacement, both snapshot/ack orderings, newer concurrent snapshots, rapid updates, cache and initial race including startup timeout, reconnect and terminal recovery, and failure/stale response isolation. With fake time advance a counter, fail its GET, deliver the same snapshot and acknowledgement, then restore Express. Assert one timed retry updates the DOM without a new mutation or redundant GET. | R3, R5, R6, R7 |
| T4 | Mounted `web/test/ReadView.test.js`, `DashboardView.test.js`, `CatalogForms.test.js`, `Relationships.test.js` and store tests | Reset stale cursor and retain infinite scroll, no duplicate records, sort selection, targeted totals and upcoming events, deleted detail, clean versus dirty drafts and choices, ongoing CRUD feedback. Test bounded retry exhaustion, manual recovery and cancellation on supersession, logout and navigation. Check the reopened disabled fieldset and direct submit guard through the pending GET and next PATCH diff. Cover search-only pristine edits, bad native inputs, deleted drafts and missing selections among remaining choices and after the last parent disappears. | R3, R4, R5 |
| T5 | Emulator/mounted `api/integration/read-ui.js` and `web/test/ReadIntegration.test.js` | A real separate Admin API identity changes records while a regular Vue session receives its snapshot and updates via authenticated Express GETs. Use `withIdentity(true, ...)` within the fixture callback, transfer the disposable token only to the loopback test process, and never print it. Only run this scenario under `GIGTRACK_CRUD_INTEGRATION=1` with the Admin fixture required there. Keep `seed browse` independent. Observe the actual listener callback through a forwarding test spy. Wait for the authoritative baseline and settled initial GET and DOM before mutating. Assert the advance, subsequent targeted authenticated GET and changed DOM on the unchanged route. Restore fixtures and retain linked CRUD and cleanup checks. | R1–R8 |
| T6 | Actual browser plus full regressions in Task Testing | Run Step 4 and capture evidence separately from mocked/mounted tests. Run build and all existing suites. | R1–R8 |

Run both regression suites and the build for every increment, plus T1–T2 in Step 1, T4 and the existing mounted integration in Step 2, and T3–T5 including seed browse in Step 3. Repeat the full matrix in Task Testing (TEST-1).

Use the established local Node 22.18.x, Java 21+, Firebase CLI and Playwright/Chromium setup documented in the Task 12 report. In a clean copy without personal environment files set the browser's checked-in emulator example settings. Run `npm --prefix api ci`, `npm --prefix web ci --include=optional`, `npm --prefix api test`, `npm --prefix web test`, and `npm --prefix web run build`. No lint command is configured.

Using the local API emulator example settings, run each script with `firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/<entry>"` in a fresh emulator session. Entries are `scripts/check-firestore.js`, `integration/auth.js`, `integration/firestore-rules.js`, `integration/write-records.js`, `integration/write-api.js`, `integration/read-api.js`, `integration/read-ui.js`, `integration/pagination.js`, and `integration/seed.js` with `full`, `recovery`, or `browse` as separate runs. Run the existing opt-in offline seed test separately with `GIGTRACK_SEED_OFFLINE=1` and the Firestore emulator stopped. Never load cloud credentials or connect to a real project (TEST-1, SEC-1).

## Size, limits and handoff

| Increment | Estimated changed production lines | Production files | New runtime dependencies |
| --- | ---: | ---: | ---: |
| 1. Atomic publication and rules | 65 | 3 | 0 |
| 2. Selective local refresh and consumer safeguards | 225 | 6 | 0 |
| 3. Listener, startup gate and write acknowledgements | 260 | 5 | 0 |

## Placeholders and tech debt

Each increment fits the task budget. No implementation placeholders or parallel modes are planned. Record actual changed lines and test outcomes in the dev log.

## Risks

After two failed refresh attempts the view needs explicit Retry or a newer revision. A single delayed retry bounds extra API reads during recovery. The shared counter document adds one transaction read and one write per successful mutation, plus transaction retry costs under contention. One active snapshot target per signed-in app receives an initial read and metadata document changes, with possible additional reconnect reads. The exact-path rule needs no extra document lookup. Affected views still pay their existing catalog and relationship read costs, bounded for paginated lists. Direct console changes, seeds, and other writes outside the API do not publish; counters are application-maintained and must not be reset during operation. Capture this and the cloud and two-session verification steps in the test report.

## Changes since the previous version

- C1 separates notification deduplication from per-reader completion and adds bounded and manual recovery checks.
- C2 moves selective local invalidation, mounted-view safeguards and their regressions ahead of listener activation. Offline stubs accompany activation. Both increments were re-estimated.
- C3 keeps the editor mounted and guarded until refresh settles and covers unavailable selections even with no remaining parents.
- T1 compares acknowledgements per collection. T5 isolates the Admin scenario from seed browse and establishes the baseline and initial DOM before mutation.

Next phase is independent plan critique after the student's manual plan commit (GIT-1).
