---
task: validation-feedback
artifact: test-report
round: 1
tested_commit: a83e488
verdict: fail
---

# Validation Feedback — Test report round 1

## Environment

Windows, Node 22.18.0, npm 8.19.4, Vite 8.4.5, Vitest 5.1.2, OpenJDK 24, headless Chromium 140.0.7339.16. Clean branch, review round 2 approved ba7fb8d, empty non-work diff since review. The testing session matched all 71 source, test and integration files by SHA-256. Parent launched commands in a disposable copy with tracked example fixtures, no private environment files, and loopback demo-gigtrack Auth and Firestore. Browser requests restricted to Vite and local Auth. No cloud data or credentials used.

## Automated tests

Clean npm ci installed 306 API packages. Initial web ci used the npm wrapper's Node 22.11 and omitted the Windows Rolldown binding, blocking Vitest and Vite startup. Running npm-cli.js explicitly with Node 22.18 and --prefix web ci --include=optional installed 220 packages. The clean rerun passed. No lockfile or project dependency edits.

| Command or suite | Result |
| --- | --- |
| npm --prefix api test | 81 passed, 1 conditional skip |
| GIGTRACK_SEED_OFFLINE=1 and node --test --test-name-pattern=T12 api/test/seed.test.js | Skipped case passed separately |
| npm --prefix web test | 198 passed, 1 conditional integration skip |
| npm --prefix web run build | Passed, 68 modules |
| scripts/check-firestore.js and integration/auth.js | Two standalone checks exited 0 |
| integration/firestore-rules.js | 41 passed |
| integration/write-records.js and write-api.js | 10 transaction and 4 HTTP tests passed |
| integration/read-api.js and read-ui.js | 1 API and 1 mounted integration passed, including the skipped web case |
| integration/seed.js full, recovery and browse | 1 passed per scenario |

Each integration ran separately via `firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/<entry>"` with the plan's demo exports. No lint script exists.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 CatalogValidation and Relationships | Yes | Passed pure field rules and payload checks |
| T2 CatalogForms | Yes | Passed mounted forms, routing and delayed claim refresh |
| T3 Relationships | Yes | Passed mounted picker and numeric simulations, see E2 and E3 |
| T4 Api | Yes | Passed mocked HTTP, cancellation and uncertain outcomes |
| T5 ReadView | Yes | Passed mounted delete, notices and role changes |
| T6 CatalogStore | Yes | Passed locking, invalidation and notice ownership |
| T7 ReadIntegration | Yes | Passed mounted Vue with actual Express and emulators, including a real stale-reference 400, replacement, both 409s and all nine notices |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Interaction and invalid Save | T1–T3, T7, E2 | Fail |
| R2 Names and event details | T1–T3, E2, E4 | Pass for tested rules. Recheck first date edit during FT1 because it shares the capture handler. |
| R3 Lineups | T1, T3, E1, E4 | Pass |
| R4 Ticket price and event | T1, T3, E3 | Fail |
| R5 Rejection and stale choices | T2–T4, T7 | Pass |
| R6 Session and permissions | T2, T4–T7, AuthNavigation, E1, E4 | Pass |
| R7 Missing and conflicting records | T2, T4, T5, T7, E1, E4 | Pass |
| R8 Uncertain outcomes | T2–T5 including F1 regressions | Pass |
| R9 Pending writes | T2, T5, T6 | Pass |
| R10 One success notice | T2, T5–T7, E4 | Pass |
| R11 Focus, labels and layouts | T2, T3, T5, E2–E4 | Fail |
| R12 Integration and regression evidence | All suites and E1–E4 | Pass |

## Exploratory checks

Temporary Playwright Core and API scripts used fresh emulator sessions. Diagnostic retries used Enter after missed clicks and repeated field fills to continue testing. These workarounds do not count as passing the affected flows.

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Submit malformed guest and spoofed User writes, create five-artist leap-day festival and ticket, try duplicate artists, invalid conversion and stale event, then clean up | 401, 403, three 400s, unchanged records, two 409s, valid conversion and child-first cleanup | All assertions passed including 204 then 404 | Pass |
| E2 | Focus blank artist name, enter spaces and click Save once | Summary and focus on invalid name | Inline message shifted Save from y=294.625 to 320.234 at pointer y=313. Mouseup and click landed on fieldset. Enter then submitted and focused name. Also reproduced on ticket. | Fail |
| E3 | Select event, enter zero, correct to 12, type e, attempt Save, correct to 12.75 and save, then edit to 16.25 | Block invalid input and persist exact corrections | Zero reverted to empty. Incomplete exponent blocked persistence, but correction reverted to 12 and Firestore stored 12. First edit also reverted to 12. | Fail |
| E4 | Check guest and User access, admin CRUD, keyboard dismissal, history, festival switch, direct edit, missing targets, conflicts, Escape, both themes at 360 and 1280 widths | Correct navigation, readable linked errors, visible focus, no overflow, reachable Save and Cancel | With diagnostic retries all 12 entity/theme/width combinations passed focus, error association, overflow and button hit tests. Child-first deletion left all three collections empty. | Pass with E2/E3 excluded |

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| FT1 | Native number changes can revert before Vue commits them. Check capture-phase validity updates in CatalogFormView.vue, including the analogous date path. | Repeat E3 with real browser events. Verify exact displayed and persisted values, first edits and correction after incomplete input. | Blocker |
| FT2 | Blur feedback moves the action under a pointer before click dispatch. | Repeat E2 without a preliminary Tab. Verify one click on Save reveals all invalid fields and focuses the first. Check Cancel too. | Major |

## Known issues to record

The npm wrapper selected an older Node for installation. Explicit Node 22.18 resolved it. Existing uuid and whatwg-encoding deprecation warnings remain. Browser exploration did not test a screen reader or real cloud configuration.

## Decision

Fail. After the manual test-report commit return to task-development for FT1 and FT2, then repeat independent review and Task Testing. Servers and emulator sessions stopped. No GitOps.
