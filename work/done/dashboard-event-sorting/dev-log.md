---
task: dashboard-event-sorting
artifact: dev-log
plan_version: 1
round: 1
status: done
---

# Development log: dashboard-event-sorting

## Increment 1: Task 10.a calculations

- Commit: `f470662` Calculate dashboard event statistics and upcoming events
- `web/src/dashboard.js` formats the local calendar day and derives event counts and a five-record preview from the complete validated list.
- `web/test/Dashboard.test.js` adds T1 pure tests with controlled dates and frozen inputs.
- Decisions follow plan v1. The existing catalog validator accepts only concerts and festivals, so the remaining event count gives the festival total.
- T1 covers local midnight, year and month rollover, leap day, today, empty and all-past lists, mixed types, raw ID ties, unchanged source records and totals beyond the preview limit.
- Review focus is the inclusive date boundary and sorting only the filtered array. The preview retains the original event objects.
- No plan deviations or new dependencies. Git counts 25 production lines in one file.

## Increment 2: Task 10.a route and dashboard

- Commit: `9512e6e` Add authenticated dashboard with catalog statistics and upcoming events
- `web/src/router.js` adds the named, protected dashboard route with the existing login return policy.
- `web/src/App.vue` adds a signed-in navigation link inside the existing session boundary.
- `web/src/views/DashboardView.vue` sets up three independent readers, responsive catalog cards, selective retries, guidance for session errors and an ordered preview with named detail links.
- `web/test/DashboardView.test.js` mounts the app with mocked authentication and HTTP. T2 checks delayed initialization, guest return, both roles, navigation, labels and links. T3 checks unavailable and empty data, partial failures, retries and themes. T4 checks revision changes after writes and stale responses across revisions and identities.
- `web/test/ReadIntegration.test.js` extends T7 for regular users and admin CRUD. It checks all seven totals after creates, an event edit and deletes, follows a preview link and retains the existing conflict and cleanup paths. Per critique S1, fixture expectations use the captured local day.
- `web/test/AuthNavigation.test.js` updates the signed-in navigation expectation. This extra test file is the only plan deviation. The existing assertion checks the entire ordered link list.
- Each reader exposes its current state through a getter so the card loop can read the underlying shallow ref without copying rows. Review the event state guard, per-reader retry counts and auth generation changes. No new dependencies.

## Increment 2 verification

124 production lines in three files. Repeated the API, web and build commands below. API passed 81 with offline seed skipped, web passed 219 with the mounted case skipped, and Vite built successfully. Focused DashboardView.test.js passed 11 of 11. Java could not read its security configuration in the sandbox. With approved access, separate demo-gigtrack Auth and Firestore emulators:exec runs passed scripts/check-firestore.js and integration/read-ui.js (one mounted test). All six changed source and test files matched the isolated copy by SHA-256.

## Increment 3: Task 10.b ordering

- Commit: `337513d` Add event sorting with session-aware ordering and deterministic tie-breaking
- `web/src/eventSort.js` defines eight options, a date-ascending default and a copied list ordered by one criterion with ascending raw IDs for ties.
- `web/src/stores/catalog.js` keeps the choice across revisions and same-user role changes, resetting on generation changes.
- `web/src/views/ReadView.vue` adds a labelled native select on Events lists only and applies the computed order without another read.
- `web/test/EventSort.test.js` covers T5 with frozen inputs, case and accents, raw IDs, both directions, invalid keys and empty and single-row lists.
- `web/test/ReadView.test.js` covers T6 with both roles, exact links, themes, navigation, empty lists, delayed replies, role loss and session boundaries.
- `web/test/ReadIntegration.test.js` extends T7. A regular user selects latest first. The same account keeps the choice after gaining admin access. The test compares event links against persisted dates as an event is created, edited to move from first to last and deleted.
- Review focus is the scope of the generation reset and the direction-independent tie-breaker. The internal ID comparison gives predictable results without a user-configurable secondary sort.
- No plan deviations or dependencies. Production changes total 79 lines including deletions in three files.

## Increment 3 verification

The focused Vitest run of EventSort.test.js and ReadView.test.js passed 45 tests. Repeating the commands below gave 81 API passes with offline seed skipped, 233 web passes with the mounted case skipped, and a successful production build. The separate demo-gigtrack Auth and Firestore emulators:exec run of api/integration/read-ui.js passed the mounted case, including persisted order checks after creation, edit and deletion. All six changed source and test files matched the isolated copy by SHA-256.

## Commands for increment 1

| Command | Result |
| --- | --- |
| web — `node node_modules/vitest/vitest.mjs run Dashboard.test.js` | 7 passed |
| api — `node --test --test-concurrency=1` | 81 passed, 1 skipped (offline seed) |
| web — `node node_modules/vitest/vitest.mjs run --maxWorkers=2` | 208 passed including T1, 1 skipped (mounted integration) |
| web — `node node_modules/vite/bin/vite.js build` | Passed |
| Lint | No configured script |

## Handoff

All 13 web files changed from 68fb660 through 337513d matched the isolated test copy by SHA-256. The web diff passed the Git whitespace check. Independent code review follows the development artifact commit. Full Task Testing remains pending.

## Notes for testing

Node 22.18.0 ran in an isolated copy with installed dependencies and no local environment files. First run omitted tracked example fixtures and two API child processes timed out. Restored only the three tracked examples and reran with reduced concurrency. No production changes were needed. Use the disposable demo-gigtrack emulators for mounted integration. Dashboard dates refresh on event results or re-entry. A tab left open over midnight keeps its previous reference date until then.
