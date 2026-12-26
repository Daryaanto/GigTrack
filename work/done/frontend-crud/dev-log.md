---
task: frontend-crud
artifact: dev-log
plan_version: 1
round: 3
status: done
---

# Development log: frontend-crud

Plan 6fc3d3e approved in 4880fa8.

## Increment 1: Authenticated transport

- Commit: `e549a02` Add authenticated catalog mutations and shared record validation
- `web/src/api.js` shares same-origin token handling, enforces write methods and targets, and classifies responses.
- `web/src/catalogRecords.js` holds the existing projection and ID checks.
- `web/src/useRead.js` imports the shared checks.
- `web/test/Api.test.js` extends T1 with method, payload, role, cancellation, stale response and failure cases.
- Review focus: recheck settled claims after asynchronous work. The optional active predicate cancels obsolete views only before dispatch so committed changes can still invalidate reads.
- Budget: 113 changed production lines in three files, no dependencies or scope deviations.

## Increment 2: Catalog state and read synchronization

- Commit: `363f902` Coordinate catalog reads and mutations through Pinia
- `web/src/stores/catalog.js` validates loads, serializes writes, invalidates readers and scopes notices to a destination and session.
- `web/src/useRead.js` watches revisions and retries with per-consumer cancellation.
- `web/test/CatalogStore.test.js` adds T2 covering concurrent loads, retries, identity and role changes, lock ownership, notices and late results.
- Review focus: an obsolete operation cannot unlock a later write. Settled role loss clears state while transient claim refresh retains pending work.
- Budget: 128 changed production lines in two files, no dependencies or deviations.

## Increment 3: Shared forms and artist flow

- Commit: `650bd0f` Add protected catalog forms and artist creation and editing
- `web/src/App.vue` retains only the same authorized form across transient claim refresh.
- `web/src/router.js` generates guarded route pairs for enabled resources.
- `web/src/catalogForm.js` projects editable values and computes partial updates.
- `web/src/useMutation.js` handles errors and checks the originating view before navigation.
- `web/src/views/CatalogFormView.vue` owns drafts, edit loading and accessible controls.
- `web/src/views/ReadView.vue` displays authorized links and one-shot notices.
- `web/test/AuthNavigation.test.js` (T3) checks direct entry and role changes. `web/test/CatalogForms.test.js` (T4) covers mounted artist operations, cancellation, stale navigation, failed saves and refresh.
- Review focus: preserve untouched whitespace and avoid publishing success into a remounted form.
- Budget: 210 changed production lines in six files, no dependencies or deviations.

## Increment 4: Events and artist picker

- Commit: `15b17ff` Add event creation and editing with searchable artist selection
- `web/src/catalogForm.js` enables event routes and validates dates, venue, type and distinct relationships.
- `web/src/views/CatalogFormView.vue` loads choices and refreshes them on HTTP 400 without replacing the draft.
- `web/src/components/EventFields.vue` handles venue, date, type and explicit lineup reset.
- `web/src/components/RelationshipPicker.vue` filters named choices and manages selected artists.
- `web/test/AuthNavigation.test.js` extends T3 to event routes. `web/test/Relationships.test.js` covers T4/T5 including four artists, changed references and whitespace-preserving PATCH.
- Review focus: a multi-artist lineup requires explicit reselection when changing to concert.
- Budget: 176 changed production lines in four files, no dependencies or deviations.

## Increment 5: Tickets

- Commit: `d46e5c7` Add ticket creation and editing with searchable event selection
- `web/src/catalogForm.js` validates the selected event and converts positive finite prices before comparing fields.
- `web/src/components/RelationshipPicker.vue` supports event name, date and venue searches.
- `web/src/components/TicketFields.vue` connects the single selection and decimal price input.
- `web/src/views/CatalogFormView.vue` chooses the correct parent collection and form fields.
- `web/test/AuthNavigation.test.js` covers ticket route guards (T3). `web/test/Relationships.test.js` covers T4/T5 for 300 choices, partial updates, retry, missing relationships and invalid prices.
- Review focus: preserve the unchanged event or price during PATCH.
- Budget: 69 changed production lines in four files, no dependencies or deviations.

## Increment 6: Confirm deletion and prove persistence

- Commit: `58ab1e3` Add confirmed catalog deletion and verify linked CRUD through Firebase emulators
- `web/src/components/DeleteRecord.vue` identifies the target, focuses Cancel, restores focus on cancellation and prevents immediate deletion.
- `web/src/views/ReadView.vue` checks the active record, handles restrictive deletion and missing targets, and navigates to the list after success.
- `web/test/ReadView.test.js` extends T6 with cancellation, focus, authorization, duplicate clicks, conflicts, failures, role refresh and stale navigation.
- `api/integration/read-ui.js` opts into T7 and bounds the child process. Seed browsing retains the original read-only scenario.
- `web/test/ReadIntegration.test.js` extends T7 with linked UI writes, independent GET checks, denied deletes and child-first cleanup inside the existing emulator administrator window.
- Decision: keep the mutation in ReadView so that an unmounted confirmation during claim refresh or read invalidation cannot suppress navigation. Reuse useMutation without modifying it.
- Review focus: recheck the record at confirmation, keep conflicted details visible and ignore late completions after navigation.
- Budget: 83 changed production lines in two files, no dependencies. The integration runner and test are test infrastructure.

## Increment 7: Round 2, F1

- Commit: `aef27f8` Refresh pristine edit forms after pending catalog updates
- `web/src/views/CatalogFormView.vue` clears the pristine baseline and draft during reload so the next successful read initializes both together.
- `web/test/CatalogForms.test.js` extends T4 with a delayed PATCH, reopen, stale GET, fresh GET and next diff, plus dirty draft preservation.
- Review focus: never enable pre-write values while the new GET is pending. No scope deviation or dependencies. Five production lines in one file.

## Increment 8: Round 2, F2

- Commit: `fae097f` Keep deletion feedback associated with the confirmed catalog record
- `web/src/views/ReadView.vue` binds pending feedback to the confirmed resource and ID. Other details hide Delete while the shared write lock is held.
- `web/test/ReadView.test.js` extends T6 to render a second detail before the original DELETE settles, check that only one DELETE was sent and verify navigation and controls after refetch.
- Review focus: switching records must not transfer deletion status or redirect the new detail. Eight changed production lines in one file, no dependencies or scope deviations.

## Increment 9: Round 3, F3

- Commit: `df40ba4` Keep catalog form actions clear of the Firebase emulator warning
- `web/src/views/CatalogFormView.vue` adds 4rem of bottom padding and button scroll margin only when the Firebase Auth warning is a direct child of the document body. The warning remains visible.
- Review focus: scoped CSS depends on the emulator banner class and placement. Verify that both buttons can scroll fully above it and receive center clicks. No new dependencies or scope deviations. Five production lines in one file.
- Exploratory regression E4 used a temporary Chromium driver with disposable demo-gigtrack emulators. For artist, event and ticket edits in light and dark themes at 360 and 1280 CSS pixels wide, scroll to the bottom, compare both button bounds to the banner, hit-test their centers and click. Save on an unchanged record must show unchanged feedback and Cancel must return to detail.

## Commands

| Command | Result |
| --- | --- |
| Step 1: `node --test` in api | First sandbox run 80 passed, 1 failed, 1 skipped, failure detail unavailable. Isolated rerun 81 passed, 1 skipped. |
| Step 1: Vitest run and Vite build in web | 78 passed, 1 skipped, build passed. Node 22.18.0, direct CLI entry points after npm path permission error. |
| Lint | No configured script |
| F3: Node API tests, Vitest and Vite build | API 81 passed, 1 skipped. Web 142 passed, 1 skipped. Build passed. |
| F3: Chromium 140, E4 via Firebase emulators:exec | Initial driver waited for an incorrect theme button label. After correcting the driver to use “Switch to dark”, all 12 combinations passed both center clicks. Child-first cleanup confirmed empty collections. |
| F1: focused Vitest, then full web, build and API | Reproduced before correction. Afterward web 142 passed, 1 skipped. Build passed. API 81 passed, 1 skipped. |
| F2: focused Vitest, then full web, build and API | The second artist incorrectly displayed Deleting before the fix. Afterward web 142 passed, 1 skipped. Build passed. API 81 passed, 1 skipped. |
| Step 5: Node API tests, Vitest and Vite build | API 81 passed, 1 skipped. Web 128 passed, 1 skipped. Build passed. |
| Step 4: Node API tests, Vitest and Vite build | API 81 passed, 1 skipped. Web initially 111 passed, 3 failed, 1 skipped. Attached the mounted host to the jsdom document for native submission. Rerun 114 passed, 1 skipped. Builds passed. |
| Step 3: Node API tests, Vitest and Vite build | API 81 passed, 1 skipped. Web initially 101 passed, then 102 passed with an additional refresh test, 1 skipped. Both builds passed. |
| Step 2: Node API tests, Vitest and Vite build | API 81 passed, 1 skipped. Web 86 passed, 1 skipped. Build passed in isolated copy. |
| Step 6: Node API tests, Vitest and Vite build | API 81 passed, 1 skipped. Web 140 passed, 1 skipped. Build passed. |
| Step 6: Firebase CLI emulators:exec --only auth,firestore --project demo-gigtrack "node api/integration/read-ui.js" | Initial sandbox launch failed during Java security initialization. Isolated rerun with Windows access passed 1 mounted integration test. Express recorded three 201 creates, three 200 updates, two 409 conflicts, three 204 deletes and subsequent 404 reads. |

## Notes for testing

Use an isolated copy without local overrides. Development used Node 22.18.0, installed dependencies copied into the isolated directory and direct CLI commands from the package directories:

- API: `node --test`
- Web: `node node_modules/vitest/vitest.mjs run` and `node node_modules/vite/bin/vite.js build`

Default suites skip the offline seed deadline and mounted read integration respectively. The mounted integration ran separately against demo-gigtrack with loopback Auth and Firestore. Round 3 included headless Chromium checks on emulators. No real cloud verification was performed.

Review round 1 committed in `dd26827` requested F1 and F2. Both corrections were approved in `4d91c2e`. Task Testing round 1 (`efb553e`) found F3, a mobile pointer obstruction caused by the fixed emulator warning.

Next: independent review round 3 after the student commits this log. If approved, repeat Task Testing including E4.
