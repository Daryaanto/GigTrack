---
task: validation-feedback
artifact: dev-log
plan_version: 1
round: 3
status: done
---

# Development log — Validation Feedback

## Increment 1 — Collect validation results

- Commit 64b932d — Collect field validation errors for catalog forms.
- `web/src/catalogForm.js` collects field messages, validates relationships against loaded choices and converts only complete finite positive prices before diffing. One production file, 66 additions and 20 deletions, zero new dependencies.
- `web/test/CatalogValidation.test.js` adds T1 coverage for simultaneous errors, Unicode, dates, selection counts and availability, numeric input and seeded PATCH behavior.
- `web/test/Relationships.test.js` distinguishes required, invalid and nonpositive prices in existing T1 assertions.
- Review the distinction between unavailable choices and failed loads, and the compatibility of the first error with the current editor. No plan deviations.

## Increment 2 — Integrate accessible fields

- Commit 093bf0a. Four production files, 102 additions and 25 deletions, zero new dependencies.
- CatalogFormView.vue reveals errors after interaction or submission, links the name field, handles native bad input and focuses the first invalid control after Save.
- EventFields.vue links venue, type and date messages and rechecks the lineup on type change.
- TicketFields.vue associates price and event feedback with their controls.
- RelationshipPicker.vue distinguishes candidates from committed selections and associates relationship errors.
- T2 in CatalogForms.test.js covers blur, correction and route resets. T3 in Relationships.test.js covers linked simultaneous errors, focus, selection timing and simulated native bad input.
- Review synchronous clearing of no-change feedback. A queued watcher initially erased the result of immediate submission after restoring the baseline. The existing background reload regression passes after the fix. No plan deviations.
- Isolated Node 22.18 rerun using the same npm commands below passed 81 API tests and 182 web tests, one conditional skip per suite. Production build passed. Native browser behavior remains for manual verification.

## Increment 3 — Recover from failures

- Commit aa20d5f. Six production files, 47 additions and 18 deletions, zero new dependencies.
- api.js distinguishes rejected fetches and 500/503 write responses while keeping malformed successes uncertain.
- useMutation.js supplies safe guidance and a resettable failure kind.
- CatalogFormView.vue clears rejected-input guidance on correction and provides draft-preserving inspection links. A definitive PATCH 404 immediately replaces the editor with list navigation, avoiding a redundant GET.
- RelationshipPicker.vue permits refreshing a vanished selection even when other choices remain.
- ReadView.vue retains missing-target recovery through a failed reread. DeleteRecord.vue links uncertain deletions to the list.
- T2 CatalogForms.test.js verifies no automatic replay, safe catalog inspection, correction and missing edits. T3 Relationships.test.js exercises failed refresh, replacement and resubmission. T4 Api.test.js distinguishes transport and service outcomes. T5 ReadView.test.js verifies deletion recovery.
- Review rejection versus ambiguous completion and stale response guards. API contract preserved. No plan deviations.
- Isolated Node 22.18 npm runs passed 81 API tests and 190 web tests, one conditional skip per suite. Production build and diff whitespace check passed.

## Increment 4 — Coordinate feedback across routes

- Commit a9715f6. Five production files, 68 additions and 19 deletions, zero new dependencies.
- stores/catalog.js assigns notice ownership so an older failed navigation cannot discard a newer notice.
- useMutation.js guards repeated writes after a confirmed save with interrupted navigation.
- CatalogFormView.vue shows a local confirmation in that case and exposes busy controls and neutral waiting text.
- ReadView.vue adds dismissible destination feedback, clears it on privilege or identity loss and suppresses conflicting actions.
- DeleteRecord.vue disables both confirmation actions while busy and exposes progress outside the busy group.
- T2 CatalogForms.test.js covers navigation cancellation and busy state. T5 ReadView.test.js covers dismissal, pending deletion and role loss. T6 CatalogStore.test.js checks ownership. T7 ReadIntegration.test.js verifies invalid input, stale artist rejection, correction, persistent CRUD, nine notices and both restrictive deletes.
- Review notice consumption during navigation and same-account claim resolution. No plan deviations.
- Node 22.18 isolated runs passed 81 API tests and 193 web tests with one conditional skip each. Build passed. The separately enabled mounted read-ui.js test passed on disposable demo-gigtrack Auth and Firestore via firebase.cmd emulators:exec. Both emulators stopped. No cloud writes.

## Increment 5 — Round 2, F1

- Commit 609ae1a — Preserve uncertain write feedback during administrator claim refresh. One production file, 14 additions and two deletions, zero new dependencies.
- web/src/api.js waits for pending role resolution after fetch or decoding rejection, then rechecks cancellation and authorization before reporting uncertainty.
- web/test/CatalogForms.test.js adds two mounted T2 cases for retained drafts, catalog inspection and one POST after a restored role. web/test/Api.test.js adds three T4 cases for revocation, identity change and abort.
- Review the ordering of cancellation and privilege checks after awaiting a claim refresh. No plan deviations.
- Isolated Node 22.18 npm runs passed 81 API tests and 198 web tests with one conditional skip per suite. Production build and whitespace checks passed.

## Round 3 — Task Testing findings

Test report eac0e83 identified FT1 and FT2 in Chromium. Increments 6 and 7 address them separately.

## Increment 6 — Round 3, FT1

- Commit f564484. One production file, two additions and one deletion, zero new dependencies.
- web/src/views/CatalogFormView.vue checks validity during input bubbling so the native control's Vue model listener receives the edit before a reactive rerender can restore the old value.
- web/test/Relationships.test.js dispatches bubbling input events and checks the corrected numeric and date values in PATCH requests.
- Isolated Node 22.18 runs passed 81 API tests and 199 web tests, one conditional skip per suite. Production build and whitespace check passed.
- Chromium 140 with demo emulators verified zero remained visible, an incomplete exponent blocked creation, and Firestore held exactly 12.75 after correction, 16.25 after the first edit and 2024-02-29 after the first date edit. Cleanup verified empty collections. Used keyboard Save for FT1 to isolate the outstanding pointer issue FT2.
- Review native event ordering. No scope or plan changes.

## Increment 7 — Round 3, FT2

- Commit ec6e78f. One production file, three additions and two deletions, zero new dependencies.
- web/src/views/CatalogFormView.vue prevents primary mouse-down focus transfer on Save and Cancel. Their click and submit handlers still run on activation, while normal keyboard blur continues to validate.
- web/test/CatalogForms.test.js mounts into the document and verifies primary mouse-down preserves input focus without performing an action, then a single click validates or cancels without a write.
- Node 22.18 isolated runs passed 81 API tests and 201 web tests with one conditional skip per suite. Production build and whitespace check passed.
- Chromium 140 confirmed single-click Cancel and Save from a focused blank artist name, invalid Save on all three edit forms at 360 and 1280 pixels in light and dark themes, linked error focus, action hit targets, FT1 persistence and empty collections after cleanup.
- Review mouse and keyboard interaction timing. No plan deviations.

## Commands

Verification in a temporary copy with tracked example fixtures and disposable demo settings. No lint script exists.

| Command | Increment 1 result on Node 22.18.0 |
| --- | --- |
| npm.cmd --prefix api test | 81 passed, 1 skipped |
| node --test --test-name-pattern=T12 api/test/seed.test.js with GIGTRACK_SEED_OFFLINE=1 | 1 passed |
| npm.cmd --prefix web test | 179 passed, 1 emulator test skipped |
| npm.cmd --prefix web run build | Passed, 68 modules |

## Notes for testing

Use the project-recommended Node 22.18 runtime. The initial isolated run on 22.11 encountered child-process timeouts, deprecation warnings in JSON diagnostics and missing example fixtures.

The mounted integration command was `firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/integration/read-ui.js"` with the demo settings from the plan. It uses jsdom. Browser keyboard, native number input and theme checks remain open for Task Testing.

Review round 1 at ea9a2e9 requested F1. Development round 2 addressed the uncertain write outcome during same-account claim refresh in 609ae1a. Review round 2 approved ba7fb8d. After this log commit, independent review round 3 must verify f564484 and ec6e78f before Task Testing round 2.
