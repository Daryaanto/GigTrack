---
task: advanced-sorting
artifact: test-report
round: 1
tested_commit: babe77c
verdict: pass
---

# Task 11 — Advanced multi-criteria sorting

## Environment and review

Windows, Node 22.18.0, npm 8.19.4, Vite 8.4.5, Vitest 5.1.2. The approval commit babe77c has no application changes relative to reviewed commit 2c2e3c3. All 97 tracked files under api and web plus the Firebase rules and configuration matched the isolated QA copy by SHA-256. The copy excludes ignored environment files and credentials. Tests use disposable demo-gigtrack services on loopback.

Plan critique round 1 requested failure-safe cleanup and explicit browser evidence. Round 2 approved bc8420a. Code review round 1 identified F1 in test cleanup. Fix 83bebf4 records IDs before client validation and uses emulator authorization for independent deletion attempts. Review round 2 approved 2c2e3c3. See critique.md, dev-log.md and review.md for details.

## Automated tests

Clean installs used Node 22.18.0 with npm-cli.js 8.19.4 and --prefix api or web ci --include=optional --no-audit --no-fund --prefer-offline. They installed 306 API and 220 frontend packages. No lint script is configured.

| Check | Result |
| --- | --- |
| API, node --test --test-concurrency=1 | 81 passed, 1 opt-in skip |
| Root, GIGTRACK_SEED_OFFLINE=1 and node --test --test-name-pattern=T12 api/test/seed.test.js | 1 passed |
| Web, node node_modules/vitest/vitest.mjs run --maxWorkers=2 | 241 passed, 1 opt-in skip |
| Web, node node_modules/vite/bin/vite.js build | Passed, 74 modules |
| scripts/check-firestore.js and integration/auth.js | Both scripts exited 0 |
| integration/firestore-rules.js | 41 passed |
| integration/read-api.js and integration/write-api.js | 1 and 4 passed |
| integration/write-records.js | 10 passed including transaction races |
| integration/read-ui.js | 1 mounted integration passed, including F1 cleanup |
| integration/seed.js full, recovery and browse | 1 passed in each run, including mounted browsing |

Each emulator entry ran separately via firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/<entry>". Both default-suite skips ran separately. Counts above exclude duplicate nested results.

## Acceptance criteria

| ID | Evidence and outcome | Result |
| --- | --- | --- |
| R1 | T1 EventSort and T3 ReadView cover all eight orders and the default. E1 and E3 confirm startup and reload. | Pass |
| R2 | T3 mounted actions and E2 cover add, remove, update, independent directions, priority movement and reset. | Pass |
| R3 | T1 and T2 CatalogStore reject invalid inputs and retain detached state. T3 checks unavailable duplicate options and one/four-row boundaries. | Pass |
| R4 | T1 exercises mixed directions, case, accents, calendar boundaries, exact identity and ID ties. T4 confirms real persisted ties. | Pass |
| R5 | T2–T4 cover identity changes, same-account role refresh, refresh, creation, name, venue, date and type edits, deletion, and detail navigation. E3 covers reload. | Pass |
| R6 | T3 and T4 exercise both roles, route guards, read-only User access and independent Dashboard order. T5 runs authentication, validation, feedback and API regressions. | Pass |
| R7 | T3 verifies labels and disabled controls. E2 covers keyboard focus and layout. | Pass |
| R8 | T5 covers all regression groups above. T6 includes the student guide below. | Pass |
| R9 | T6 covers design, alternatives, constraints and future ordering in this report and tech-debt.md. | Pass |

## Exploratory checks

A temporary Playwright Core script drove real headless Chromium 140.0.7339.16 with the local Vite server, Express and fresh demo-gigtrack emulators. Browser traffic was restricted to the two loopback origins for Vite and Auth.

| ID | Action and expectation | Observed | Result |
| --- | --- | --- | --- |
| E1 | Visit Events anonymously, submit empty and incorrect login values, then sign in as User. Expect guarded access, feedback and default order. | Login redirect, required email, rejection message, successful return, five records in date/ID order and no create link. | Pass |
| E2 | Configure four levels, reverse Venue, move Date up/down, remove Venue and reset. Expect exact ordered links, visible focus, disabled Add at four and no page overflow. | Keyboard actions and focus assertions passed with long text at 360 and 1280 px in light and dark themes. Moving Date first promoted the earlier festival. | Pass |
| E3 | Visit a detail and Dashboard, return, reload and sign out. Expect retained priorities, independent preview, reload reset and guarded route. | Back retained three rows, preview followed date/ID, reload restored one earliest-first date row while signed in, and sign-out returned to login. | Pass |

The browser script deleted all five temporary events and its disposable user. The local servers and emulator sessions stopped.

## Failures and known issues

No failing checks in this round. The existing npm engine warning for Faker and deprecation messages for uuid and whatwg-encoding appeared during installation. Browser coverage is limited to desktop Chromium with resized viewports. Physical devices, screen readers and real cloud IAM remain unverified.

## Decision

Pass for student verification before GitOps. Automated checks used local services and disposable fixtures. No cloud data, billing or production infrastructure changes occurred.

## Design and assignment mapping

One row preserves basic sorting. Two to four rows implement the assignment’s “Sortare avansată, după mai multe criterii” requirement, eligible for five points at evaluator discretion. The catalog Pinia store owns a frozen ordered array of field/direction pairs. Its setter rejects malformed, sparse, empty, oversized and duplicate-field configurations, unsupported fields and invalid directions. The comparator falls back to Date ascending when passed an invalid configuration directly. Position defines priority. A field change starts at ascending order.

The comparator sorts a copy, using stored ISO dates, explicit concert/festival ranks, and English case-insensitive, accent-sensitive collation for names and venues. The first difference decides the order using that row’s direction. Complete ties resolve by ascending raw document ID. A unified editor keeps the configuration visible and avoids keeping a second basic dropdown in sync. Navigation and successful catalog mutations retain the preference. Reload or identity replacement resets it. Dashboard independently orders upcoming events by date and ID.

Full-list client sorting reuses the authenticated Express response without new queries or indexes. It costs a complete read and client sorting on updates. Task 12 needs global ordering before limiting results, a cursor including all ordered values and ID, and a cursor reset on configuration changes. Review Firestore composite indexes and text collation before translating these comparisons. Independent page sorts cannot ensure global order.

## Graphical verification for the student

Use the existing cloud configuration for read-only checks. For temporary CRUD fixtures use a disposable emulator session or a separately authorized test catalog. Keep real records intact.

Open two PowerShell terminals at the repository root. The following commands use the locally verified Node installation and the project scripts.

API terminal

```powershell
Set-Location 'D:\Facultate\Master\an2\pwcc\proiect\GigTrack'
$env:Path = "$env:TEMP\gigtrack-seed-toolchain\node_modules\node-win-x64\bin;$env:Path"
Remove-Item Env:FIREBASE_EMULATORS_PATH -ErrorAction SilentlyContinue
node --env-file=api/.env api/src/server.js
```

Web terminal

```powershell
Set-Location 'D:\Facultate\Master\an2\pwcc\proiect\GigTrack'
$env:Path = "$env:TEMP\gigtrack-seed-toolchain\node_modules\node-win-x64\bin;$env:Path"
Set-Location web
node node_modules/vite/bin/vite.js --host 127.0.0.1
```

Open the Local address printed by Vite. These commands assume the default API port 3000. If your API uses another port, set the same PORT in the web terminal before launching Vite. Stop both processes with Ctrl+C.

1. Open Events while signed out. Sign in as a regular User. Verify Date and Earliest first, then choose Latest first. Test Name and Venue in both alphabetical directions and Type in both orders. Confirm there is no Add Event link and no Edit or Delete on a detail page.
2. On a disposable catalog with an existing Admin account, use Add Event and Save to create these uniquely prefixed temporary examples. Select one existing artist for each concert and two distinct artists for the festival. Use Add artist for each festival selection. Compare the relative order of these examples if other events are present.

| Name | Type | Date | Venue |
| --- | --- | --- | --- |
| T11 Zulu | Concert | 2090-05-01 | Park |
| T11 Alpha | Concert | 2090-05-01 | Zoo |
| T11 Bravo | Concert | 2090-06-01 | Arena |
| T11 Early | Festival | 2090-04-01 | Hall |

3. Set Type to Concerts first. Choose Add criterion twice for Date, Earliest first and Name, A to Z. Expect Alpha, Zulu, Bravo, Early. The earlier festival stays last and the May tie resolves by name. Reverse Name alone to put Zulu ahead of Alpha. Reverse Date alone with Name back at A to Z to put Bravo first.
4. Restore earliest first and move Date above Type. Early moves to the top. Move Date back down and add Venue. Confirm that Add criterion is disabled and each field appears only once. Move Venue above Name and choose Z to A, then A to Z. Zoo and Park switch order within the May pair. Remove Venue, then reset and verify the single earliest-first row.
5. Restore Type, Date, Name in ascending order. Open a detail and go back. Verify the three rows remain selected. Compare Dashboard’s chronological preview. As Admin, add a temporary T11 Delta concert on May 1, 2090, then edit its name to T11 Aaron and its date to July 1. Check its position after each save. Change it to a festival with two artists, then delete it using Confirm delete. Check the surviving order and sorting controls after each operation.
6. Tab through the controls and use arrows, Space or Enter. Check visible focus after add, move and remove, and check the four-row layout in both themes at a narrow window and desktop width. Reload while signed in and verify Date, Earliest first. Sign out and confirm protected views require authentication.
7. Delete only the temporary records you created, verifying type, date and venue on each detail page. If a new ticket references one, remove only your temporary ticket first. Preserve existing artists and unrelated records. For disposable emulators stop the session without exporting test data.
