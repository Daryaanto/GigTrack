---
task: authentication
artifact: test-report
round: 1
tested_commit: 7909566
verdict: pass
---

# Test report for authentication, round 1

## Environment and review gate

Independent testing on 2026-12-24, Windows NT 10.0.26300, PowerShell, Node 22.18.0, npm 10.9.3, OpenJDK 24, Firebase CLI 14.14.0, Firestore emulator 1.19.8. Used the cached Node toolchain and npm-cli.js with cmd.exe as script shell. Tested a clean temporary copy of tracked API, web, rules and Firebase configuration files without local overrides. Firebase CLI configuration was isolated. No import, export, reset, cloud credentials or live cloud project.

Branch `authentication` was clean. Scope v1 at `8e5ca83`, plan v2 at `d32d9e4`, critique round 2 approved at `fbd0adf`, implementation through `c12e6a2`, code review round 1 approved for `0cf80b9`. HEAD adds only review.md. Both `git diff 0cf80b9 HEAD -- . ':!work'` and `git diff --check 8e5ca83 HEAD` were empty.

Production changes from Git, excluding tests, integration and work, in plan order (files, additions/deletions).

| Step | Commit | Files | Lines |
| --- | --- | ---: | ---: |
| 1 | ca68c4f | 5 | +92/-1 |
| 2 | b65f423 | 1 | +38/-0 |
| 3 | d442b89 | 3 | +63/-0 |
| 4a | 7b436fb | 2 | +1040/-0 |
| 4b | 61ea8b4 | 2 | +64/-0 |
| 5 | 98ce404 | 1 | +145/-0 |
| 6a | 156bd36 | 2 | +139/-0 |
| 6b | d4c0e11 | 4 | +96/-10 |
| 6c | de4cde7 | 1 | +48/-0 |
| 7a | f485e35 | 5 | +27/-34 |
| 7b | c12e6a2 | 3 | +43/-0 |

The approved 4a exception covers only firebase@12.6.0 (+1 manifest, +1039 lockfile). See [development log](dev-log.md) for individual changes.

## Automated tests

- Offline clean installs with `npm.cmd --prefix api ci --offline --no-audit --no-fund` and the same command for web added 306 and 220 packages. Deprecation warnings only.
- `npm.cmd --prefix api test` passed 56, failed 0, skipped 1. With 8080 free, `$env:GIGTRACK_SEED_OFFLINE='1'` and `node --test --test-name-pattern=T12 api/test/seed.test.js` passed the skipped deadline test separately.
- `npm.cmd --prefix web test` ran Vitest from web, passed 59, failed 0, skipped 1 mounted integration. `npm.cmd --prefix web run build` passed with emulator settings. No lint script.
- The initial sandboxed Firestore launch failed loading java.security before read-api ran. Stopped, verified port release and restarted from the first suite with Java access and isolated CLI settings.

| Plan test | Exists | Result and evidence |
| --- | --- | --- |
| T1 | yes | Pass. firebase-admin, config, firestore and seed tests cover explicit modes, aliases, startup, PORT, shared lifecycle and offline failure. auth.js checks a real emulator token against the offline verifier. |
| T2 | yes | Pass. authentication, read-router, request-logging, health and admin-role tests use doubles for malformed, duplicate, expired and invalid credentials, minimal identity, strict roles, challenged 401, sanitized 503 and logs. Actual SDK rejected synthetic wrong audience separately. |
| T3 | yes | Pass. admin-role tests cover validation and preservation with doubles. See E3 for real CLI. |
| T4 | yes | Pass. FirebaseAuth and AuthStore mock initialization, persistence selection, listener ordering, role failure, stale callbacks, token acquisition and session invalidation. |
| T5 | yes | Pass. AuthNavigation, App, Api and ReadView cover forms, pending and duplicate submits, redirects, authorization, theme, fixed paths, encoding, redirect rejection, no retry after 401 and discarded stale responses. |
| T6 | yes | Pass. read-api, read-ui, seed full, recovery, browse and auth. Both mounted runs use ReadIntegration with actual SDK Bearer assertions. |
| T7 | yes | Pass. firestore-rules, E4. |
| T8 | yes | Pass. Mounted role refresh and real same-tab browser checks E5–E8. |
| T9 | yes | Pass. Review gate, production counts, bundle check, reproduction and cloud limits below. |

## Acceptance criteria

Stage 6 mapping follows [plan v2](plan.md). Firebase handles credentials and session persistence. Express independently verifies identity and a strict boolean claim. Shared seeded records have no owner. The admin endpoint demonstrates authorization before Tasks 7 and 8 add writes and controls.

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Explicit environments | T1, T4, E3 | pass |
| R2 Authentication middleware | T2, E1, E3 | pass |
| R3 Shared authenticated reads and public health | T1, T2, E1, E9 | pass |
| R4 Admin middleware | T2, E3, E7 | pass |
| R5 Trusted claim assignment | T3, E3 | pass |
| R6 Email/password UI | T4, T5, E5 | pass |
| R7 Pinia and session lifetime | T4, E6–E8 | pass |
| R8 Guards and navigation | T5, E5–E8 | pass |
| R9 API-only token transport | T1, T5, T6, E6 | pass |
| R10 Rules and seed | E1, E2, E4, E9 | pass |
| R11 Real RBAC and session evidence | E1, E3–E8 | pass |
| R12 Credentials and cloud safeguards | T1, T4, E10, cloud checklist | pass |
| R13 Assignment and handoff | T9, review history and demonstration below | pass |

## Exploratory checks

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Run read-api after deliberate fixture failure, then read-ui on fresh services | Clean fixtures, protected reads and intact relationships | Three cold reads succeeded. All six endpoints returned 401 to guests and 200 to both roles. Missing records gave 404, malformed data and broken links gave safe 500. Mounted navigation passed. | pass |
| E2 | Seed defaults twice, simulate conflicts and interruption, browse smaller seed | No duplication or overwrite, recover missing records | 100 artists, 300 events, 600 tickets. Rerun skipped 1,000. Conflict preserved data. Recovery completed remaining 100 after 900 confirmed. Browse compared 4/8/16 over HTTP and mounted Vue. | pass |
| E3 | Register, spoof role by header, cookie and query, grant then revoke by UID, reuse and renew tokens | Only verified claims count | Missing/invalid 401, regular 403. Unknown UID failed safely. Old regular token stayed 403, fresh admin 200. After revoke old admin stayed 200, fresh login 403. Tier survived both changes. Offline child rejected unsigned token for missing kid with auth/argument-error before audience or network. | pass |
| E4 | Get, list, create, update and delete on root and nested paths | Admin SDK succeeds, all direct clients denied | Admin fixture read succeeded. Anonymous, simulated signed-in, real user and real admin each received ten permission-denied results. | pass |
| E5 | Open /tickets as guest at 360px, switch to dark, register with mismatched confirmation, correct it, sign out, try wrong then correct password from /tickets | Login, accessible feedback and safe return | Login and registration fit. Dark theme persisted across navigation. Mismatch focused invalid confirmation. Wrong password gave generic error. Valid login restored ticket list with the registered email. | pass |
| E6 | Follow ticket to event to artist, resize to 1280px, reload exact detail in same tab | Session and record restored without login | Both origins retained the exact URL, same disposable identity and identical detail text. Matching API request carried Bearer and returned 200. | pass |
| E7 | Open /admin as regular user and exercise refreshed roles in mounted Vue | Denial, server confirmation after grant, removal after revoke | Edge showed Access denied. Mounted Vue confirmed via server after refresh, then removed link and redirected after claim loss. | pass |
| E8 | Return to artist, sign out, reopen saved URL, reload and go Back. Visit /about, /missing and / | No stale account or data, public pages available | Login after logout and reload. Back showed neither account nor detail. About, Page not found and GigTrack headings matched. | pass |
| E9 | Run Admin smoke with services up. Stop services and run health, check:firestore and test:rules | Public health independent, local checks fail closed when disconnected | Admin read succeeded online. Offline health 200 with ok true. Admin timeout and unavailable Auth each exited 1. Firestore-only test:rules also exited 1 after loopback connection refusal and the 60-second watchdog. | pass |
| E10 | Inspect tracked paths, server and browser imports, scan generated JS | No private credentials or Admin in browser | No tracked credential files identified. No private key markers, firebase-admin or Firestore API hostname in built JS. Browser initialization imports app and auth only. | pass |

Headless Microsoft Edge 159.0.4402.78 ran E5–E8 on both origins, with separate synthetic regular accounts. Identity comparisons occurred in memory. Reloaded URLs were:

- http://127.0.0.1:5173/artists/gigtrack-42-100-300-600-2026-12-24-artists-0
- http://127.0.0.1:4173/artists/gigtrack-42-100-300-600-2026-12-24-artists-0

All nine disposable invocations exited zero. read-api and each seed scenario passed one Node test, read-ui and seeded browse each ran one mounted test without skips, auth completed its script assertions, rules passed 41 including the parent, smoke and browser passed. Ports were free before and after each run. No rules fallback observed.

## Reproduction and manual demonstration

From a clean disposable copy in PowerShell, use the installed toolchain above. Use fresh terminals without cloud credentials, project aliases or local environment files. Run this in each terminal. Check ports before starting the first service and between isolated runs. Stop if any are occupied. Never stop another session, import saved data or clear a running emulator.

```powershell
$env:PORT='3000'
$env:FIREBASE_MODE='emulator'
$env:FIREBASE_PROJECT_ID='demo-gigtrack'
$env:GCLOUD_PROJECT='demo-gigtrack'
$env:FIRESTORE_EMULATOR_HOST='127.0.0.1:8080'
$env:FIREBASE_AUTH_EMULATOR_HOST='127.0.0.1:9099'
$env:VITE_FIREBASE_MODE='emulator'
$env:VITE_FIREBASE_PROJECT_ID='demo-gigtrack'
$env:VITE_FIREBASE_API_KEY='demo-key'
$env:VITE_FIREBASE_AUTH_EMULATOR_URL='http://127.0.0.1:9099'
function Confirm-FreePorts {
  if (netstat -ano -p tcp | Select-String ':(3000|4173|5173|4400|4500|8080|9099|9150|4000)\s+\S+\s+LISTENING') {
    throw 'Port in use'
  }
}
```

Run serially. Require the repository rules to load and no port reassignment.

```powershell
foreach ($suite in 'read-api','read-ui','seed full','seed recovery','seed browse','auth','firestore-rules','smoke') {
  Confirm-FreePorts
  $file,$scenario = $suite.Split(' ')
  $command = "node api/integration/$file.js $scenario"
  if ($suite -eq 'smoke') { $command = 'node api/scripts/check-firestore.js' }
  firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack $command
  $code = $LASTEXITCODE
  Confirm-FreePorts
  if ($code -ne 0) { throw $suite }
}
```

For automated browser evidence I used `firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node browser.cjs"` in the disposable copy. The temporary Playwright driver extended the inspected development harness with invalid-input, wrong-password and public-route checks. It checked empty collections before seeding, listened with Express, used Vite createServer, build and preview, restricted page traffic to the current origin and loopback Auth, and closed each service. To reproduce without the temporary driver, run these equivalent commands in three terminals after the shared setup.

```powershell
# A
Confirm-FreePorts
firebase.cmd emulators:start --only 'auth,firestore' --project demo-gigtrack

# B, after both services are ready and collections are empty
npm.cmd --prefix api run seed
if ($LASTEXITCODE -ne 0) { throw 'Seed failed' }
npm.cmd --prefix api start

# C
npm.cmd --prefix web run dev -- --host 127.0.0.1 --port 5173 --strictPort
# After E5-E8, Ctrl+C in C
npm.cmd --prefix web run build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
npm.cmd --prefix web run preview -- --host 127.0.0.1 --port 4173 --strictPort
```

Repeat E5–E8 with a different disposable account on preview. For E3 use the auth suite above or run `node api/scripts/admin-role.js grant --uid $uid --project demo-gigtrack` with an existing disposable UID in a configured fourth terminal. Sign in again, visit /admin, then repeat with `revoke` and sign in again. Serialize updates per UID. Sign-out ends local access. Previously issued tokens can remain valid until expiry under the approved policy.

Close the test browser. Press Ctrl+C in C, B, then A. Wait for shutdown, run `Confirm-FreePorts` and close the temporary terminals.

## Cloud checklist (unexecuted)

No cloud authorization or live checks. Offline verification establishes rejection of the emulator token only. After separate student authorization, select the approved project (prefer Spark where supported), enable Email/Password, verify authorized domains and use production-mode Firestore in the student-selected location with deny-all client rules. Require HTTPS. Remove emulator settings and conflicting aliases. Set FIREBASE_MODE and VITE_FIREBASE_MODE to cloud with matching FIREBASE_PROJECT_ID and VITE_FIREBASE_PROJECT_ID. Check the public VITE_FIREBASE_API_KEY, VITE_FIREBASE_APP_ID and VITE_FIREBASE_AUTH_DOMAIN against that web app. Use project.firebaseapp.com with the actual project ID. Keep ADC solely on the backend, outside source and browser builds. No cloud seeding. Console, IAM, billing, deployment and smoke operations require applicable authorization. Cloud role changes require explicit approval for project, UID and operation plus matching --confirm-cloud.

## Failures

None in the completed application checks.

## Known issues to record

The existing README describes pre-authentication browsing. Use plan v2 until Documentation Updates. TD-authentication-1 and TD-authentication-2 remain assigned to Tasks 7 and 8.

## Decision

Pass. Stop for student manual verification and approval. Git writes remain manual. GitOps and Documentation Updates have not started.
