---
task: realtime-updates
artifact: pr
branch: realtime-updates
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/17
---

# feat(realtime-updates): refresh the catalog across signed-in sessions

## Summary

Artist, Event and Ticket changes made through the Express API appear automatically in other signed-in sessions. Firestore version notifications refresh only the affected collection.

## Changes

- Publish catalog versions atomically with mutations and restrict client access to authenticated reads of the versions document.
- Reconcile snapshots and mutation acknowledgements across sign-in, reconnect and retries.
- Reset affected pagination cursors while preserving Event sorting, relationship searches and unsaved form edits.

## How to test

```powershell
npm.cmd --prefix api ci
npm.cmd --prefix web ci --include=optional
npm.cmd --prefix api test
npm.cmd --prefix web test
npm.cmd --prefix web run build
```

In the local emulators, open separate Admin and User sessions. Create, edit and delete temporary catalog records as Admin and observe the User's list, Dashboard or detail without refreshing. See the [test report](test-report.md) for the emulator matrix, Chromium results and cloud rules instructions.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 2 | Approved |
| Code review | `review.md`, round 1 | Approved |
| Tests | `test-report.md`, round 1 | Passed |

## Tech debt

No deferred fixes. Seed and console writes bypass version publication. See the [operating limits](tech-debt.md).

## Follow-ups

None.
