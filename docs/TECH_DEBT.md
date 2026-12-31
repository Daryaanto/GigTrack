# Technical debt

Task 13 recorded no deferred fixes. Its [operating limits](../work/done/realtime-updates/tech-debt.md#operational-limits) cover the shared versions document, full collection reads and retry behavior.

## Open

- TODO(TD-ui-ux-polish-F1) — [Review F1](../work/done/ui-ux-polish/review.md#findings) found that whitespace-only legacy IDs can leave a blank ticket ID and an unnamed event link in `TicketCard.vue`. Show the encoded fallback while preserving the original route parameter. Test two-space IDs for both records, including the link name and destination `/events/%20%20`.

- `TD-infinite-scroll-2` — Artist and Ticket lists keep loaded rows in memory. Live refresh rebuilds each loaded page, repeating lookahead and relationship reads. Ticket pages can also read related events and artists. Dashboard and relationship selectors still read complete collections. Measure these costs as the catalog grows. See the [pagination limits](../work/done/infinite-scroll/tech-debt.md#operational-limits).

- `TD-advanced-sorting-1` — Events sorting requires the complete collection. Browser memory, transfer and sorting costs grow with the number of events. If these costs become significant, evaluate alternatives against the existing multi-criteria order, text collation and ascending ID tie-breaker. See the [sorting notes](../work/done/advanced-sorting/tech-debt.md).

- Dashboard scaling consideration — Complete collection reads repeat some relationship lookups. Reassess aggregation and server-side ordering if the catalog grows enough to require pagination. See the [task notes](../work/done/dashboard-event-sorting/tech-debt.md).

- `TD-read-functionality-1` (review ID `TD-read-functionality-F1`, minor) — In `web/src/views/ReadView.vue`, whitespace-only IDs can leave relationship links and blank-name list entries without readable labels. Provide a visible fallback such as the percent-encoded ID. Preserve the raw route parameter and test both link text and destination for each case.

- TODO(TD-api-validation-crud-1) — Cloud configuration in `api/src/firebase-admin.js` rejects inherited `FIREBASE_EMULATORS_PATH` even though it only specifies an installation path. Clear it in the launching shell with `Remove-Item Env:FIREBASE_EMULATORS_PATH -ErrorAction SilentlyContinue`. Resolve separately with tests accepting the path and continuing to reject actual emulator redirects.

## Resolved

- `TD-infinite-scroll-1` — [PR #16](https://github.com/Daryaanto/GigTrack/pull/16) removed the temporary Events readiness check. The Events view sorts the complete authenticated list locally.

- `TD-authentication-2` — [PR #12](https://github.com/Daryaanto/GigTrack/pull/12) restricts catalog controls and form routes to verified administrators. [T2–T4, T6 and T7](../work/done/frontend-crud/test-report.md#automated-tests) cover role refresh, account changes, access denial and obsolete requests.

- `TD-authentication-1` — [PR #11](https://github.com/Daryaanto/GigTrack/pull/11) verifies authentication and administrator privileges for every catalog mutation. [T3 and T4](../work/done/api-validation-crud/test-report.md#automated-tests) cover guest, regular and administrator requests across seeded, manual and API records.
