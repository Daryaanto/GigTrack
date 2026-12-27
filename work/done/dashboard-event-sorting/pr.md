---
task: dashboard-event-sorting
artifact: pr
branch: dashboard-event-sorting
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/14
---

# Add the GigTrack dashboard and event sorting

## Summary

Task 10.a gives signed-in users a dashboard with seven catalog counts, links to the catalogs and a preview of the five nearest upcoming events. Task 10.b lets users sort Events by date, name, type or venue in either direction.

## Changes

- Add the protected `/dashboard` route and signed-in navigation in `web/src/router.js` and `web/src/App.vue`.
- Use existing authenticated Express reads in `DashboardView.vue` to derive totals, show independent collection states and refresh after catalog changes. Today counts as upcoming in the browser's local calendar.
- Add a native sorting selector in `ReadView.vue`. Date ascending is the default, with ascending document IDs resolving ties. The Pinia selection survives navigation and CRUD and resets on reload or account change.
- Extend unit, mounted and emulator-backed coverage. Existing API contracts and administrator-only write permissions are preserved.

## How to test

From the repository root, use Node 22.18 or later in the 22.x series and an isolated checkout with disposable emulator settings:

```powershell
npm.cmd --prefix api ci --include=optional
npm.cmd --prefix web ci --include=optional
npm.cmd --prefix api test
npm.cmd --prefix web test
npm.cmd --prefix web run build
```

In the UI, sign in, open Dashboard, inspect the totals and follow an upcoming event link. Try both directions for each sorting field on Events and verify the selection survives navigation. As an administrator, create, edit and delete temporary records and check the dashboard and list afterward. As a regular user, verify both features are accessible and mutation controls are absent. Check keyboard navigation and narrow layouts in both themes.

The student reported completing manual verification. See [the test report](test-report.md) for automated results, emulator commands and Chromium checks.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1 | Approved |
| Code review | `review.md`, round 1 | Approved |
| Task Testing | `test-report.md`, round 1 | Passed all 11 acceptance criteria |

## Tech debt

No deferred requirements or accepted review findings. The dashboard reads complete collections independently, so read costs grow with the catalog and concurrent writes can yield different snapshots. The local date refreshes on the next event read or dashboard re-entry.

## Follow-ups

None scheduled.
