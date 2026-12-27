---
task: dashboard-event-sorting
artifact: test-report
round: 1
tested_commit: ab2225a
verdict: pass
---

# Test report: dashboard-event-sorting, round 1

## Environment

- Windows, Node 22.18.0, npm 8.19.4 for the successful clean installs, headless Chromium 140.0.7339.16.
- Review approved at 014b1a8. The diff through ab2225a outside work/ was empty. The isolated test copy matched 96 tracked API, web and Firebase files by hash. Only tracked configuration examples were included. Inherited cloud settings were cleared.
- Local Express, Vite and disposable demo-gigtrack Auth and Firestore emulators. No real cloud project, credentials or cloud data were used. Manual cloud verification remains with the student.

## Automated tests

Both clean installs succeeded using Node with npm-cli.js and `--prefix <package> ci --include=optional --no-audit --no-fund --prefer-offline` (306 API packages and 220 web packages). No lint command is configured.

| Directory and command | Passed | Failed | Skipped |
| --- | ---: | ---: | --- |
| api, `node --test --test-concurrency=1` | 81 | 0 | 1 offline seed |
| Root, `node --test --test-name-pattern=T12 api/test/seed.test.js` with GIGTRACK_SEED_OFFLINE=1 only for this run | 1 | 0 | 0 |
| web, `node node_modules/vitest/vitest.mjs run --maxWorkers=2` | 233 | 0 | 1 mounted integration |
| web, `node node_modules/vite/bin/vite.js build` | 72 modules transformed | 0 | 0 |

All ten serial `firebase emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/<entry>"` runs exited successfully on fresh emulators. Both default-suite skips ran separately. Script results and nested mounted checks are listed separately to avoid inflating counts.

| Entry under api/ | Result |
| --- | --- |
| scripts/check-firestore.js | Smoke script passed |
| integration/auth.js | Script passed for accepted and rejected tokens, admin access, role changes and token lifetime |
| integration/firestore-rules.js | 41 passed |
| integration/write-records.js | 10 passed including transaction races |
| integration/write-api.js | 4 passed |
| integration/read-api.js | 1 passed |
| integration/read-ui.js | 1 mounted Vue CRUD test passed against Express and emulator persistence |
| integration/seed.js full, recovery, browse | 1 passed in each of three runs, including separate mounted seed browsing |

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 Dashboard.test.js | yes | Pass. Local midnight, calendar boundaries, empty and past lists, preview limit and ties. |
| T2 DashboardView.test.js | yes | Pass. Mocked auth and HTTP, session initialization, safe return, both roles, history, totals and destinations. |
| T3 DashboardView.test.js | yes | Pass. Loading, zeros, all past, malformed data, network, 500, 401 and selective retry. |
| T4 DashboardView.test.js | yes | Pass. Mocked writes across three resources, stale revision, logout and account replacement. |
| T5 EventSort.test.js | yes | Pass. Eight orders, defaults, case, accents, ties, frozen inputs and exact record preservation. |
| T6 ReadView.test.js | yes | Pass. Both roles, immediate ordering without reads, detail links, empty lists, themes and session resets. |
| T7 ReadIntegration.test.js | yes | Pass. Mounted User and Admin flows verified persisted ordering and dashboard changes after creation, concert-to-festival date edit and deletion. |
| T8 Existing API and web suites | yes | Pass. Authentication, rules, read projections, validation, feedback, transaction conflicts, CRUD and seed regression checks above. |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Protected navigation, both roles and public pages | T2, T7, T8, E1, E2, E5 | pass |
| R2 Seven complete totals and confirmed zeros | T1–T3, T7, E1, E2 | pass |
| R3 Inclusive local today, leap, month and year boundaries | T1, T2, T7 | pass |
| R4 Five nearest events, fields, tie order and links | T1, T2, T7, E3, E5 | pass |
| R5 Independent loading, failures, retries and empty states | T3, E1 | pass |
| R6 Mutation refresh and protection against stale replies | T4, T7, E5 | pass |
| R7 Labelled selector, eight options, immediate changes and default | T5, T6, T7, E4 | pass |
| R8 Immutable ordering and unique detail destinations | T5, T6, T7, E4 | pass |
| R9 In-memory selection across navigation and CRUD, reset on new session or fresh store | T6, T7 | pass |
| R10 Admin-only controls, forms, feedback and relationships | T7, T8, E4 | pass |
| R11 Keyboard access and responsive layout in both themes | T3, T6, E3, E4 | pass |

## Exploratory checks

A temporary browser script drove Chromium against the running application in a separate emulator session. Browser traffic stayed on loopback.

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Open /dashboard as guest, try empty input and a wrong password, then sign in as User | Require login, reject invalid attempts and return to the empty dashboard | Login redirect, invalid empty input, wrong-password alert, then seven zeros on Dashboard | pass |
| E2 | Add two temporary events with 120-character names and venues and reload Dashboard | Restore session and show both upcoming events | Artists, events, concerts, festivals, upcoming, past and tickets showed 0, 2, 1, 1, 2, 0, 0 | pass |
| E3 | At 360 and 1280 px in light and dark themes, focus All events using Shift+Tab and Tab, then press Enter | Visible focus, no horizontal overflow and working navigation | Focus outline distinct from background, dashboard fit all four combinations and Events opened | pass |
| E4 | At the same four settings, tab to Sort events, use Home, ArrowDown and Home, then go Back | Visible focus, reversible order, no overflow or User write controls | Distinct outline, first link changed from a to b to a, no overflow or Add control, Back returned to Dashboard | pass |
| E5 | Use Forward and Back, activate a preview with Enter and sign out | History and detail link work, then protected content disappears | History worked, /events/a opened and sign-out redirected to login with dashboard data and navigation removed | pass |

The browser script removed both temporary events and the disposable user, then stopped Chromium, Vite and Express. The emulator sessions shut down after their runs.

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| None | | | |

## Known issues to record

| Description | Severity |
| --- | --- |
| Initial sandboxed npm 10 offline install failed with EPERM and ERR_INVALID_ARG_TYPE. Approved retry with npm 8.19.4 succeeded with a Faker npm >=9 engine warning and dependency deprecation warnings. | Low, local tooling |
| Independent collection reads can reflect different snapshots. A dashboard left open over midnight refreshes the reference day on the next event read or re-entry. Both limits are documented in the task debt file. | Low, accepted design limits |

## Decision

Pass. All eight planned test groups and eleven acceptance criteria passed. Stop for student verification before GitOps. No final documentation or archive changes were made.
