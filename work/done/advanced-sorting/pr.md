---
task: advanced-sorting
artifact: pr
branch: advanced-sorting
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/15
---

# Add prioritized multi-criteria sorting to Events

## Summary

Authenticated users and administrators can sort Events by up to four fields, choose a direction for each and change their priority. The first row defaults to Date, Earliest first. This implements the advanced multi-criteria sorting feature in the assignment's bonus rubric.

## Changes

- Extend `web/src/eventSort.js` to validate ordered criteria and compare a copy of the complete list. Each criterion breaks ties from the preceding one. Ascending document ID resolves complete ties.
- Add keyboard-accessible controls in `EventSortControls.vue` and integrate them into `ReadView.vue`. Prevent duplicate fields, retain at least one row and support reset.
- Keep one preference in the Pinia catalog store across navigation, refresh and CRUD. Reset it on account changes or reload. Dashboard retains its independent upcoming-event order.
- Cover tied records, invalid configurations, focus, role boundaries and persisted changes. Track emulator fixtures before client validation so cleanup includes records with rejected responses.

## How to test

From a clean checkout with Node 22.18.0 and disposable test settings, run the following in PowerShell.

```powershell
npm.cmd --prefix api ci --include=optional
npm.cmd --prefix web ci --include=optional
npm.cmd --prefix api test
npm.cmd --prefix web test
npm.cmd --prefix web run build
```

For emulator setup and the separate seed and integration checks, see the README and the Task 11 test report.

1. Sign in, open Events and choose Type, Concerts first. Add Date, Earliest first and Name, A to Z. Verify that same-day concerts sort alphabetically and precede earlier festivals.
2. Reverse Name, then move Date to the top. Verify that the order changes at the intended priority. Add Venue and check the four-row limit.
3. Use the keyboard to move and remove rows in both themes at mobile and desktop widths. Check focus and reset.
4. On a disposable catalog, create, edit and delete an event as Admin. Check the resulting list, detail navigation and Dashboard preview. Verify User access without mutation controls and the default order after reload.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Independent plan critique | `critique.md`, round 2 | Approved plan v2 |
| Independent code review | `review.md`, round 2 | Approved 2c2e3c3 after F1 resolution |
| Task Testing | `test-report.md`, round 1 | Passed on babe77c |

The API suite passed 81 tests and Vitest passed 241. The two opt-in cases passed separately. Disposable Auth and Firestore checks covered rules, API reads and writes, transaction races, mounted Vue CRUD and seed scenarios. The production build and Chromium checks at 360 and 1280 px in both themes passed. The student also reported completing manual verification.

## Tech debt

Client sorting requires the complete event collection. The current approach avoids new indexes and preserves case-insensitive text comparisons.

## Follow-ups

Task 12 should establish global ordering before limiting results, bind cursors to every criterion and the ID tie-breaker, and review collation and composite index requirements.
