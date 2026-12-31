---
task: catalog-sorting-scroll
artifact: pr
branch: catalog-sorting-scroll
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/19
---

# feat(catalog-sorting-scroll): sort catalogs newest first and preserve scroll depth on live updates

## Summary

Both signed-in roles can browse Artists, Tickets and Events newest first, change the order and reveal more results in groups of 20. Live changes preserve the selected order and loaded range. Changing the order returns the user to the top of the first group.

## Changes

- `api/src/write-records.js` assigns immutable server timestamps on creation. Both seed paths preserve existing creation times. `api/scripts/backfill-created-at.js` fills missing fields from Firestore creation metadata in batches of up to 400 with update preconditions.
- `api/src/pagination.js` and `api/src/read-records.js` order Artists globally by creation time or name and Tickets by creation time or price. Document IDs break ties. Value cursors remain usable after the anchor is deleted.
- `web/src/stores/catalog.js` and `web/src/useCatalogRead.js` rebuild the loaded pages after live changes and replace them together with a fresh continuation. Failed refreshes retain visible rows and offer a retry.
- `web/src/eventSort.js`, `EventSortControls.vue` and `ReadView.vue` sort the full Events list locally by the selected priorities before revealing groups. Dashboard totals and relationship choices still use complete lists.

### Migration and compatibility

The student reported completing the cloud backfill. No additional migration is planned. The backfill tests used isolated fixtures. Cloud data, deployed indexes and billing remain unverified. Newest-first Firestore pages exclude documents missing `createdAt`. The script skips existing fields, including nulls. Events places unavailable timestamps last in newest-first order. The queries use the default single-field index direction for document ID ties.

Discard old ID-only cursors and restart without a cursor after changing sort or collection. Obsolete or mismatched cursors return HTTP 400. Firestore compares artist names by case-sensitive UTF-8 bytes. Events uses English text collation. Refreshing loaded pages repeats page, lookahead and relationship reads across separate snapshots. Events still downloads the full collection.

## How to test

From the repository root with Node 22.18, run the package checks.

```bash
npm --prefix api ci
npm --prefix web ci
npm --prefix api test -- --test-concurrency=2
npm --prefix web test
npm --prefix web run build
```

At `e2f9e2f`, 101 API and 341 web tests passed. Each suite skipped one gated test. Offline seed T12 and mounted read-ui passed separately. The production build passed. No lint command is configured.

Run the 11 integration checks in `test-report.md` serially with fresh Auth and Firestore emulators for `demo-gigtrack`. All passed on their final runs. On the first write-records run the deleted-ticket PATCH race returned gRPC 3 (invalid or closed transaction) instead of the expected application error with status 404. All 11 write-records cases passed unchanged on fresh emulators. The cause remains unknown.

1. With 45 records per catalog, check 20, 40 and 45 ordered rows in Chromium at 1280×780 and 360×780 in both themes. Disable IntersectionObserver and repeat with Enter and Space on Load More.
2. Change order at depth and reset Events. Check the first 20 rows at the top and confirm that revealing more Events makes no network requests.
3. In desktop light mode, leave a regular user at 40 rows while an admin creates, edits and deletes records in each catalog. Check the order, scroll position and continuation in default and explicit sorts. Verify draft retention, regular-user restrictions and Dashboard totals.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1, plan v1 | approved |
| Code review | `review.md`, round 1, commit `7e310a5` | approved |
| Tests | `test-report.md`, round 1, commit `e2f9e2f` | pass |

## Tech debt

- None

## Follow-ups

- None planned. Monitor the intermittent transaction failure recorded as F1 in `test-report.md`.
