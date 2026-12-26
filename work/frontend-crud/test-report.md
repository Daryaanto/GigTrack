---
task: frontend-crud
artifact: test-report
round: 1
tested_commit: 4d91c2e
verdict: fail
---

# Test report: Entity Forms & Frontend CRUD, round 1

## Environment

- Windows NT 10.0.26300, Node 22.18.0, npm 10.9.0, Vitest 5.1.2, Vite 8.4.5, Firebase CLI 14.14.0, Java 24, Firestore emulator 1.19.8. No lint script.
- Review round 2 approved `6efafb9`. The diff from there to `4d91c2e` outside work was empty. F1 and F2 have mounted regression coverage in T4 and T6.
- Used disposable copies of the API, web and rules inputs. Excluded local environment files and cleared Google, Firebase, GCLOUD, Vite and GigTrack overrides. Default tests and build used clean installations. Emulator runs used a separate synchronized source copy with installed dependencies and an isolated CLI configuration.
- Only demo-gigtrack, Auth 127.0.0.1:9099 and Firestore 127.0.0.1:8080. Checked free emulator ports between serial runs. Temporary accounts and records were confined to disposable emulators. No cloud project, real credentials or cloud seed operations were used.

## Automated tests

Clean npm ci installed 306 API and 220 web packages using the lockfiles, --prefer-offline --no-audit --no-fund. Used Node with npm-cli.js and an explicit Windows command processor for lifecycle scripts. In api, `node --test` passed 81, failed 0, skipped 1. In web, `node node_modules/vitest/vitest.mjs run` passed 142, failed 0, skipped 1. A JSON reporter rerun confirmed counts. `node node_modules/vite/bin/vite.js build` passed with 68 modules. Both conditional tests passed separately.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 | Api.test.js | 30 passed, mocked transport, destinations, role checks and response classification |
| T2 | CatalogStore.test.js | 8 passed, locks, independent readers, late replies and session reset |
| T3 | AuthNavigation.test.js | 19 passed, mounted access guards, redirects, session transitions and draft visibility |
| T4 | CatalogForms.test.js | 15 passed, mounted artist flows, errors, duplicate prevention and F1 |
| T5 | Relationships.test.js | 22 passed, event and ticket forms, validation, 100/300 choices, recovery and diffs |
| T6 | ReadView.test.js | 29 passed, mounted reads, all delete flows, conflicts, keyboard focus and F2 |
| T7 | ReadIntegration.test.js via read-ui.js | One conditional mounted jsdom test passed through real Express and disposable Auth and Firestore. Three 201s, three 200 PATCHes, two 409s, three 204s and independent 404 reads after removal. |
| T8 | Remaining regression suites | App 6, AuthStore 9 and FirebaseAuth 4 passed. API, build and emulator results below. |

Run offline T12 with GIGTRACK_SEED_OFFLINE=1 and port 8080 free using `node --test --test-name-pattern=T12 api/test/seed.test.js`. One passed. Clear that flag before emulators. Use the [Task 6 demo exports](../done/authentication/test-report.md#reproduction-and-manual-demonstration) and [Task 7 serial commands](../done/api-validation-crud/pr.md#how-to-test). Each row below ran separately with Firebase CLI emulators:exec --only auth,firestore --project demo-gigtrack and the indicated Node entry point. Counts include nested Node subtests where reported.

| Entry point under api | Result |
| --- | --- |
| scripts/check-firestore.js | Connectivity script exited 0 |
| integration/auth.js | Admin verification, role changes and token lifetime script exited 0 |
| integration/firestore-rules.js | 41 passed |
| integration/write-records.js | 10 passed including transaction races |
| integration/write-api.js | 4 passed including seed, manual and API record origins |
| integration/read-api.js | 1 passed |
| integration/read-ui.js | T7 above, 1 passed |
| integration/seed.js full | 1 passed |
| integration/seed.js recovery | 1 passed |
| integration/seed.js browse | 1 passed including a nested mounted read check without CRUD opt-in |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Shared drafts, cancellation, pending and recovery | T4, T5, E3 | pass |
| R2 Nonblank artist name | T4, E2 | pass |
| R3 Valid events, concert and festival lineups and transitions | T5, E1, E2 | pass |
| R4 Existing event and positive numeric ticket prices | T5, T7, E2 | pass |
| R5 Search, distinguishing labels, lookup and replacement states | T5, E2 | pass |
| R6 Accessible controls, responsive themes and feedback | T4–T6, E2, E3, E4 | fail (F3) |
| R7 Admin-only visibility and navigation | T3, T6, T7, E2 | pass |
| R8 Direct routes, history, refresh and missing records | T3, T4, T8, E2, E3 | pass |
| R9 Authenticated POST, partial PATCH and empty DELETE | T1, T4–T8 | pass |
| R10 Synchronized catalog, details and stale result protection | T2, T4, T6, T7 | pass |
| R11 Confirmation, cancellation, conflicts and list return | T6, T7, E3 | pass |
| R12 Safe failures and preserved recoverable inputs | T1, T4–T6, E1 | pass |
| R13 Identity, claims and logout isolation | T1–T4, T6, T7 | pass |
| R14 Regression, persistence and build evidence | T1–T8 and separate offline run | pass |

## Exploratory checks

Temporary scripts ran against separate empty demo emulator sessions. Browser exploration used installed Playwright Core with headless Chromium 140.0.7339.16, Vite and Express on loopback. Browser traffic was restricted to the local web origin and Auth emulator. No browser framework was added to the repository.

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Send an anonymous malformed write and a spoofed regular-user write. As emulator admin create five artists, a leap-day festival and a ticket. Submit duplicate IDs, type-only conversion and a missing event. Attempt parent deletion, convert to a one-artist concert and clean up. | 401 and 403 before writes, three 400s without changes, two 409s, valid merged PATCH, child-first 204s then 404s. | All assertions passed including unchanged records and preserved omitted fields. | pass |
| E2 | Open protected form as guest, sign in as User, then sign out and use an emulator admin. Create and edit a linked artist, concert and ticket. Test blank name, festival switch, back/forward, venue search, zero and decimal price. | Safe redirect and denied User, no Add for User, validation blocks invalid submissions, valid saves show details. | Passed through the browser UI. Tested 1280 and 360 CSS pixel widths and both themes with horizontal overflow checks. | pass |
| E3 | Directly reopen and reload all three edit forms at 360px, change theme, cancel, open Delete and press Escape, try missing edits, confirm parent conflicts, then delete ticket, event and artist. | Keyboard cancellation, focus returns to Delete, missing records are reported, conflicts preserve details and successful deletes return to empty lists. | All passed. Firestore emulator queries confirmed each collection empty after cleanup. | pass |
| E4 | At 360 × 800 in Chromium with the Auth emulator warning visible, open an event edit, scroll Cancel into view, and test the center and upper edge. | The center should activate Cancel and the full action should remain reachable. | The center hit the Firebase warning. Only 15 of 37 sampled pixels along the vertical centerline hit Cancel, compared with 37 for artist and ticket edits. A click five pixels below the top worked. | fail |

## Failures and reruns

- Initial clean install attempts hit Windows cache permissions and an undefined shell during npm lifecycle scripts. An explicit ComSpec and npm script shell of `C:\Windows\System32\cmd.exe` with cache access resolved installation. No project changes were required.
- The first browser driver timed out waiting for a redirect URL pattern. Matching the login pathname confirmed the redirect. Later pointer automation timed out during mobile interaction, including while waiting for the event Cancel button. A full keyboard run passed with explicit focus and Enter. A separate pointer run confirmed the cause with document.elementFromPoint. Clicking the upper edge completed all three cancellation flows and the remaining browser checks, including child-first cleanup. The successful edge clicks do not resolve F3.

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| F3 | Firebase Auth's fixed emulator warning overlaps the event form action row on narrow screens (R6). | Use a 360 × 800 viewport, sign in as an emulator administrator, open a linked concert edit, switch to dark theme, scroll to the bottom and click the center of Cancel. The warning intercepts the click. | Major |

Reserve sufficient bottom space for the action row to scroll clear of the warning without hiding it. Retest center clicks on both Save and Cancel with all three forms, at narrow and desktop widths and in both themes.

## Known issues to record

| Description | Severity |
| --- | --- |
| Existing transitive uuid and whatwg-encoding deprecation warnings during installation. No package changes. | Low |
| Browser evidence uses desktop Chromium with viewport resizing. Physical mobile devices and the real cloud project were not tested. | Coverage limitation |

## Decision

Fail round 1 on R6. Return to task-development for F3, then repeat independent review and Task Testing. No GitOps, roadmap updates or archival.
