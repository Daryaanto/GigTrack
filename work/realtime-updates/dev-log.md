---
task: realtime-updates
artifact: dev-log
plan_version: 2
round: 1
status: done
---

# Development log: realtime-updates

## Increment 1: Publish versions through Express and scope the rules

- Commit `593c763` `feat(realtime-updates): publish catalog versions atomically`.
- Production size is 26 additions and 3 deletions across 3 files, with no new dependencies.
- `api/src/write-records.js` validates the three counters, fills missing values with zero and queues a merged metadata write after all required reads. The transaction returns the exact committed counter alongside the projected record when applicable.
- `api/src/write-router.js` exposes that counter in the successful mutation response header while preserving status codes and bodies.
- `firestore.rules` permits authenticated gets of the single versions document, retaining the recursive deny rule.
- `api/test/write-router.test.js` checks T1 headers on all nine mocked successes and their absence on errors.
- `api/integration/write-api.js` checks T1 counters and response bodies through Express, including first publication, rejected writes, concurrent same- and cross-collection changes, invalid counters and overflow.
- `api/integration/firestore-rules.js` checks T2 gets and listeners with missing and present metadata, denied writes, sibling documents, collection listing and direct catalog access. The existing Admin SDK check remains.
- `api/integration/write-records.js` unwraps committed records for the existing transaction and relationship races.
- `api/integration/pagination.js` unwraps created records for the existing deleted-anchor checks.
- Decision and review focus. Reject unknown metadata keys as malformed to enforce the three-counter schema. Check the transaction retry boundary and the authenticated exact-path exception. Only the successful transaction attempt can supply the acknowledgement.
- No production scope deviation.

### Increment 1 commands

| Command | Result |
| --- | --- |
| API `node --test --test-concurrency=1` | 85 passed, 1 opt-in test skipped |
| Web `node node_modules/vitest/vitest.mjs run --maxWorkers=2` | 249 passed, 1 opt-in integration skipped after restoring the checked-in example fixture in the isolated copy |
| Web `node node_modules/vite/bin/vite.js build` | Passed, 75 modules |
| Emulator `write-records.js` | 10 passed |
| Emulator `pagination.js` | 1 passed |
| Emulator `firestore-rules.js` | 129 passed |
| Emulator `write-api.js` | 6 passed |
| Lint | No configured command |

## Increment 2: Make local invalidations selective and safe for mounted views

- Commit `2740db5` `feat(realtime-updates): refresh affected catalog views and preserve drafts`.
- Production size is 94 additions and 59 deletions across 7 files, with no new dependencies.
- `web/src/stores/catalog.js` tracks revisions per resource for successful writes and both loaders. Explicit global invalidation and identity resets still cover all resources.
- `web/src/useRead.js` shares watcher ownership, cancellation and one delayed retry with the catalog reader. Full reads retain previous values during refresh and publish the loaded revision.
- `web/src/useCatalogRead.js` restarts paged traversals with fresh ID and cursor sets and retains full lists and details while refreshing. Continuations still require manual retry.
- `web/src/views/ReadView.vue` scopes stale-delete invalidation, displays refresh and pending delete status and offers detail retry.
- `web/src/views/CatalogFormView.vue` keeps drafts mounted, compares loaded and current revisions before allowing edits or submission, and preserves dirty values and PATCH baselines, including native bad input. Recovery and missing-record links remain outside disabled controls.
- `web/src/components/RelationshipPicker.vue` exposes unavailable selections and removal even when the last option disappears.
- `web/src/components/EventFields.vue` resets the picker only on explicit type changes.
- T4 `web/test/CatalogStore.test.js` checks resource revisions, independent retry ownership and explicit cancellation.
- T4 `web/test/DashboardView.test.js` requires one targeted GET after each write and preserves an unrelated pending request.
- T4 `web/test/ReadView.test.js` checks fresh pagination, duplicate suppression, retained sorting, retry limits and cancellation, deletion feedback and recovery.
- T4 `web/test/CatalogForms.test.js` covers direct submission during refresh, reopened edits, failed replacement reads, manual recovery and a deleted draft.
- T4 `web/test/Relationships.test.js` checks search through a type change, pristine and dirty values, native bad input and unavailable choices in populated and empty lists.
- Review focus. The shared watcher checks identity, resource, ID, revision and cancellation before dispatch and publication. Only replacement reads get one automatic retry. An unresolved editor blocks even a synchronous submit before the watcher runs.
- Deviation. Added EventFields to the planned files because its type-based key remounted the picker on remote changes. An explicit type switch keeps its previous reset behavior. The extra file remains within budget.

### Increment 2 commands

| Command | Result |
| --- | --- |
| API `node --test --test-concurrency=1` | 85 passed, 1 opt-in skipped in the coordinating session |
| Web `node node_modules/vitest/vitest.mjs run --maxWorkers=2` | 258 passed, 1 opt-in integration skipped |
| Web `node node_modules/vite/bin/vite.js build` | Passed, 75 modules |
| Mounted Vue integration via `api/integration/read-ui.js` | 1 passed on fresh demo-gigtrack Auth and Firestore emulators, including a rerun with the final seven production files verified by SHA-256. |
| `git diff --check` | Passed with a line-ending warning for DashboardView.test.js |
| Lint | No configured command |

The web commands ran with Node 22.18.0 in the isolated emulator-configured copy. SHA-256 comparisons matched all 12 changed web files.

## Increment 3: Establish the listener and deliver targeted invalidation

- Commit `f6c1d91` `feat(realtime-updates): reconcile Firestore snapshots with catalog reads and writes`.
- Production size is 175 additions and 5 deletions across 5 files, with no new dependencies.
- `web/src/firebase-catalog.js` shares the validated Auth app, connects each local Firestore instance to loopback once and forwards only authoritative, validated counters from the fixed document.
- `web/src/catalog-realtime.js` owns the startup deadline, early-read tracking, per-resource acknowledgements, 100 ms burst window and retryable subscription. Retry replaces the failed subscription without discarding session counters.
- `web/src/stores/catalog.js` scopes the coordinator to the current identity and generation, gates both loaders, rechecks pending requests and reconciles successful writes.
- `web/src/App.vue` starts the listener before mounting readers, detaches on unmount and offers an explicit retry after terminal errors.
- `web/src/api.js` requests uncached catalog reads and validates positive decimal acknowledgement headers, including empty 204 responses.
- T3 `web/test/FirebaseCatalog.test.js` checks app reuse, emulator configuration, cache exclusion, absent metadata and malformed fields.
- T3 `web/test/CatalogRealtime.test.js` uses fake timers and a mounted reader to test startup races, rapid advances, both acknowledgement orders, bounded recovery, stale callbacks, cancellation and disposal.
- T3 `web/test/Api.test.js` checks header parsing and catalog cache policy.
- T3 `web/test/AuthNavigation.test.js` checks authentication, navigation, claim transitions, identity changes, terminal retry, logout and unmount.
- T3 `web/test/App.test.js` asserts no listener starts for guests.
- `web/test/CatalogForms.test.js` supplies an offline authoritative baseline for editor regressions.
- `web/test/DashboardView.test.js` supplies the same baseline for summary regressions.
- `web/test/ReadView.test.js` isolates paged, detail and sorting regressions from Firestore.
- `web/test/Relationships.test.js` isolates relationship and native input checks from Firestore.
- T5 `api/integration/read-ui.js` creates a separate temporary Admin identity inside the existing local fixture lifecycle.
- T5 `web/test/ReadIntegration.test.js` observes the current mount's real subscription, verifies an Admin rename and restoration through the User's targeted GET and updated DOM, and delays delivery only for the existing deliberate stale-parent submission.
- Review focus. A first authoritative snapshot arriving after 250 ms reconciles only resources read before the baseline. Acknowledgements flush the largest queued or committed counter and leave a reader's own retry independent. Check the separate identity and subscription guards on late callbacks.
- No production scope deviation.

### Increment 3 commands

| Command | Result |
| --- | --- |
| API `node --test --test-concurrency=1` | 85 passed, 1 opt-in skipped in the coordinating session |
| Web `node node_modules/vitest/vitest.mjs run --maxWorkers=2` | 270 passed, 1 opt-in integration skipped |
| Web `node node_modules/vite/bin/vite.js build` | Passed, 81 modules |
| Mounted Vue `api/integration/read-ui.js` | 1 passed on fresh demo-gigtrack Auth and Firestore emulators after restoring missing files and dependency links in the temporary copy |
| Seed browsing `api/integration/seed.js browse` | 1 passed on fresh demo-gigtrack Auth and Firestore emulators |
| `git diff --check` | Passed with a line-ending warning for DashboardView.test.js |
| Lint | No configured command |

The web commands ran with Node 22.18.0 in the isolated emulator-configured copy. SHA-256 comparisons matched all 15 changed web files. The coordinating session ran both mounted suites and confirmed the emulators stopped. These checks used jsdom. Two-session browser verification remains for Task Testing.

## Notes for testing

- The coordinating session ran the commands in isolated copies without personal environment files using Node 22.18.0 and emulator example configuration. All eight changed source, rules and test files matched the tested copies by SHA-256. Installed dependencies were linked via junctions after the sandbox denied local access. Clean installs are deferred to Task Testing.
- Java 24 and Firebase CLI 14.14.0 ran outside the sandbox after Java access was denied. Each suite used a fresh `firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node --env-file=api/.env.example api/integration/<entry>.js"` session. All emulators stopped.
- Changes outside Express, including seed and console writes, bypass publication. Keep the metadata document dedicated to versions and preserve monotonic counters. Each successful mutation adds one metadata read and write, with additional reads possible on transaction retries.
