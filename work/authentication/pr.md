---
task: authentication
artifact: pr
branch: authentication
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/10
---

# feat(authentication): add Firebase sign-in and role-based catalog access

## Summary

Users can register with email and password, sign in, browse the shared catalog and sign out.
Express verifies administrator access for a read-only check. A trusted operator can grant or revoke that role by Firebase UID.

## Changes

- Configure explicit Firebase modes in `api/src/config.js` and `api/src/firebase-admin.js`. Pin the web SDK to 12.6.0 and use tab-scoped session persistence in `web/src/firebase-auth.js`.
- Verify ID tokens in `api/src/authentication.js` for all six catalog reads. Keep `/api/health` public and deny direct Firestore client access.
- Require a verified boolean admin claim for `GET /api/auth/admin` in `api/src/app.js` and `authorization.js`. Preserve unrelated claims in `api/scripts/admin-role.js`.
- Add Vue forms, Pinia session state, route guards and the `/admin` verification page. Restrict bearer tokens to approved API paths in `web/src/api.js` and discard stale reads in `useRead.js`.

## How to test

Use a clean disposable checkout without cloud credentials or local overrides. Apply the PowerShell environment and free-port checks in [the test report](test-report.md#reproduction-and-manual-demonstration) first.

```powershell
npm.cmd --prefix api ci
npm.cmd --prefix web ci
npm.cmd --prefix api test
npm.cmd --prefix web test
npm.cmd --prefix web run build
```

Run the report's isolated Auth and Firestore suites serially against `demo-gigtrack`. Verify guest catalog requests return 401 and both signed-in roles can read. Direct Firestore operations must fail for both roles.

On dev and preview, open `/tickets`, register, sign in and follow a ticket to its event and artist. Reload in the same tab, then sign out and use Back. No account or protected record should remain visible.

Check that a regular user is denied at `/admin`. Grant the role to the disposable UID, sign in again and verify server confirmation. Revoke and sign in again to confirm denial. Previously issued tokens can remain valid until expiry.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | [critique.md](critique.md), round 2 for plan v2 at `d32d9e4` | approved |
| Code review | [review.md](review.md), round 1 at `0cf80b9` | approved |
| Tests | [test-report.md](test-report.md), round 1 at `7909566` | pass |

Round 1 recorded 56 API and 59 web passes. The two default skips passed separately. The build, emulator suites and Edge checks on dev and preview passed. No lint script is configured. Live cloud checks were outside the authorized scope.

## Tech debt

- TD-authentication-1 covers administrator checks for future catalog mutations.
- TD-authentication-2 covers administrator-only Vue write controls and routes.

## Follow-ups

- Task 7 will enforce write permissions in Express and test all three access levels.
- Task 8 will restrict Vue editing and test role changes.
