---
task: validation-feedback
artifact: pr
branch: validation-feedback
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/13
---

# Improve validation and operation feedback across the GigTrack catalog

## Summary

Task 9 helps administrators correct artist, event and ticket forms, follow pending writes and understand whether a change succeeded. When a response is lost, the administrator can check the catalog before retrying.

## Changes

- Collect simultaneous field errors in `catalogForm.js`. Show them after interaction or Save, link each message to its control and focus the first invalid field. Keep native date and decimal edits intact and keep Save and Cancel stable during pointer clicks.
- Use `CatalogFormView.vue` and the existing field components to preserve drafts and refresh relationship choices after rejection. A confirmed missing reference gets field guidance. Other 400 responses get form guidance because the API supplies a single error string.
- Distinguish network, service, session, permission, missing-record and dependency failures through `api.js` and `useMutation.js`. Preserve uncertainty through claim refresh and avoid automatic POST replay.
- Coordinate pending actions and dismissible destination notices through the catalog store, `ReadView.vue` and `DeleteRecord.vue`. Guard against late responses, interrupted navigation and identity or privilege changes.
- Extend Vitest and mounted emulator coverage. Express retains authority over validation, permissions and restrictive deletion. The API contract, data model, Firestore rules and dependencies are unchanged.

## How to test

Use an isolated checkout with Node 22.18, Java 21+, Firebase CLI and no cloud credentials or local environment overrides. Run from the repository root in PowerShell with port 8080 free for the offline test.

```powershell
npm.cmd --prefix api ci --include=optional
npm.cmd --prefix web ci --include=optional
npm.cmd --prefix api test
$env:GIGTRACK_SEED_OFFLINE = '1'
try { node --test --test-name-pattern=T12 api/test/seed.test.js }
finally { Remove-Item Env:GIGTRACK_SEED_OFFLINE }
npm.cmd --prefix web test
npm.cmd --prefix web run build

$env:FIREBASE_MODE = 'emulator'
$env:FIREBASE_PROJECT_ID = 'demo-gigtrack'
$env:GCLOUD_PROJECT = 'demo-gigtrack'
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
$env:FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
$env:VITE_FIREBASE_MODE = 'emulator'
$env:VITE_FIREBASE_PROJECT_ID = 'demo-gigtrack'
$env:VITE_FIREBASE_API_KEY = 'demo-key'
$env:VITE_FIREBASE_AUTH_EMULATOR_URL = 'http://127.0.0.1:9099'
$checks = @(
  'scripts/check-firestore.js', 'integration/auth.js', 'integration/firestore-rules.js',
  'integration/write-records.js', 'integration/write-api.js', 'integration/read-api.js',
  'integration/read-ui.js', 'integration/seed.js full', 'integration/seed.js recovery',
  'integration/seed.js browse'
)
foreach ($check in $checks) {
  firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/$check"
  if ($LASTEXITCODE) { throw "Failed $check" }
}
```

1. As a regular user, verify read-only access. As an administrator, enter spaces for an artist name and click Save once. Check focus and the linked message, correct it and dismiss the creation notice.
2. Create a concert using that artist. Switch to festival and check the two-artist requirement. Switch back, select one artist and save. Edit the date and verify it on the detail page.
3. Try zero and an incomplete exponent for a ticket. Save 12.75 and edit to 16.25. Verify the exact prices and one confirmation for each operation.
4. Attempt to delete the linked artist and event. Check the dependency explanations, then remove the temporary ticket, event and artist in that order. Repeat keyboard and focus checks in both themes at narrow and desktop widths.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1 | Approved plan v1 |
| Code review | `review.md`, round 3 | Approved 6ce5a97 after F1, FT1 and FT2 |
| Tests | `test-report.md`, round 2 | Passed all 12 criteria at 8fe0fe7 |

343 tests passed across offline and emulator runs, including both conditional cases run separately. Authentication and connectivity scripts, production build and Chromium checks passed. The initial emulator startup timeout cleared on retry. Chromium covered 12 entity, theme and viewport combinations. Screen-reader and live cloud verification remain outside the recorded evidence.

## Tech debt

None added. The existing Windows npm wrapper can select an older Node runtime. Explicit Node 22.18 with optional dependencies worked for clean installation.

## Follow-ups

Preserve the roadmap sequence. Task 10 remains separate.
