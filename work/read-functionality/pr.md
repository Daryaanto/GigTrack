---
task: read-functionality
artifact: pr
branch: read-functionality
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/7
---

# Browse artists, events and tickets from the local Firestore emulator

## Summary

Users can browse lists and details in GigTrack and follow links from tickets to events and from events to artists.
The six read-only Express endpoints are unauthenticated and intended only for synthetic data in the local `demo-gigtrack` emulator.

## Changes

- Task 4.a (`281f54e`) adds ID validation, public field selection and relationship checks in `api/src/read-router.js` and `api/src/read-records.js`. Reads have a 10-second response deadline. Health remains available when storage fails.
- Task 4.b (`2f7c8fa`) adds six Vue routes, navigation and a shared `ReadView.vue`. `useRead.js` handles loading, empty lists, missing records and failures, and prevents stale responses from replacing current results.
- `web/vite.config.js` forwards API requests to loopback in development and preview. Both modes use port 3000 by default and accept a shared `PORT` override.
- Integration tests create temporary records, exercise real HTTP and UI reads, and verify targeted cleanup. No dependencies or Firestore rules changed.

## How to test

Use Node 22.x from 22.12 onward, Java and the Firebase CLI. Run from the repository root with an empty disposable emulator on `127.0.0.1:8080`. Stop any existing emulator on that port before starting the suite.

```bash
npm --prefix api ci
npm --prefix web ci
npm --prefix api test
npm --prefix web test
npm --prefix web run build
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "npm --prefix api run check:firestore && npm --prefix api run test:rules && node --test api/integration/read-api.js && node api/integration/read-ui.js"
```

The independent run passed 18 API and 21 web tests offline and built the web app. The UI integration test skipped offline and passed in the emulator suite alongside the Admin check, 20 client access denials and the HTTP integration test. Neither package defines a lint script.

1. Start `firebase emulators:start --config firebase.json --only firestore --project demo-gigtrack`. In separate terminals start `node --env-file=api/.env.firestore.example api/src/server.js` and `npm --prefix web run dev -- --host 127.0.0.1`. If 3000 is occupied, set the same free `PORT` in the API and Vite terminals.
2. Check all three empty lists and a missing detail. Toggle the theme, navigate Back and Forward, reload to check the light theme reset and open `/apiary` to check the fallback page. Delay and abort an events request to verify loading and error messages. Repeat with `npm --prefix web run preview -- --host 127.0.0.1`.
3. Stop Firestore. Request `/api/artists` and concurrently request `/api/health`. Expect a generic JSON 500 after about 10 seconds and an immediate health 200.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1 | approved for plan v1 |
| Code review | `review.md`, round 1 | approved at `4308cb0` |
| Tests | `test-report.md`, round 1 | pass at `c9654cb`, all eight requirements verified |

## Tech debt

- TD-read-functionality-1 (F1, minor) — Whitespace-only IDs can leave relationship links or blank-name list entries without readable labels. Add a visible fallback and test that links preserve raw IDs.

## Follow-ups

- `seed-data` — Add persistent sample data in Task 5.
- `authentication` — Add identity and ownership checks in Task 6 before using private data.
