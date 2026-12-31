# Known issues

- `KI-ui-ux-polish-1` (minor) — Whitespace-only legacy ticket and event IDs can appear blank and leave the event link unnamed. See [TD-ui-ux-polish-F1](TECH_DEBT.md#open).
- `KI-ui-ux-polish-2` (coverage limitation) — [Visual checks](../work/done/ui-ux-polish/test-report.md#known-issues-to-record) used Chromium and local emulators. Physical touch devices, screen readers, Firefox, WebKit, exhaustive contrast checks and cloud behavior remain unverified. The local Auth warning is specific to the emulator.

- `KI-realtime-updates-1` (Windows tooling) — npm 10 failed clean installs with `ERR_INVALID_ARG_TYPE`. Both installs succeeded with Node 22.18.0 and npm 8.19.4. Existing dependency deprecation warnings remain. See the [test report](../work/done/realtime-updates/test-report.md#failures-and-known-issues).
- `KI-realtime-updates-2` (coverage limitation) — Browser testing used desktop Chromium and local emulators. Cloud IAM, production latency and other browsers remain unverified. See the [browser results](../work/done/realtime-updates/test-report.md#exploratory-checks).
Browser checks verified empty lists, missing details and loading and error states through both Vite proxies. Mounted Vue tests followed links between temporary records through Express and the emulator. Cloud IAM remains unverified.

## Open

- `KI-catalog-sorting-scroll-1` (intermittent) — In the deleted-ticket PATCH race, the emulator returned gRPC 3 (invalid or closed transaction) instead of the expected application 404. All 11 write-records cases passed unchanged on fresh emulators. Monitor for recurrence. The cause remains unknown. See [F1](../work/done/catalog-sorting-scroll/test-report.md#failures).
- `KI-catalog-sorting-scroll-2` (scope limitation) — [Local checks](../work/done/catalog-sorting-scroll/test-report.md#known-issues-to-record) did not verify the student-reported cloud backfill, deployed indexes or billing.

- `KI-infinite-scroll-1` (pagination) — Each page reflects a separate read. GigTrack notifications rebuild loaded pages. Inserts before the cursor that bypass notifications, such as seed writes, may require reopening the list. Deleting the previous page's last record still allows continuation.
- `KI-infinite-scroll-2` (Windows tooling) — A locked native module interrupted installation, and system npm omitted the Windows Rolldown binding. The isolated web install succeeded with Node 22.18.0, npm 10.9.3 and `ci --include=optional --ignore-scripts`. See the [installation notes](../work/done/infinite-scroll/test-report.md#failures-and-known-issues).
- `KI-infinite-scroll-3` (coverage) — [Automated browser checks](../work/done/infinite-scroll/test-report.md#exploratory-checks) used Chromium 140 and disposable emulators. They did not cover screen readers or live cloud operation.

- `KI-advanced-sorting-1` (Windows tooling) — Clean installs passed with Node 22.18.0 and npm 8.19.4. Faker requested npm 9 or later and npm reported existing uuid and whatwg-encoding deprecations. See the [test results](../work/done/advanced-sorting/test-report.md#automated-tests).
- `KI-advanced-sorting-2` (coverage) — [Keyboard and layout checks](../work/done/advanced-sorting/test-report.md#exploratory-checks) used desktop Chromium at 360 and 1280 pixels in both themes. Physical devices, screen readers and cloud IAM were outside the automated checks.

- `KI-dashboard-event-sorting-1` (Windows tooling) — The sandboxed npm 10 offline clean install failed with permission and argument errors. The isolated retry with Node 22.18.0, npm 8.19.4 and `ci --include=optional` succeeded for both packages, with a Faker npm engine warning and dependency deprecation warnings. See the [test report](../work/done/dashboard-event-sorting/test-report.md#automated-tests).
- `KI-dashboard-event-sorting-2` (display limits) — The dashboard's independent collection reads can reflect different snapshots during concurrent changes. A dashboard left open over midnight uses the previous reference date until the next event read or re-entry.

- `KI-validation-feedback-1` (Windows tooling) — The npm wrapper selected Node 22.11 and the install omitted the Windows Rolldown binding. [Round 2](../work/done/validation-feedback/test-report.md#automated-tests) succeeded with Node 22.18.0 invoking `npm-cli.js` directly and `ci --include=optional` for both packages.
- `KI-validation-feedback-2` (low) — Clean installs still report the transitive `uuid` and `whatwg-encoding` warnings tracked in `KI-firestore-setup-1` and `KI-vue-foundation-1`. Tests and build passed.
- `KI-validation-feedback-3` (coverage limitation) — [Chromium checks](../work/done/validation-feedback/test-report.md#exploratory-checks) covered keyboard focus and linked messages in both themes at 360 and 1280 pixels with disposable emulators. Screen-reader announcements, other browser engines and live cloud configuration remain unverified.

- `KI-frontend-crud-1` (low) — Clean installations reproduced the existing transitive `uuid` and `whatwg-encoding` deprecation warnings. Both installs and the build passed. See the [test report](../work/done/frontend-crud/test-report.md#known-issues-to-record).
- `KI-frontend-crud-2` (coverage limitation) — Automated browser checks used resized desktop Chromium and disposable Firebase emulators. They do not establish physical-device behavior or cloud IAM. Repeat [E4](../work/done/frontend-crud/test-report.md#exploratory-checks) if the Firebase Auth warning changes height, class or placement.

- `KI-api-validation-crud-1` (low) — Two Windows configuration tests timed out while starting Node child processes for port parsing and an absent environment file. An [unchanged rerun](../work/done/api-validation-crud/test-report.md#automated-tests) passed all 81 enabled API tests. Capture process timings if this recurs on slower Windows runs.
- `KI-api-validation-crud-2` (low) — Inherited `FIREBASE_EMULATORS_PATH` can prevent cloud startup. See [TD-api-validation-crud-1](TECH_DEBT.md#open) for the shell-only workaround and regression criteria.

- `KI-seed-data-1` (low) — The seed-data clean installs reproduced the `uuid` and `whatwg-encoding` deprecation warnings tracked as `KI-firestore-setup-1` and `KI-vue-foundation-1`. Installation and tests passed. See the [seed-data test report](../work/done/seed-data/test-report.md#known-issues-to-record).

- `KI-vue-scaffold-compliance-1` (low) — Some transitive web dependencies require Node.js 22.18.0 or later within 22.x. The clean install, tests and build passed on 22.12.0 with engine warnings before and after migration. Use 22.18.0 or later within 22.x to avoid these warnings.

- `KI-read-functionality-1` (minor) — Whitespace-only IDs can leave relationship links or blank-name list entries without readable labels. See [review F1 and its fix criteria](TECH_DEBT.md#open).
- `KI-read-functionality-2` (unconfirmed) — One development run passed 17 of 18 API tests. The failing case and cause are unknown. Four reruns and independent testing passed all 18. Capture full runner output if it recurs.
- `KI-read-functionality-3` (low) — Installation reproduced the existing `uuid` and `whatwg-encoding` warnings tracked below as `KI-firestore-setup-1` and `KI-vue-foundation-1`.

- `KI-firestore-setup-1` (low) — npm warns that transitive API dependencies `uuid` 8 and 9 are deprecated. Installation and tests succeeded. The web installation also reproduced `KI-vue-foundation-1`.

- `KI-vue-foundation-1` (low) — npm warns that `whatwg-encoding@3.1.1`, a transitive development dependency of the web client, is deprecated. Installation and tests succeeded.

## Resolved

- `KI-environment-config-1` (low) — The README and architecture described port 3000 as fixed. [PR #2](https://github.com/Daryaanto/GigTrack/pull/2) documents the default and how to override it.

- `KI-authentication-1` (resolved in [PR #10](https://github.com/Daryaanto/GigTrack/pull/10)) — [Testing](../work/done/authentication/test-report.md#known-issues-to-record) found obsolete anonymous browsing instructions. The [README](../README.md#browse-local-records) now covers both emulators, sign-in and protected reads.
