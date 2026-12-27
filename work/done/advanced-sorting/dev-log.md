---
task: advanced-sorting
artifact: dev-log
plan_version: 2
round: 2
status: done
---

# Advanced event sorting development log

## Increment 1 — comparison and validation

- Commit ee36481 Add prioritized event sorting and configuration validation.
- Extended web/src/eventSort.js with ordered field and direction pairs, whole-configuration validation and a lexicographic comparator. The temporary single-option adapter kept the original view and store working through this increment.
- Extended web/test/EventSort.test.js with deliberate primary, secondary, tertiary and fourth-field ties, mixed directions, changed priority, sparse inputs and exact identity checks on frozen fixtures.
- The comparator keeps the existing English text collation for names and venues and raw ISO order for dates. Type uses explicit concert and festival ranks. Ascending raw document ID resolves complete ties.
- Budget is 47 changed production lines in one file with no dependency changes. No scope or plan deviations.
- Checks on Node 22.18.0 in a source copy without local environment files. The npm 10 offline install failed with Windows EPERM and ERR_INVALID_ARG_TYPE, including on an escalated retry. Reused the archived Task 10 installed dependencies after checking both lockfile hashes. Verified the two changed files against the test copy by SHA-256.
- Focused Vitest passed 17. Full Vitest passed 240 with the emulator-backed case skipped. API passed 81 with the offline seed case skipped. Vite built 72 modules successfully. The separate offline seed test initially hit the 30-second child-process timeout in the sandbox and passed on the approved loopback retry. No lint script is configured.

## Increment 2 — Pinia preference and Events controls

- Commit 6bd5ed3 Add accessible multi-criteria sorting controls to Events.
- EventSortControls.vue supplies labeled native controls with four unique fields, per-field direction labels, visible precedence, reset and focus restoration. Its flex layout wraps controls and inherits application colors.
- catalog.js exposes a read-only computed preference backed by detached frozen field/direction pairs. Its setter rejects invalid updates and the existing authentication generation watcher restores the default. Catalog revisions, routes, and same-account claim transitions preserve the preference.
- ReadView.vue uses the new controls on the Events list and applies its existing computed sorting to the latest catalog rows. eventSort.js removes the temporary string adapter and supplies field and direction labels. Dashboard order continues to come from dashboard.js.
- EventSort.test.js and CatalogStore.test.js verify the canonical array format, invalid configuration handling and session reset. ReadView.test.js verifies both roles, all four priorities, focus, reset, duplicates, navigation, current results after refresh and no extra fetch on preference changes.
- ReadIntegration.test.js extends the existing mounted Express and disposable Auth/Firestore test with tied records, mixed directions, both roles, all four edit fields, create/delete and explicit Dashboard order. It retains separate ID tracking and attempts every temporary event deletion in cleanup.
- Budget is 232 changed production lines in four files. No runtime dependencies or scope deviations.
- Checks with Node 22.18.0, using the same isolated dependencies as Increment 1. Focused Vitest passed 62. Full Vitest passed 241 with one emulator-backed case skipped. API passed 81 with the unchanged offline seed case skipped. Vite built 74 modules. The mounted integration passed separately against loopback demo-gigtrack Auth and Firestore after an approved retry of sandboxed emulator startup. The four additional events were removed and the emulators stopped. All eight changed source and test files matched the isolated copy by SHA-256. Git whitespace check passed.
- Review focus is preservation of focus as row positions change, validation before updating the canonical configuration, and isolation of Dashboard ordering and session resets.

## Fix round 2 — F1 temporary fixture cleanup

- Commit 83bebf4 Make advanced sorting integration fixture cleanup failure-safe.
- The mounted test tracks every successful extra Events POST from the cloned response before returning it to client validation. Linked CRUD keeps its existing tracker.
- Cleanup attempts every tracked ID independently with authorization obtained from the disposable emulator while the test account is an administrator. A failed role transition cannot prevent the attempts. Failures are collected with per-record status.
- The test confirmed a committed event whose simulated response was rejected by the client, revoked the test account's admin role, and verified cleanup of every extra event using persisted reads. It also covered the already-deleted fixture's 404 during cleanup.
- The fix changed one test file, with zero production lines or runtime dependency changes. Full Vitest passed 241 with one emulator-backed case skipped. API passed 81 with the unchanged offline seed case skipped. The Vite build passed with 74 modules. The mounted integration passed separately against disposable loopback Auth/Firestore and both emulators stopped. The tested file matched the working tree by SHA-256 and Git whitespace checks passed.
