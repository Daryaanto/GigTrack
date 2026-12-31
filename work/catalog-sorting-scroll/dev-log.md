---
task: catalog-sorting-scroll
artifact: dev-log
plan_version: 1
round: 1
status: done
---

# Development log for catalog-sorting-scroll

## Increment 1. Restore the migration and support both seeds

Student commit `62de5b6` — feat(catalog-sorting-scroll): preserve creation timestamps in seed and backfill workflows. Development began on a clean task branch at `f341a10`.

| File | Change |
| --- | --- |
| `api/scripts/backfill-created-at.js` | Restored the student's script. Only the outer failure and cleanup handlers changed, plus a final newline. Both paths use fixed messages and exit code 1. |
| `api/scripts/seed-metadata.js` | Shared strict comparison and create-only server timestamp helpers. |
| `api/scripts/seed-store.js` | Used both helpers in emulator preflight and creation. |
| `api/scripts/seed-cloud.js` | Used the same helpers under existing cloud guards. |
| `api/test/backfill-created-at.test.js` | T1 runs a temporary copy with a synthetic environment and fake Admin module. Covers exact arguments, dry run, 401 missing artists, metadata, skips, IDs, fields, batch races, recovery, cleanup and safe errors. |
| `api/test/seed.test.js` | T2 checks sentinels, migrated and legacy skips, and conflicts in the emulator writer fake. |
| `api/test/seed-cloud.test.js` | T2 checks equivalent behavior using injected cloud doubles. |
| `api/integration/seed.js` | T2 checks resolved timestamps separately from generated fields, migrated reruns and conflict preservation. Retains recovery and current browse projection assertions. |
| `README.md` | Documented CLI syntax, reported migration status, read costs, reconciliation and seed matching. |
| `docs/ARCHITECTURE.md` | Recorded shared metadata handling, batch boundaries and preconditions. |

Before editing, both the untouched sibling `GigTrack-backfill-79084372.js` and the newly copied script hashed to SHA-256 `790843728C2B1873390F2A7B5CDF9D2C759E6F6910E86CA947D9E861ABF01A49`. A file comparison confirmed the narrow change. Production budget is four files, 144 added lines and six removed, with zero new dependencies.

Review the presence check for null metadata, stale batch rejection and strict comparison of all other fields. The original CLI emits its scan summary before cleanup, so callers must check exit status. No implementation deviations. The student owns Git writes.

## Commands

| Command | Result |
| --- | --- |
| API `node --test` | 98 passed, 0 failed, 1 skipped (offline T12) |
| `GIGTRACK_SEED_OFFLINE=1` with `node --test --test-name-pattern=T12 api/test/seed.test.js` | 1 passed with both emulators stopped |
| Web `node node_modules/vitest/vitest.mjs run` | 322 passed, 0 failed, 1 skipped (mounted integration) |
| Web `node node_modules/vite/bin/vite.js build` | Passed, 1,655 modules transformed |
| Lint | No configured command |
| Serial `firebase.cmd emulators:exec` runs for `node api/integration/seed.js` with `full`, `recovery` and `browse` | All three passed in an isolated source copy with disposable demo-gigtrack Auth and Firestore emulators, Node 22.18, Java 24 and CLI 14.14 |

## Notes for testing

Used existing dependencies and Node 22.18.0 directly after the Windows npm wrapper failed with EPERM. Unit counts exclude the separate emulator runs. Browse mounts the UI in a test environment. Real browser checks remain outstanding. No real cloud entry point was invoked. The historical migration remains independently unverified.

## Increment 2. Add immutable timestamps to the API

Student commit `c67cb35` — feat(catalog-sorting-scroll): add immutable server-managed creation timestamps. The starting commit was `62de5b6` with only the two workflow logs untracked.

| File | Change |
| --- | --- |
| `api/src/record-values.js` | Format Admin timestamps in UTC using whole seconds and nine fractional digits. |
| `api/src/read-records.js` | Project top-level creation time or null on every resource. Preserve nested event summaries. |
| `api/src/write-records.js` | Create with server time in the version transaction, resolve once afterward and retain stored metadata on PATCH. |
| `api/test/catalog-validation.test.js` | T3 rejects client timestamps across all create and patch allowlists. |
| `api/test/ticket-response.test.js` | T3 verifies precision, invalid legacy metadata, transaction projections, one post-commit read, no replay on failure or deletion, and PATCH retries. |
| `api/integration/write-api.js` | T3 compares all three HTTP resources with stored timestamps and verifies spoof rejection, access and versions. |
| `api/integration/write-records.js` | T3 compares timestamps before and after changes and during relationship and deletion races. |
| `api/integration/read-fixtures.js` | Expect null for legacy fixtures without adding a field to stored data. |
| `api/integration/pagination.js` | Check ticket page projections against persisted metadata and business fields. |
| `api/integration/seed.js` | Derive expected browse timestamps from emulator snapshots. |
| `web/test/ReadIntegration.test.js` | Check the UTC format after mounted CRUD operations. |
| `README.md` | Updated response schema, ticket example and manual reconciliation guidance. |
| `docs/ARCHITECTURE.md` | Documented precision, immutable updates and the post-commit read boundary. |

Review the one extra read per committed POST. A subsequent edit can only supply the creation timestamp to the response. A missing or unresolved timestamp fails through the existing safe 500 path. No implementation deviations. Compatibility assertions changed in this increment to keep the current read and paging suites usable. Production budget is three files, 27 additions and seven deletions, with zero new dependencies.

### Commands

| Command | Result |
| --- | --- |
| API `node --test` | 100 passed, 0 failed, 1 skipped (offline T12) |
| Web `node node_modules/vitest/vitest.mjs run` | 322 passed, 0 failed, 1 skipped (mounted integration) |
| Web `node node_modules/vite/bin/vite.js build` | Passed, 1,655 modules transformed |
| Lint | No configured command |

### Notes for testing

Used Node 22.18.0 directly as in increment 1. Six serial integration commands passed on fresh disposable demo-gigtrack Auth and Firestore emulators in an isolated source copy (Java 24, Firebase CLI 14.14). These covered write-api, read-api, read-ui, pagination, seed browse and write-records. The mounted UI checks are separate from real browser verification. No cloud operations were performed.

## Increment 3. Order and continue pages globally

Student commit `3f5c2ed` — feat(catalog-sorting-scroll): add global catalog ordering and sort-bound pagination cursors. The starting commit was `c67cb35` with only the two workflow logs untracked.

| File | Change |
| --- | --- |
| `api/src/pagination.js` | Allow six resource/order pairs and validate canonical v2 cursors containing a binding, ID and typed value. |
| `api/src/read-records.js` | Apply two same-direction orders, resume from the value and ID, and check every visible sort key. |
| `api/test/pagination.test.js` | T4 covers bounded queries, limit changes, binding, length and encoding errors, timestamp ranges, numeric forms, oversized names and empty names. |
| `api/test/read-router.test.js` | T4 verifies invalid sorts stop before storage and valid choices reach the reader after authentication. |
| `api/test/ticket-response.test.js` | T4 keeps the visible-only batched join check and verifies a zero-price anchor. |
| `api/integration/read-fixtures.js` | Provide tied timestamps with explicit legacy overrides. |
| `api/integration/read-api.js` | T4 checks descending ID ties, missing timestamp exclusion, full reads, explicit orders and safe failures for invalid stored keys. |
| `api/integration/pagination.js` | T4 checks six global traversals of 20/20/5, case and price ordering, microsecond differences, ties, exact and empty results, ticket summaries and deleted anchors including an empty name. |
| `README.md` | Documented query examples, migration prerequisite, collation, limits, page costs and snapshot consistency. |
| `docs/ARCHITECTURE.md` | Recorded cursor structure, index assumptions, missing fields and possible index read charges. |

Review the distinction between malformed client cursors (400) and invalid stored ordering values (500). The name segment alone may be empty. No index overrides were found in the repository. No implementation deviations. Production budget is two files, 63 additions and 16 deletions, with zero new dependencies.

### Commands

| Command | Result |
| --- | --- |
| API `node --test` | 101 passed, 0 failed, 1 skipped (offline T12) |
| Web `node node_modules/vitest/vitest.mjs run` | 322 passed, 0 failed, 1 skipped (mounted integration) |
| Web `node node_modules/vite/bin/vite.js build` | Passed, 1,655 modules transformed |
| Lint | No configured command |
| Serial `firebase.cmd emulators:exec` runs for read-api, read-ui, pagination and seed browse | All four passed with disposable demo-gigtrack Auth and Firestore emulators |

### Notes for testing

Used Node 22.18.0 directly as in increment 1. Mounted UI results are separate from browser checks. Cloud indexes and billing remain unverified.

## Increment 4. Connect paged sort controls

Student commit `0c94e70` — feat(catalog-sorting-scroll): add artist and ticket sorting controls. The starting commit was `3f5c2ed` with only the two workflow logs untracked.

| File | Change |
| --- | --- |
| `web/src/api.js` | Encode the optional order in the existing authenticated page URL, omitting newest. |
| `web/src/stores/catalog.js` | Validate separate choices against fixed options, reset on identity change and pass the captured order to each page request. |
| `web/src/useRead.js` | Watch an optional order source and include it in stale and refresh checks. |
| `web/src/useCatalogRead.js` | Subscribe only paged lists to their own choice. A changed order starts a new traversal with fresh IDs, cursors and abort signal. |
| `web/src/views/ReadView.vue` | Keep a labeled native selector mounted across loading, empty and populated states. |
| `web/src/styles/catalog.css` | Wrap the label and select on compact screens using existing theme controls and spacing. |
| `web/test/Api.test.js` | T5 checks URL encoding, default omission, authentication and abort signals for both resources. |
| `web/test/CatalogStore.test.js` | T5 verifies independent preferences, validation, propagation and synchronous identity reset. |
| `web/test/ReadView.test.js` | T5 covers exact labels, focus, 40-row reset, scrolling, stale pages and observers, navigation, empty lists and logout for both resources. |
| `README.md` | Described menu options, reset and session behavior. |
| `docs/ARCHITECTURE.md` | Explained preference lifetime, order capture and independence of other readers. |

Review simultaneous order and revision changes and callbacks queued before observer disposal. The select uses the same fixed options as preference validation. No implementation deviations. Production budget is six files, 47 additions and 14 deletions, with zero new dependencies.

### Commands

| Command | Result |
| --- | --- |
| API `node --test` | 101 passed, 0 failed, 1 skipped (offline T12) |
| Web `node node_modules/vitest/vitest.mjs run` | 327 passed, 0 failed, 1 skipped (mounted integration) |
| Web `node node_modules/vite/bin/vite.js build` | Passed, 1,655 modules transformed |
| Lint | No configured command |
| Serial `firebase.cmd emulators:exec` runs for read-ui and seed browse | Both passed with disposable demo-gigtrack Auth and Firestore emulators before the final label punctuation adjustment |

### Notes for testing

The unit suites and build ran on the final labels under Node 22.18.0. Mounted tests check native focus and tab eligibility. Actual keyboard interaction and responsive layout in both themes remain for browser testing.

## Increment 5. Preserve loaded ranges on live changes

Student commit `e1380b3` — feat(catalog-sorting-scroll): preserve loaded catalog ranges during live refresh. The starting commit was `0c94e70` with only the two workflow logs untracked.

| File | Change |
| --- | --- |
| `web/src/useCatalogRead.js` | Rebuild visible groups sequentially in private state, discard stale attempts and replace rows, IDs and cursor history only after full success. Reuse delayed retry, clear protected results on session loss and block stale append until recovery. |
| `web/src/views/ReadView.vue` | Keep keyed cards mounted and show refresh progress, warnings and manual range retry below the grid. |
| `web/test/CatalogRealtime.test.js` | T6 covers coalesced ticket and event bursts, a superseded second page, price order and a shorter final group. |
| `web/test/ReadView.test.js` | T6 covers two second-page failures, manual recovery, retained 40 cards, scroll calls, stale observers, fresh append, duplicate IDs and cursors, shrinkage, sort and revision races, session loss, logout and navigation. |
| `README.md` | Explained range replacement, repeated reads, early termination and recovery. |
| `docs/ARCHITECTURE.md` | Recorded atomic publication, supersession, scroll clamping and snapshot limits. |

Review the retained list while private results accumulate and the continuation handoff after retry. Refresh status sits below the grid to avoid shifting the cards. Visible row count determines the number of groups, rounded up with a minimum of one. No implementation deviations. Production budget is two files, 74 additions and 13 deletions, with zero new dependencies.

### Commands

| Command | Result |
| --- | --- |
| API `node --test` | 101 passed, 0 failed, 1 skipped (offline T12) |
| Web `node node_modules/vitest/vitest.mjs run` | 335 passed, 0 failed, 1 skipped (mounted integration) after correcting a ticket mock that initially returned an artist list |
| Web `node node_modules/vite/bin/vite.js build` | Passed, 1,655 modules transformed |
| Lint | No configured command |
| Serial `firebase.cmd emulators:exec` runs for read-ui and seed browse | Both passed on separate fresh disposable demo-gigtrack emulators |

### Notes for testing

Used Node 22.18.0 directly as in increment 1. The scroll spy detects application calls. Actual browser scroll anchoring, two-session ordering and physical keyboard checks remain separate.

## Increment 6. Sort all Events before progressive rendering

Student commit `5307e4f` — feat(catalog-sorting-scroll): add newest-first event ordering and progressive rendering. The starting commit was `e1380b3` with only the two workflow logs untracked.

| File | Change |
| --- | --- |
| `web/src/eventSort.js` | Accept zero to four criteria. Compare canonical UTC strings at full precision for newest first, unavailable values last, with ascending ID ties. |
| `web/src/stores/catalog.js` | Publish a fresh frozen empty preference on each reset. |
| `web/src/components/EventSortControls.vue` | Show newest first even collapsed, allow final removal and focus Add criterion. |
| `web/src/useCatalogRead.js` | Keep visible capacity local, clamp on replacement and share one guarded observer between local reveal and paged continuation. |
| `web/src/views/ReadView.vue` | Cache full ordering separately from slicing, expose visible and total counts, and keep list refresh feedback below the grid. |
| `web/test/EventSort.test.js` | T7 verifies precision, invalid and missing times, default fallback and stable ties alongside explicit priorities. |
| `web/test/CatalogStore.test.js` | T7 verifies zero criteria, immutable repeated resets and account changes. |
| `web/test/ReadView.test.js` | T7 covers 0/20/40/45 rows, order before reveal, manual and observer paths, cleanup, repeated reset, live depth and shrinkage, local-only actions and focus. |
| `web/test/ReadIntegration.test.js` | T7 checks the default ID tie on timestamped fixtures and explicitly adds Date before mounted CRUD and advanced ordering. |
| `README.md` | Explained newest first, advanced editing, local reveals, reset and read costs. |
| `docs/ARCHITECTURE.md` | Recorded comparison, caching, visible limits and observer lifecycle. |

Review the separation of local criteria from network reads and observer invalidation on a changed limit or criteria identity. The minimum visible capacity is 20 even when fewer events exist. No implementation deviations. Production budget is five files, 68 additions and 24 deletions, with zero new dependencies.

### Commands

| Command | Result |
| --- | --- |
| API `node --test` then `node --test --test-concurrency=2` | First run timed out in the existing parsePort subprocess test. Full rerun passed 101 with 0 failed and 1 skipped (offline T12). No test deadlines changed. |
| Web `node node_modules/vitest/vitest.mjs run` | 341 passed, 0 failed, 1 skipped (mounted integration), including T8 Dashboard, forms and relationships |
| Web `node node_modules/vite/bin/vite.js build` | Passed, 1,655 modules transformed |
| Lint | No configured command |
| Disposable emulator read-ui and seed browse | Both passed before relocating Events refresh status below the grid |

### Notes for testing

Used Node 22.18.0 directly as in increment 1. Unit suites and build cover the final status placement. Actual two-session and responsive browser checks remain separate.
