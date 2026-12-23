---
task: firestore-setup
artifact: pr
branch: firestore-setup
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/6
---

# Verify local Firestore access and deny direct client requests

## Summary

Developers can verify that the API's Admin SDK reads from a disposable Firestore emulator and that the same database rejects direct client access.
The checks require no cloud credentials and leave API startup, health and the web app unchanged.

## Changes

- `api/src/firestore.js` validates the demo project and loopback address before opening a named Admin app. `api/scripts/check-firestore.js` reads one missing document and closes the connection.
- `api/.env.firestore.example` provides safe local settings. `.gitignore` excludes local settings, credential files and emulator logs. `api/test/firestore.test.js` covers invalid targets and environment overrides.
- `firebase.json` loads `firestore.rules` on the local emulator. The recursive rule denies all client reads and writes.
- `api/integration/firestore-rules.js` checks get, list, create, update and delete for anonymous and signed-in clients at top-level and nested paths. Each operation must return `permission-denied`.

## How to test

Run from the repository root with Node 22.12+ in the 22.x series, Java 21+, Firebase CLI 14.14.0 and port 8080 free. Clear any conflicting shell overrides for `GCLOUD_PROJECT` and `FIRESTORE_EMULATOR_HOST`.

```bash
npm --prefix api ci
npm --prefix web ci
npm --prefix api test
npm --prefix web test
npm --prefix web run build
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "npm --prefix api run check:firestore && npm --prefix api run test:rules"
```

The API passed 13 offline and 2 HTTP tests. All 6 web tests and the build passed. The emulator run passed the Admin read and all 20 client denials. These results cover local behavior only. Cloud IAM remains unverified.

The student confirmed the manual checks passed. Follow these steps to repeat them.

1. Copy `api/.env.firestore.example` to `api/.env.firestore` if absent. Verify local settings and emulator logs are ignored and the example is tracked.
2. With the emulator stopped, run `npm --prefix api run check:firestore` and `npm --prefix api run test:rules` separately. Expect nonzero exits after approximately 10 and 60 seconds respectively. An invalid project override should fail without exposing its value.
3. Start the API without Firebase settings. Verify `GET /api/health` returns HTTP 200 and `{"ok":true}`, unknown routes return 404 and logs omit authorization and query values.
4. Check Home, About, browser history and missing-route recovery in development and production preview. The theme should persist across navigation and reset on reload.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1 | approved |
| Code review | `review.md`, round 1 | approved |
| Tests | `test-report.md`, round 1 | pass |

## Tech debt

- None

## Follow-ups

- `read-api` will add read endpoints.
- `seed-data` will populate sample records.
- `authentication` will establish user identity.
- `api-crud` will add API operations with server-side authorization because Admin bypasses Firestore rules.
