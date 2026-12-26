---
task: frontend-crud
artifact: pr
branch: frontend-crud
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/12
---

# Add administrator forms and CRUD to the GigTrack catalog

## Summary

Tasks 8.a (Entity Forms) and 8.b (Frontend CRUD) let administrators create, view, edit and delete artists, events and tickets from the existing catalog. Regular users retain read-only access. The same permissions and relationship checks apply to seeded and newly created records.

## Changes

- Add guarded create and edit routes under each collection at `/actions/new` and `/:id/edit`. Existing single-segment detail links still work, including a record named `new`.
- Share local drafts and validation in `CatalogFormView.vue` and `catalogForm.js`. Search artists by name and events by name, venue or date. Require one artist for concerts and at least two distinct artists for festivals. Submit positive numeric ticket prices.
- Extend `web/src/api.js` with authenticated POST, changed-field PATCH and bodyless DELETE. Express retains authority over permissions and relationships. No backend contract, schema, security rule or dependency changes.
- Coordinate writes and invalidate stale reads through `stores/catalog.js`. Preserve dirty drafts and discard obsolete responses after navigation or account changes.
- Confirm deletion on detail pages, explain 409 conflicts without cascading, and return to the refreshed list after success.
- Extend mounted Vue tests and the disposable emulator integration. Fix stale edit baselines, deletion feedback on unrelated records and narrow-screen action buttons obscured by the Auth emulator warning.

## How to test

Use a disposable checkout without cloud credentials or local environment overrides. Run from the repository root in PowerShell with Node 22.18, Java 21+ and Firebase CLI 14.14.0.

```powershell
npm.cmd --prefix api ci
npm.cmd --prefix web ci
npm.cmd --prefix api test
npm.cmd --prefix web test
npm.cmd --prefix web run build
```

For the conditional checks, use the demo environment exports and `Confirm-FreePorts` from `work/done/authentication/test-report.md` under “Reproduction and manual demonstration”. Stop other local services first. Run each integration on fresh emulators with repository rules and no port reassignment.

```powershell
Confirm-FreePorts
$env:GIGTRACK_SEED_OFFLINE = '1'
try {
  node --test --test-name-pattern=T12 api/test/seed.test.js
  if ($LASTEXITCODE) { throw 'Offline seed test failed' }
} finally {
  Remove-Item Env:GIGTRACK_SEED_OFFLINE
}
foreach ($check in @(
  'scripts/check-firestore.js', 'integration/auth.js', 'integration/firestore-rules.js',
  'integration/write-records.js', 'integration/write-api.js', 'integration/read-api.js',
  'integration/read-ui.js', 'integration/seed.js full', 'integration/seed.js recovery',
  'integration/seed.js browse'
)) {
  Confirm-FreePorts
  firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/$check"
  if ($LASTEXITCODE) { throw "Failed $check" }
  Confirm-FreePorts
}
```

For a GUI check, verify that a regular user can browse but cannot open an edit form. As an emulator administrator, create a temporary artist, a concert linked to that artist and a decimal-price ticket linked to the concert. Edit each record and reopen its detail. Verify that deleting either parent is blocked. Cancel a deletion with Escape, then remove the ticket, event and artist in that order. Check that Save and Cancel clear the emulator warning in both themes at 360 and 1280 pixels.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1 | Approved |
| Code review | `review.md`, round 3 | Approved at `a03cf76`, F1–F3 resolved |
| Tests | `test-report.md`, round 2 | Passed at `b331349`, all 14 criteria verified |

Clean installs and build passed. Default suites passed 81 API and 142 web tests. Each skipped one conditional check, both passed separately. All ten emulator runs passed, including 41 rules checks, 10 transaction checks and linked CRUD through mounted Vue. Headless Chromium passed all 12 entity, theme and viewport combinations. These checks used resized desktop Chromium and disposable Firebase services. The student also reported completing manual verification.

## Tech debt

No new debt accepted. The changes address `TD-authentication-2` through administrator-only controls, protected routes and role-change tests. Recheck the form spacing if Firebase changes the emulator banner markup or height.

## Follow-ups

Task 9 retains advanced validation feedback. Tasks 10.a and 10.b retain the dashboard and event sorting. The existing cloud startup workaround remains separate.
