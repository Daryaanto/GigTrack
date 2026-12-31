---
task: catalog-sorting-scroll
artifact: test-report
round: 1
tested_commit: e2f9e2f
verdict: pass
---

# Test report for catalog-sorting-scroll, round 1

## Environment

- Windows 10.0.26300, Node 22.18.0, npm 10.9.0. The reviewed commit was `7e310a5`. The diff to HEAD outside `work/` was empty.
- Clean suites used a tracked-file copy without local overrides. After a sandbox install failed, a separate clean copy succeeded with ComSpec and the npm script shell set to `C:\Windows\System32\cmd.exe`. Commands below use npm through `node D:\Apps\Node.js\node_modules\npm\bin\npm-cli.js`.
- Integration used a separate tracked-file copy with existing dependency junctions, Java 24, Firebase CLI 14.14 and isolated configuration. Each serial command started fresh Auth and Firestore emulators for `demo-gigtrack` on loopback ports 9099 and 8080. No cloud maintenance or verification.
- Playwright Chromium 140.0.7339.16 used independent authenticated admin and regular contexts, local Express and Vite on port 35173 for the client. External requests were blocked. Authenticated Express requests created 45 temporary records per collection.

## Automated tests

- `npm --prefix api ci --offline --include=optional --no-audit --no-fund` installed 306 packages. The same command with `--prefix web` installed 221.
- `npm --prefix api test -- --test-concurrency=2` passed 101, failed 0, skipped 1. Before emulator startup, `GIGTRACK_SEED_OFFLINE=1` with `node --test --test-name-pattern=T12 api/test/seed.test.js` passed the skipped test separately in the repository.
- `npm --prefix web test` passed 341, failed 0, skipped 1 across 17 passing files and the gated integration file. The mounted check passed separately through read-ui.
- `npm --prefix web run build` succeeded with 1,655 modules transformed. No lint command is configured.
- The 11 serial emulator checks passed on their final runs. Admin smoke and authentication succeeded, Firestore rules passed 129, write-records passed 11 on rerun, write-api passed 6, read-api, mounted read-ui and pagination passed 1 each, and seed full, recovery and browse passed 1 each. See F1 for the first write-records result.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 | Yes, backfill-created-at | Pass. Isolated dry run, confirmation, 401 missing records in bounded batches, metadata, skip, preconditions, rerun, errors and cleanup. |
| T2 | Yes, seed, seed-cloud and seed integration | Pass. Both seed paths, guards, conflicts, timestamp preservation, relationships, recovery and browse. Cloud behavior used doubles. |
| T3 | Yes, catalog-validation, ticket-response, write-api and write-records | Pass on final run. All three entities, spoof rejection, post-commit failures, retries, versions, references, permissions and delete races. |
| T4 | Yes, read-fixtures, read-api, pagination and read-router | Pass. Six global orders, timestamp precision, legacy data, ties, 20/20/5, empty and exact pages, invalid values and cursors, deleted anchors and bounded joins. |
| T5 | Yes, Api, CatalogStore and ReadView | Pass. URLs, sort resets, keyboard controls, empty and failure states, stale continuation, navigation and logout. |
| T6 | Yes, CatalogRealtime and ReadView | Pass. Combined revisions, overlapping requests, retained ranges, retry, fresh continuation, duplicates, shrinkage and scroll spies. |
| T7 | Yes, EventSort, CatalogStore, ReadView and ReadIntegration | Pass. Priorities, directions, default, reset, focus, full sorting before reveal, observer cleanup, live depth and mounted CRUD. |
| T8 | Yes, DashboardView, CatalogForms, Relationships and full suites | Pass. Totals, upcoming events, drafts, choices, notices and security. |
| T9 | Yes, Chromium checks E1–E5 | Pass. Separate sessions and real browser rendering. |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Immutable creation time | T3, T4, E3 | Pass |
| R2 Backfill safety | T1 | Pass |
| R3 Both seed paths | T2 | Pass |
| R4 Default order and legacy values | T4, T7, E1, E6 | Pass |
| R5 Global artist and ticket order | T4, E1–E3 | Pass |
| R6 Safe continuation | T4, T5 | Pass |
| R7 Advanced Events order | T7, E2, E3 | Pass |
| R8 Progressive Events display | T7, E1, E2, E4 | Pass |
| R9 User changes | T5–T7, E2 | Pass |
| R10 Live changes | T6, T7, E3 | Pass |
| R11 Refresh races | T5–T7, E3 | Pass |
| R12 UI and regressions | T3, T5–T9 | Pass |
| R13 Evidence and guidance | T1–T9, E6 and this report | Pass |

## Exploratory checks

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Open and scroll each catalog at 1280×780 and 360×780 in light and dark themes. | Ordered 20, 40 and 45 rows with no horizontal overflow. | All 12 combinations matched expected IDs and widths. | Pass |
| E2 | Change to descending name or price at depth, reveal again and reset Events. | Return to the top with 20, then 40 and 45. Events stays local. | IDs and reset matched. After initial load each paged list made five GETs for two appends, sort and two appends. Events made zero. | Pass |
| E3 | At 1280 light, leave regular user at 40 rows and scrollY 600. Create, edit and delete through admin UI for each catalog in newest and ascending explicit order. | Preserve selection and position, update IDs without reload and resume with fresh continuation. | All six scenarios matched at 40 and continued to 45 after deletion. Creation and edit kept scrollY 600 and creation time stayed fixed. Newest inserted at index 0. Explicit insertion at 10 moved to 5 for names or 15 for price. | Pass |
| E4 | Disable IntersectionObserver, reload each catalog and use Enter then Space on Load More. | Reload shows newest first and keyboard reveals both groups. | All three reloaded in default order and reached 40 then 45. | Pass |
| E5 | Try regular add, change data while another authenticated admin holds a draft and inspect Dashboard. | Deny regular access, retain draft and count complete collections. | Access denied, draft preserved and totals 45 each. First harness assumed a new tab inherited authentication. Explicit login fixed the setup. Completed run had no uncaught page errors. | Pass |
| E6 | Inspect README against tested interfaces and limits. | Describe migration, seeds, API, indexes, comparisons, reads and scaling. | Documents missing-field exclusion, legacy nulls, cursor rules, UTF-8 limits, English collation, repeated reads, separate snapshots and full Events cost. | Pass |

Invalid input, missing or wrong credentials, failed refresh recovery and shrinkage were covered by automated checks. The browser live checks used desktop light mode. Responsive checks covered both themes at both widths.

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| F1 | First write-records run rejected “PATCH cannot resurrect a deleted ticket” with gRPC 3 INVALID_ARGUMENT, “Transaction is invalid or closed”, instead of application 404. The emulator logged the same warning. | Run write-records on fresh emulators. Unchanged fresh rerun passed all 11. Cause unconfirmed. | Intermittent, non-blocking on rerun |

## Known issues to record

| Description | Severity |
| --- | --- |
| Monitor F1 if the transaction race recurs. | Intermittent |
| Historical cloud backfill, deployed index configuration and billing were outside this local verification. | Scope limitation |

## Decision

Pass on the final runs. Stop for student verification before GitOps, PR preparation or archival. The student owns Git commits.
