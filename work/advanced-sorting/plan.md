---
task: advanced-sorting
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Task 11 implementation plan

## Context

Task 10.b sorts a copy of the complete validated Events response in ReadView.vue. The catalog Pinia store owns the single selection and resets it synchronously on authentication generation changes. useRead.js refreshes results on catalog revision changes, while DashboardView.vue uses dashboard.js for its independent upcoming order. Both record validators accept concert and festival and validate fixed-width ISO dates. Reuse these boundaries under JS-1, API-1, DATA-1 and SEC-1.

## Files

| Increment | File | Purpose |
| --- | --- | --- |
| 1 | web/src/eventSort.js | Extend the existing option definitions, validate ordered criteria and implement lexicographic sorting. |
| 1 | web/test/EventSort.test.js | Retain all eight single-option regressions and add deterministic tied fixtures and invalid input cases. |
| 2 | web/src/eventSort.js | Remove the temporary string adapter after moving the existing caller to arrays. |
| 2 | web/src/stores/catalog.js | Own an immutable ordered configuration, expose validated replacement and explicit reset, and retain the existing session reset. |
| 2 | web/src/components/EventSortControls.vue | Render and update the configuration with native, labeled controls and predictable focus. |
| 2 | web/src/views/ReadView.vue | Replace the single dropdown with the new controls and keep sorting the computed Events list. |
| 2 | web/test/EventSort.test.js | Express legacy single-option cases as one-item configurations and remove temporary adapter tests. |
| 2 | web/test/CatalogStore.test.js | Test rejected updates, immutable stored state and resets. |
| 2 | web/test/ReadView.test.js | Migrate existing UI assertions and test ordering and controls through the mounted app. |
| 2 | web/test/ReadIntegration.test.js | Extend the existing mounted Express/Auth/Firestore flow with deliberately tied fixtures and mutation assertions. |

## Increment 1 — comparison and validation

- Extend the existing sorting module. Represent a configuration as an ordered array of pairs with field and direction properties. Use date, name, type and venue with asc or desc. Validate the entire input once before sorting, checking shape, length, allowed values and field uniqueness. Array position is the only priority.
- Preserve the existing English accent-sensitive, case-insensitive collator for names and venues and raw ISO comparison for dates. Define concert before festival explicitly. Once all criteria tie, compare IDs in ascending raw string order regardless of the configured directions. Return a fresh array containing the same records.
- Default to one Date, Earliest first criterion for invalid input at the sorting boundary. For this increment only, translate Task 10.b option keys to one-item arrays in the existing sortEvents entry point and keep its existing exports compatible with ReadView.vue and the catalog store. Use one comparator for both inputs.

```js
for (const { field, direction } of criteria) {
  const result = compareField(field, left, right)
  if (result !== 0) return direction === 'desc' ? -result : result
}
return compare(left.id, right.id)
```

## Increment 2 — Pinia and Events controls

- Move the existing Pinia preference to a shallow ref containing a frozen array of frozen criterion objects. Expose a getter and a setter action that validates the whole candidate before storing a detached copy. Reject invalid candidates without modifying the current preference. Reset explicitly and on the existing auth generation watcher. Preserve the active preference on catalog invalidations and same-account claim refreshes. A reload instantiates the default.
- In the Events list branch, use the same Pinia configuration for both the controls and computed ordering. Show one row by default. Label rows by priority and give each field and direction select a unique programmatic label. Show the current field and unused fields, with field-specific direction labels. A field change starts at its ascending direction. Adding appends the first unused field in the displayed order using its ascending direction.
- Update the array through the validated action for every interaction. Disable Add at four rows, Remove on the sole row and movement at the respective boundary. Add focuses the new field after Vue updates. Remove focuses the next remaining field or the previous one when deleting the last row. Movement uses native up/down buttons and restores focus within the moved row if the equivalent action becomes disabled. Reset restores the default and keeps a usable focus target. Use full visible action text, theme colors already used by the app and wrapping controls that fit a 360 px viewport.
- Remove temporary Task 10.b key translation and update old tests to exercise equivalent options through the single-row UI and array input. Keep loading, error, empty results, detail and write feedback paths covered. Do not change routing, requests, validation, Dashboard logic or persisted data.

## Verification

| ID | Coverage | Scope |
| --- | --- | --- |
| T1 | EventSort.test.js verifies the eight single choices, default, two through four criteria, controlled ties at every priority, mixed directions, reordering, explicit types, ISO dates, case and accents, raw ID ties, invalid candidates, empty and singleton inputs, and source identity and non-mutation. | R1, R3, R4 |
| T2 | CatalogStore.test.js verifies rejecting malformed, duplicate, empty, unsupported and excessive criteria, immutable detached storage, default reset and retention on invalidation. | R3, R5 |
| T3 | ReadView.test.js mounts both roles with mocked API and verifies all editor interactions, allowed options, disabled boundaries, focus, exact DOM order, immediate changes without refetch, refresh and detail navigation, loading/error/empty states, identity changes and admin controls. Existing AuthNavigation and Dashboard suites cover route protection and independent ordering. | R1–R7 |
| T4 | ReadIntegration.test.js runs through api/integration/read-ui.js against disposable emulators. Create tied event fixtures as Admin through the existing flow, check persisted retrieval and priority order for a User, exercise mixed directions and Admin CRUD including edits of all four fields, and check Dashboard order. Use deliberately ordered expected IDs or names and existing cleanup. | R2, R4–R6, R8 |
| T5 | Full API and frontend regression suites, production build and existing isolated emulator scripts. Recheck keyboard operation, focus, 360 px and desktop widths and both themes in the existing Chromium workflow if available. Record mounted DOM and real-browser evidence distinctly. | R6–R8 |
| T6 | Dev log and test report document the data contract, default, persistence, implementation and budgets, pagination and graphical verification with temporary record cleanup. | R8, R9 |

Run focused Vitest from web with `npm test -- test/EventSort.test.js test/CatalogStore.test.js test/ReadView.test.js`. For regression, run `node --test --test-concurrency=1` from api, `npm test` and `npm run build` from web, and the offline seed test separately with GIGTRACK_SEED_OFFLINE=1. Use a copy with tracked inputs and no local environment files or inherited cloud credentials. Use the existing serial `firebase emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/<entry>"` workflow for scripts/check-firestore.js and integration/auth.js, firestore-rules.js, write-records.js, write-api.js, read-api.js, read-ui.js and the full, recovery and browse seed runs. Reuse the archived Task 10 tooling fallback if needed. Record actual commands, test counts, skips and any unavailable checks under TEST-1.

## Architecture notes and limits

Keep sorting client-side because the authenticated Events endpoint already returns the complete collection. An expandable second presentation adds extra interactions, and adding server ordering now requires query configuration and indexing while text collation differs from Firestore defaults. Task 12 must apply the same comparison semantics globally before each page limit, including an explicit unique ID tie-breaker, and bind or invalidate cursors when ordered criteria change. Check composite indexes and how to represent case-insensitive collation and explicit type ordering on the server. Sorting each fetched page gives incorrect cross-page order. No placeholders or new runtime dependencies.

## Budget and handoff

Increment 1 is estimated at 90 changed production lines in one file. Increment 2 is estimated at 235 changed production lines across four files. Count additions plus deletions and split before implementation if an increment is projected over budget. Keep artifact and implementation commits separate. The student performs all Git writes. Plan critique must run independently before development, and independent code review and testing gate the student verification handoff. Final documentation and GitOps follow separately.
