---
task: infinite-scroll
artifact: pr
branch: infinite-scroll
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/16
---

# Add infinite scroll and Firestore cursor pagination for Artists and Tickets

## Summary

Artists and Tickets load 20 records at a time as users scroll. A keyboard-accessible button supports manual loading and retry. Events keeps Task 11's client-side multi-criteria sorting, and Dashboard totals and relationship choices remain independent of loaded pages.

## Changes

- The authenticated read router and `api/src/pagination.js` validate page sizes, duplicate parameters and collection-specific cursors. Both list endpoints accept `?page=1&limit=20` and an optional `cursor`. Limits range from 1 to 100. Bare lists and detail responses retain their existing formats.
- `api/src/read-records.js` orders by Firestore document ID and resumes after the last visible ID. It requests one extra record to detect another page and validates relationships for visible tickets. Deleting the previous anchor does not break continuation.
- `web/src/useCatalogRead.js`, the catalog store and `ReadView.vue` coordinate automatic and manual loading, discard stale responses and retain earlier rows during retry.
- The final diff introduces no runtime dependencies, custom Firestore indexes, data migration, security rule changes or new environment variables.

## How to test

Use an isolated checkout with Node 22.18.0, npm 10, Java 21 or later and the Firebase CLI. Keep local cloud configuration and credentials out of the test checkout. Start with ports 8080 and 9099 free. Run from the repository root in PowerShell.

```powershell
npm.cmd --prefix api ci --include=optional
npm.cmd --prefix web ci --include=optional --ignore-scripts
npm.cmd --prefix api test
$env:GIGTRACK_SEED_OFFLINE = '1'
try { node --test --test-name-pattern=T12 api/test/seed.test.js }
finally { Remove-Item Env:GIGTRACK_SEED_OFFLINE }

$env:FIREBASE_MODE = 'emulator'
$env:FIREBASE_PROJECT_ID = 'demo-gigtrack'
$env:GCLOUD_PROJECT = 'demo-gigtrack'
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
$env:FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
$env:VITE_FIREBASE_MODE = 'emulator'
$env:VITE_FIREBASE_PROJECT_ID = 'demo-gigtrack'
$env:VITE_FIREBASE_API_KEY = 'demo-key'
$env:VITE_FIREBASE_AUTH_EMULATOR_URL = 'http://127.0.0.1:9099'
npm.cmd --prefix web test
npm.cmd --prefix web run build

$checks = @(
  'scripts/check-firestore.js', 'integration/auth.js', 'integration/firestore-rules.js',
  'integration/write-records.js', 'integration/write-api.js', 'integration/read-api.js',
  'integration/read-ui.js', 'integration/pagination.js', 'integration/seed.js full',
  'integration/seed.js recovery', 'integration/seed.js browse'
)
foreach ($check in $checks) {
  firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/$check"
  if ($LASTEXITCODE) { throw "Failed check $check" }
}
```

1. With more than 40 artists and tickets, scroll each list through multiple pages. Check that the last page ends loading and each record appears once. Use the keyboard to load more and retry an interrupted request.
2. Leave a list during loading and reopen it. Verify a fresh first page. Sign out during a request and confirm that protected rows disappear.
3. Sort Events by four criteria and change their priority. Check the complete order and verify that Dashboard counts and its chronological preview stay independent.
4. As an administrator, select an artist beyond the first page in the event form. Create, edit and delete disposable records and verify refreshed totals. Check that a regular user cannot manage records. Repeat on narrow and desktop screens in both themes.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 6 | Approved for scope v3 and plan v7 |
| Code review | `review.md`, round 2 | Approved at `a03538a`. Both earlier findings resolved. |
| Tests | `test-report.md`, round 1 | Passed at `52a999e`. All nine acceptance criteria verified. |

The API suite passed 85 tests and the web suite passed 249. Both conditional skips passed separately. The production build, disposable emulator suites and Chromium 140 checks passed. Browser checks included 43 records per paginated list, a failed continuation, keyboard retry and selection beyond page one. The student completed manual verification. Automated tests used no live Firebase data.

## Tech debt

- `TD-infinite-scroll-1` is resolved. Events, Dashboard and relationship selectors still read complete collections. Ticket pages can incur additional reads for related records.
- Loaded rows remain in memory. Concurrent inserts before the current cursor may appear only after reopening the list.

## Follow-ups

No new roadmap item. The existing `TD-advanced-sorting-1` tracks the cost of sorting the complete Events collection.
