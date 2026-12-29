---
task: realtime-updates
artifact: test-report
round: 1
tested_commit: db0a8e8
verdict: pass
---

# Task 13 — Real-Time Updates

## Environment

Independent review approved d881d31. The only change through db0a8e8 was the review report. SHA-256 comparisons verified 106 tracked API, web and Firebase files in a fresh Windows QA directory. Tests used example emulator settings, Node 22.18.0, npm 8.19.4, Java 24, Firebase CLI 14.14.0 and disposable demo-gigtrack Auth and Firestore on 127.0.0.1 ports 9099 and 8080. No cloud changes were made.

## Automated tests

Clean installs used `npm --prefix api ci --include=optional --no-audit --no-fund --prefer-offline` and the same command with `--prefix web`. They installed 306 and 220 packages respectively. No lint command is configured.

| Check | Result |
| --- | --- |
| API, `node --test --test-concurrency=1` | 85 passed, 1 opt-in skip |
| Root, GIGTRACK_SEED_OFFLINE=1 and `node --test --test-name-pattern=T12 api/test/seed.test.js` with emulators stopped | 1 passed |
| Web, `node node_modules/vitest/vitest.mjs run --maxWorkers=2` | 270 passed, 1 opt-in skip |
| Web, `node node_modules/vite/bin/vite.js build` | Passed, 81 modules |
| scripts/check-firestore.js and integration/auth.js | Both exited 0 |
| integration/firestore-rules.js | 129 passed |
| integration/write-records.js and integration/write-api.js | 10 and 6 passed |
| integration/read-api.js and integration/pagination.js | 1 each passed |
| integration/read-ui.js | 1 mounted integration passed |
| integration/seed.js full, recovery and browse | 1 each passed |

Each emulator entry ran separately with `firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node --env-file=api/.env.example api/<entry>"`. Both default-suite skips ran separately. The 151 emulator tests above count the outer seed browse test once. The two standalone connection scripts and browser run are additional checks.

| Plan test | Evidence | Result |
| --- | --- | --- |
| T1 | Router doubles and emulator HTTP tests exercised all nine mutations, exact version acknowledgements, failures, relationship conflicts and concurrent commits. | Pass |
| T2 | Emulator rules tests covered missing and existing metadata, authenticated listeners, denied guest access, metadata listing, sibling reads, client writes, catalog access and successful Admin SDK operations. | Pass |
| T3 | Mocked SDK, API and timer tests exercised session ownership, startup race, both acknowledgement orders, coalescing, late responses, terminal errors and recovery. | Pass |
| T4 | Mounted component tests covered cursor resets, sorting, Dashboard requests, retries, deleted records, unavailable selections, submission guards and drafts. | Pass |
| T5 | Mounted Vue in jsdom received a real snapshot after a separate Admin API mutation. The User issued a targeted authenticated GET and displayed the changed Artist on the same route. | Pass |
| T6 | Clean regression runs, build and Chromium checks E1–E6. | Pass |

## Exploratory checks

A temporary Playwright Core 1.55.0 harness drove Chromium 140.0.7339.16 against local Vite, Express and fresh emulators. Three independent browser contexts represented a User and two Admins. The harness observed API traffic, version counters, navigation and visible content. It used the authenticated API for cross-session mutations and the Admin UI for an additional Artist CRUD cycle.

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Check health, public navigation, theme, missing route, guest access, incorrect password and rejected writes | Public pages work and failed writes publish nothing | Health, navigation and guards passed. Metadata remained absent through rejected writes. | Pass |
| E2 | Load additional Artist and Ticket pages, create remotely and continue | Restart from page one and traverse unique rows | Both lists went from 20 to 24, reset to 20 and reached 25 unique records. | Pass |
| E3 | Create an Event while observing Dashboard, then rename under two sort criteria | Refresh relevant totals and preview, retain sorting | Dashboard showed two upcoming concerts. The sorted list showed Zulu then Middle with both selections retained. | Pass |
| E4 | Rename an Artist while another Admin edits an Event and User views Events | Update choices while preserving draft and avoiding unrelated GETs | Updated label, selection, venue draft and search text survived. User issued zero unrelated GETs. | Pass |
| E5 | Disable the reader's Firestore network, change Ticket price, re-enable | Catch up through one authenticated detail request | Price stayed 333 while disconnected and became 444 after one GET on reconnect. | Pass |
| E6 | Delete each viewed detail, sign out, switch identity and use Admin forms | Missing states, isolated sessions and working CRUD | All three details showed missing feedback without reload. Sign-out stopped refreshes. Admin Artist CRUD advanced the counter three times. | Pass |

The browser harness reported cleanup of fixtures, browser and servers. Firebase CLI stopped the emulators.

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Atomic publication | T1, E1–E3, E6 | Pass |
| R2 Access controls | T1, T2, E1 | Pass |
| R3 Affected views | T4, T5, E2–E6 | Pass |
| R4 Pagination and sorting | T4, E2, E3 | Pass |
| R5 Edit and save behavior | T3, T4, E4, E6 | Pass |
| R6 Session lifecycle | T3, E6 | Pass |
| R7 Startup, bursts and reconnect | T3, T4, E5 | Pass |
| R8 Verification and handoff | T1–T6, E1–E6 and instructions below | Pass |

## Failures and known issues

No unresolved test failures. npm 10 failed clean installation on Windows with ERR_INVALID_ARG_TYPE after an initial sandbox permissions failure. The temporary npm 8.19.4 installation completed both clean installs. Existing dependency deprecation warnings remain. Browser coverage used desktop Chromium and local services. Cloud IAM, production latency and other browsers remain unverified.

## Implementation and operating limits

| Commit | Production files | Added / removed |
| --- | --- | --- |
| 593c763 | api/src/write-records.js, api/src/write-router.js, firestore.rules | 26 / 3 |
| 2740db5 | web/src/stores/catalog.js, web/src/useRead.js, web/src/useCatalogRead.js, web/src/views/CatalogFormView.vue, web/src/views/ReadView.vue, web/src/components/EventFields.vue, web/src/components/RelationshipPicker.vue | 94 / 59 |
| f6c1d91 | web/src/App.vue, web/src/api.js, web/src/stores/catalog.js, web/src/catalog-realtime.js, web/src/firebase-catalog.js | 175 / 5 |

No new runtime dependencies. Each successful mutation adds one metadata read and write, with additional reads possible on transaction retry. Budget roughly one initial metadata read per signed-in app and one per delivered document update, plus reconnect reads and affected API queries. A single shared document can contend during concurrent writes. The 100 ms window groups refreshes. If the first server snapshot takes over 250 ms, browsing proceeds and a late baseline can trigger a catch-up GET.

Affected paginated lists return to page one. Events, Dashboard sections and relationship choices use complete reads. Relationship checks can add reads. A failed replacement read retries once after one second, then offers manual retry. A terminal listener error offers a separate retry. Console edits, seeds and other direct writes bypass publication. Keep the counters monotonic.

## Student verification

For local verification use the README's emulator setup with both packages installed, both example configurations and synthetic accounts. For an existing cloud configuration, apply the rule manually before checking live updates.

1. In Firebase Console select the project used by both app and API. Open Firestore Database → Rules. Save a copy of the current rules and compare them with the tested root `firestore.rules`.
2. Inside `match /databases/{database}/documents` add the exact exception below, preserving the recursive deny rule. Check that no other matching rule grants broader access. If the deployed rules match the previous repository rules, the entire tested file can be used. Select Publish.

```text
match /catalog_metadata/versions {
  allow get: if request.auth != null;
}
```

3. Start the updated API and web app from the repository root in separate PowerShell terminals using `npm.cmd --prefix api start` and `npm.cmd --prefix web run dev -- --host 127.0.0.1`. For emulator mode first start `firebase.cmd emulators:start --only 'auth,firestore' --project demo-gigtrack` in another terminal. Use matching API and web settings. The first successful API mutation creates metadata automatically.
4. Open the Vite URL in two browser profiles. Sign in as Admin in one and User in the other. Keep the User view open during each change. Create a uniquely named Artist, a future concert referencing that Artist and a Ticket referencing the concert. Check the matching User list or Dashboard after each save. A new paginated record may be beyond page one.
5. View each detail as User while Admin changes its name, venue or price. Check that the change appears automatically. Set two Event sort criteria and edit an Event again. Check order and retained selections. Load a second Artist or Ticket page, then mutate that collection and verify the cursor resets and subsequent pages have unique rows.
6. Delete only the temporary Ticket, Event and Artist in that order while viewing each detail as User. Expect “Record not found.” Sign out and check protected views require authentication. Stop local processes with Ctrl+C.

## Decision

Pass for student verification. Stop before GitOps.
