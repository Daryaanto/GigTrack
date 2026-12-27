---
task: validation-feedback
artifact: test-report
round: 2
tested_commit: 8fe0fe7
verdict: pass
---

# Validation Feedback — Test report round 2

## Environment

Windows, Node 22.18.0, npm 8.19.4, Vite 8.4.5, Vitest 5.1.2 and headless Chromium 140.0.7339.16. Review round 3 approved 6ce5a97. The validation-feedback branch was clean and the non-work diff from review to HEAD was empty. SHA-256 matched 87 tracked API, web and Firebase files in the isolated copy, excluding the three environment examples. The parent session launched the checks with disposable demo-gigtrack Auth and Firestore on loopback. Browser traffic was restricted to local Vite and Auth. No cloud writes.

## Automated tests

Verified the round 2 logs. Explicit Node 22.18 with npm-cli.js --prefix <package> ci --include=optional installed 306 API and 220 web packages. No lint script exists.

| Command or suite | Result |
| --- | --- |
| npm --prefix api test | 81 passed, 0 failed, 1 conditional skip |
| GIGTRACK_SEED_OFFLINE=1 and node --test --test-name-pattern=T12 api/test/seed.test.js | 1 passed, 0 failed, 0 skipped |
| npm --prefix web test | 201 passed, 0 failed, 1 conditional integration skip |
| npm --prefix web run build | Passed, 68 modules |
| scripts/check-firestore.js and integration/auth.js | Both exited 0 after the connectivity rerun described below |
| integration/firestore-rules.js | 41 passed |
| integration/write-records.js and write-api.js | 10 transaction and 4 HTTP tests passed |
| integration/read-api.js and read-ui.js | 1 API and 1 mounted integration passed, including the skipped web case |
| integration/seed.js full, recovery and browse | 1 passed per scenario |

Each integration ran separately via `firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/<entry>"`. The first connectivity attempt timed out waiting 60 seconds for port 8080 before the script started. The isolated retry ran check-firestore.js and exited 0. All ten integration commands completed successfully.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 CatalogValidation and Relationships | Yes | Passed simultaneous errors, field boundaries, numeric conversion and seeded differences |
| T2 CatalogForms | Yes | Passed interaction, single-click actions, routing, partial updates, claim refresh and delayed saves |
| T3 Relationships | Yes | Passed choice timing, stale selection recovery and corrected native input payloads |
| T4 Api | Yes | Passed mocked statuses, transport, decoding, cancellation and authorization checks |
| T5 ReadView | Yes | Passed delete recovery, pending actions, notice dismissal and privilege changes |
| T6 CatalogStore | Yes | Passed locking, invalidation and notice ownership |
| T7 ReadIntegration | Yes | Passed mounted Vue with Express and emulators, zero invalid writes, real 400, replacement, both 409s and all nine notices |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Interaction and invalid Save | T1–T3, T7, E2 | Pass |
| R2 Names and event details | T1–T3, E2, E4 | Pass |
| R3 Lineups | T1, T3, E1, E4 | Pass |
| R4 Ticket price and event | T1, T3, E3 | Pass |
| R5 Rejection and stale choices | T2–T4, T7 | Pass |
| R6 Session and permissions | T2, T4–T7, AuthNavigation, E1, E4 | Pass |
| R7 Missing and conflicting records | T2, T4, T5, T7, E1, E4 | Pass |
| R8 Uncertain outcomes | T2–T5 including F1 claim refresh regressions | Pass |
| R9 Pending writes | T2, T5, T6 | Pass |
| R10 One success notice | T2, T5–T7, E4 | Pass |
| R11 Focus, labels and layouts | T2, T3, T5, E2–E4 | Pass |
| R12 Integration and regression evidence | All suites and E1–E4 | Pass |

## Exploratory checks

Temporary explore9.mjs exercised the API. Playwright Core ran ft2.mjs in Chromium using a separate emulator session. Both exited 0.

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Submit malformed guest and spoofed User writes, create five-artist leap-day festival and ticket, try duplicate artists, invalid conversion and stale event, then clean up | Reject unauthorized or invalid writes, preserve records and block parent deletion | 401, 403, three 400s, unchanged GETs and two 409s. Valid conversion succeeded. Each deletion returned 204 followed by GET 404. | Pass |
| E2 | Focus a space-only artist name and click Cancel once. Reopen, repeat with Save and correct the name. | Cancel leaves immediately. Save reveals linked validation and focuses name. | Both actions worked on the first click. Name referenced name-error and correction cleared it. | Pass |
| E3 | Enter zero, type an incomplete exponent after 12, click Save, correct to 12.75 and edit to 16.25 | Retain zero, block incomplete input and persist exact corrections | Zero remained visible. Invalid Save focused price and left tickets empty. Firestore held 12.75 then 16.25 on first edit. | Pass |
| E4 | Exercise guest and User restrictions, admin CRUD, history, festival switch, first date edit, missing targets, conflicts, Tab, Enter and Escape. Check three editors at 360 and 1280 pixels in light and dark themes. | Preserve drafts and date, show linked feedback and visible focus, keep actions reachable and allow child-first cleanup | Access, navigation and both conflicts behaved as expected. Firestore held 2024-02-29. All 12 combinations passed focus, error association, overflow and button hit checks. All three collections ended empty. | Pass |

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| None | | | |

Round 1 (eac0e83) failed on FT1, reverted native input, and FT2, clicks lost during blur. E3 and E4 verified the FT1 fix in f564484. E2 and E4 verified the FT2 fix in ec6e78f without diagnostic retries.

## Known issues to record

| Description | Severity |
| --- | --- |
| The round 1 npm wrapper selected Node 22.11 and omitted the Windows Rolldown binding. Explicit Node 22.18 and optional dependencies worked in round 2. | Local tooling |
| Existing uuid and whatwg-encoding deprecation warnings remain. | Low |
| Browser checks covered Chromium. Screen-reader delivery and real cloud configuration remain unverified. | Coverage limitation |

## Decision

Pass. The emulator sessions stopped. Stop for student GUI verification and manual report commit before task-gitops.
