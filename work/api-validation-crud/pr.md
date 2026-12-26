---
task: api-validation-crud
artifact: pr
branch: api-validation-crud
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/11
---

# Validate catalog writes and enable administrator CRUD

## Summary

Task 7.a (API Validation) and Task 7.b (API CRUD) let administrators create, edit and delete artists, events and tickets through Express. Both signed-in roles can browse the shared catalog. The API rejects invalid changes and protects relationships across all three collections.

## Changes

- `api/src/catalog-validation.js` validates IDs, allowed fields, calendar dates, lineups and prices. PATCH validates the complete merged record. `read-records.js` exports existing checks for reuse.
- `api/src/write-records.js` uses Firestore transactions to verify parents and block deletion of referenced artists and events without cascading.
- `api/src/app.js` and `write-router.js` verify administrator access before parsing all nine mutations and return sanitized errors.
- `api/scripts/seed-cloud.js` supports deterministic dry runs, explicit project confirmation and create-only batches with conflict checks. Offline tests cover failures and recovery. No new dependencies.

## How to test

Use a disposable copy of tracked files and a fresh PowerShell session without local environment files or cloud credentials. Start at the repository root with Node 22.18, npm, Firebase CLI and Java available. Leave loopback ports 8080 and 9099 free.

```powershell
npm.cmd --prefix api ci
npm.cmd --prefix web ci
$env:FIREBASE_MODE = 'emulator'
$env:FIREBASE_PROJECT_ID = 'demo-gigtrack'
$env:GCLOUD_PROJECT = 'demo-gigtrack'
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
$env:FIREBASE_AUTH_EMULATOR_HOST = '127.0.0.1:9099'
$env:VITE_FIREBASE_MODE = 'emulator'
$env:VITE_FIREBASE_PROJECT_ID = 'demo-gigtrack'
$env:VITE_FIREBASE_API_KEY = 'demo-key'
$env:VITE_FIREBASE_AUTH_EMULATOR_URL = 'http://127.0.0.1:9099'
npm.cmd --prefix api test
$env:GIGTRACK_SEED_OFFLINE = '1'
node --test --test-name-pattern=T12 api/test/seed.test.js
Remove-Item Env:GIGTRACK_SEED_OFFLINE
npm.cmd --prefix web test
npm.cmd --prefix web run build

$checks = @(
  'scripts/check-firestore.js'
  'integration/auth.js'
  'integration/firestore-rules.js'
  'integration/write-records.js'
  'integration/write-api.js'
  'integration/read-api.js'
  'integration/read-ui.js'
  'integration/seed.js full'
  'integration/seed.js recovery'
  'integration/seed.js browse'
)
foreach ($check in $checks) {
  firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/$check"
  if ($LASTEXITCODE -ne 0) { throw "Failed $check" }
}
```

For manual checks, use a fresh emulator session with an administrator and a regular user. Verify anonymous malformed writes return 401 and spoofed admin claims from a regular user return 403. As admin, create five artists, a leap-day festival and a ticket. Confirm the user can read them. Try a duplicate lineup, a type-only conversion to concert and a missing ticket parent. Expect 400 and unchanged records. Referenced parents should return 409 on deletion. Update the event to a concert with one artist in a single PATCH, verify omitted fields survive, then delete ticket, event and artists. Expect empty 204 responses and 404 on subsequent detail reads.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1 | approved, plan v1 |
| Code review | `review.md`, round 1 | approved at `52194d0` |
| Tests | `test-report.md`, round 1 | pass at `068fe14`, R1–R11 and E1–E5 |

Two Windows configuration tests timed out initially. An unchanged rerun passed 81 API tests. Web passed 59 tests and the production build. The two conditional checks passed separately (offline T12 and live emulator UI). All 11 isolated emulator runs including exploration succeeded. No lint command is configured.

Cloud seed tests used doubles only. Production IAM, contention and direct administrative edits remain unverified. Run seed maintenance separately from other writes because batches may commit independently.

## Tech debt

- `TD-api-validation-crud-1` tracks cloud mode rejecting an inherited `FIREBASE_EMULATORS_PATH`. Clear it only in the launching shell if needed.

## Follow-ups

- Task 8 adds frontend forms and administrator-only editing controls. Task 9 covers validation feedback.
- Address `TD-api-validation-crud-1` in a separate configuration change with tests that continue to reject actual emulator redirects.
