# Technical debt

## Open

- `TD-advanced-sorting-1` — Events sorting requires the complete collection. For Task 12, apply every selected direction and the ascending ID tie-breaker globally before limiting results. Bind the cursor to all ordered values and invalidate it when sorting changes. Verify composite indexes and case-insensitive collation across page boundaries using tied records. See the [sorting notes](../work/done/advanced-sorting/tech-debt.md).

- Dashboard scaling consideration — Complete collection reads repeat some relationship lookups. Reassess aggregation and server-side ordering if the catalog grows enough to require pagination. See the [task notes](../work/done/dashboard-event-sorting/tech-debt.md).

- `TD-read-functionality-1` (review ID `TD-read-functionality-F1`, minor) — In `web/src/views/ReadView.vue`, whitespace-only IDs can leave relationship links and blank-name list entries without readable labels. Provide a visible fallback such as the percent-encoded ID. Preserve the raw route parameter and test both link text and destination for each case.

- TODO(TD-api-validation-crud-1) — Cloud configuration in `api/src/firebase-admin.js` rejects inherited `FIREBASE_EMULATORS_PATH` even though it only specifies an installation path. Clear it in the launching shell with `Remove-Item Env:FIREBASE_EMULATORS_PATH -ErrorAction SilentlyContinue`. Resolve separately with tests accepting the path and continuing to reject actual emulator redirects.

## Resolved

- `TD-authentication-2` — [PR #12](https://github.com/Daryaanto/GigTrack/pull/12) restricts catalog controls and form routes to verified administrators. [T2–T4, T6 and T7](../work/done/frontend-crud/test-report.md#automated-tests) cover role refresh, account changes, access denial and obsolete requests.

- `TD-authentication-1` — [PR #11](https://github.com/Daryaanto/GigTrack/pull/11) verifies authentication and administrator privileges for every catalog mutation. [T3 and T4](../work/done/api-validation-crud/test-report.md#automated-tests) cover guest, regular and administrator requests across seeded, manual and API records.
