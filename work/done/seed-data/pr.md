---
task: seed-data
artifact: pr
branch: seed-data
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/9
---

# Add reproducible Firestore seed data for GigTrack

## Summary

Add a standalone Faker script that populates the local Firestore Emulator with 100 fictional artists, 300 events and 600 tickets by default. Existing Express endpoints and Vue views expose the generated records and their relationships.

## Changes

- Pin Faker 9.9.0 as an API development dependency. Generate and validate stable records using configurable counts, seed and UTC reference date.
- Reuse the local Admin connection and commit create-only batches in dependency order. Skip matching records and fail before writing when preflight finds a conflicting document.
- Verify the full dataset, duplicate-free reruns, partial failure recovery, safe emulator targeting and navigation from a ticket through its event to an artist.

## How to test

Use the local emulator setup in README.md with a disposable emulator on 127.0.0.1:8080. Run the tests and build from the repository root.

```powershell
npm.cmd --prefix api ci
npm.cmd --prefix web ci
npm.cmd --prefix api test
npm.cmd --prefix web test
npm.cmd --prefix web run build
```

In a separate terminal, set the emulator variables and run the seed twice.

```powershell
$env:GCLOUD_PROJECT = 'demo-gigtrack'
$env:FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080'
npm.cmd --prefix api run seed
npm.cmd --prefix api run seed
```

Expect 1,000 confirmed writes in four batches on a fresh emulator and zero writes with 1,000 skips on the second run. Browse the three lists and follow a ticket to its event and then to an artist. See the task test report for the isolated integration checks and recovery results.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1 | approved |
| Code review | `review.md`, round 1 | approved |
| Tests | `test-report.md`, round 1 | pass |

The student confirmed completion of manual testing.

## Tech debt

None added in this task.

## Follow-ups

None within the Task 5 scope.
