---
task: authentication
artifact: dev-log
plan_version: 2
round: 1
status: done
---

# Development log for authentication

Round 1 completed on `authentication` at `c12e6a2`. All 11 implementation commits were verified against plan v2 and the manual Git history. Increment entries describe their individual checkpoints. Independent code review and Task Testing are still required.

The only runtime dependency addition was the isolated 4a Firebase pin. The largest ordinary increment changed 145 production lines. The largest production file count was five. The only recorded follow-ups are the Task 7 and Task 8 write restrictions in tech-debt.md.

## Increment 1. Configuration and Firebase lifecycle

Commit `ca68c4f` — `feat(authentication): validate Firebase environments and share Admin lifecycle`.

| File | Change |
| --- | --- |
| api/src/firebase-admin.js | Validate explicit mode, target, aliases, credentials and emulator hosts. Lazily share a named app and coordinate teardown. |
| api/src/config.js | Validate Firebase after PORT with a fixed diagnostic for startup and predev. |
| api/src/server.js | Skip listening on failed preflight. |
| api/.env.example | Supply complete emulator settings and ADC guidance. |
| firebase.json | Bind Auth to loopback port 9099. |
| api/test/config.test.js | Isolate subprocesses, validate the example and check startup rejection while retaining port precedence. |
| api/test/firebase-admin.test.js | Exercise strict settings, disconnected validation, service reuse, target changes and teardown. |
| api/integration/read-fixtures.js | Validate emulator settings before starting the API. |
| api/integration/seed.js | Check full settings alongside the existing seed guard. |
| api/integration/auth.js | T1 uses a disposable token and stdin to exercise the real offline verifier with socket and fetch calls blocked. |

Production count is 92 additions and 1 deletion across five files. No dependency changes. The 4a exception remains unused.

Review the inline FIREBASE_CONFIG project check and the missing-kid assertion. The mounted children already inherit process.env. Catalog reads remain on the independently guarded emulator connection until 7a. No changes to rules, seed CLI or smoke check. No scope deviations.

## Commands and evidence

Node 22.18.0 and npm 10.9.3 from the existing temporary toolchain, Java 24 and Firebase CLI 14.14.0. Used npm-cli.js through Node because the default Node was 22.11.0 and the sandbox blocked the global npm wrapper.

| Command | Result |
| --- | --- |
| npm --prefix api ci and npm --prefix web ci with --offline --no-audit --no-fund | Both passed using cached packages |
| npm --prefix api test | 47 passed, one opt-in skip |
| GIGTRACK_SEED_OFFLINE=1 node --test --test-name-pattern=T12 api/test/seed.test.js | Passed with port 8080 free |
| npm --prefix web test | 21 passed, one integration skip |
| npm --prefix web run build | Passed |
| firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack with plan v2 commands | Auth, read-api, read-ui, seed full, seed recovery, seed browse and all 21 existing rules checks passed. Ports released after each run. |
| git diff --check 8e5ca83 | Passed |
| Lint | No script configured |

The first seed full run stopped on an npm launcher resolution error. After checking cleanup, placing the temporary toolchain's node-win-x64/bin and node_modules/.bin first on PATH fixed the child process. Full seed and duplicate-free rerun passed on fresh emulators. No CLI source changes.

## Notes for testing

Use the plan v2 PowerShell settings and separate emulators:exec runs for demo-gigtrack. The student stopped the existing emulator first. Check ports 4400, 4500, 8080, 9099 and 9150 before and after runs. No live cloud verification or cloud operations authorized. Offline token rejection establishes the SDK check only.

## Increment 2. API authentication

Commit `b65f423` — `feat(authentication): verify Firebase bearer tokens in Express middleware`.

- `api/src/authentication.js` adds an injectable verifier with the shared Admin Auth service as default. Node's headersDistinct preserves duplicates. Only verified uid and a literal boolean admin flag reach downstream handlers. Review the 401 error list, Bearer challenge and generic 503 fallback.
- `api/test/authentication.test.js` covers T2 on an isolated Express route. Verifier doubles exercise parsing, duplicate headers, spoofed roles, malformed identities, failure mapping and log sanitization. The real emulator-mode Admin verifier rejects a synthetic wrong audience offline with the expected audience diagnostic and the middleware returns 401.
- The logger assertions run alongside the isolated route. Existing health and catalog tests still pass. Admin endpoint checks belong to 3 and protected catalog checks to 7a. No production routes changed.
- Production count is 38 additions in one file with no dependency changes. No scope or budget deviations.
- `npm --prefix api test` passed 51 with one opt-in skip. `npm --prefix web test` passed 21 with one integration skip. `npm --prefix web run build` and `git diff --check 8e5ca83` passed. Checked new files separately for trailing whitespace. No lint script. No emulator processes or cloud operations needed for this increment.

## Increment 3. Administrator authorization and operator CLI

Commit `d442b89` — `feat(authentication): protect admin verification and manage role claims`.

| File | Change |
| --- | --- |
| api/src/authorization.js | Require the verified boolean admin claim. |
| api/src/app.js | Run authentication and authorization on GET /api/auth/admin and return a non-cacheable confirmation. |
| api/scripts/admin-role.js | Validate operation, UID, project and confirmation before opening Admin. Copy claims, change only admin, close the CLI app and sanitize failures. |
| api/test/admin-role.test.js | T2 and T3 cover strict roles, parser errors, offline cloud confirmation, a rejected CLI invocation and claim updates with an Auth double. |
| api/integration/auth.js | T2 and T3 exercise the real endpoint and CLI, missing user, spoofing, unrelated claim preservation, old tokens and fresh logins. |

Use `node --env-file-if-exists=api/.env api/scripts/admin-role.js grant --uid UID --project demo-gigtrack` with the plan's emulator settings. Substitute revoke to remove the key. Serialize updates for each UID because the SDK replaces the whole map. Review project validation and token lifetime. Cloud requires separate explicit student authorization for the exact operation, project and UID before running, plus ADC and `--confirm-cloud PROJECT`. Only parser tests used cloud settings for the CLI. No cloud operations.

Production count is 63 additions in three files with no dependencies added. No scope or budget deviations.

- `npm --prefix api test` passed 56 with one opt-in skip. `npm --prefix web test` passed 21 with one integration skip. Web build and `git diff --check 8e5ca83` passed. New files checked separately. No lint script.
- `firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/integration/auth.js"` passed with ports free before and after. Guest and invalid credentials received 401, regular users 403 and admins 200. Previously issued tokens retained their permissions after both updates. Fresh logins reflected each change.

## Increment 4a. Isolated web SDK dependency

Commit `7b436fb` — `chore(authentication): pin Firebase web SDK 12.6.0`.

| File | Additions | Deletions | Change |
| --- | ---: | ---: | --- |
| web/package.json | 1 | 0 | Exact firebase 12.6.0 runtime pin |
| web/package-lock.json | 1039 | 0 | Root pin and 85 generated package records |
| Total from git diff --numstat HEAD | 1040 | 0 | Two production files and one direct dependency |

The approved 4a exception applies only here. Full diff inspection compared the parsed manifest and lock against d442b89, accounted for every added line and checked registry URLs, integrity fields and dependency reachability. Existing web records and resolutions are unchanged. The API lock was an estimate. npm resolved 85 new records versus 87 estimated, with some different transitive versions. No unrelated changes, formatting churn or application logic.

The offline cache lacked registry metadata. Ran `npm.cmd --prefix web install --save-exact firebase@12.6.0` with registry access, then `npm.cmd --prefix web ci` offline (220 packages). `npm.cmd --prefix web ls firebase --depth=0` confirmed 12.6.0. API tests passed 56 with one skip, web tests passed 21 with one skip, web build and diff hygiene passed. No lint script. No cloud operations.

## Increment 4b. Browser Firebase initialization

Commit `61ea8b4` — `feat(authentication): initialize browser Auth with session persistence`.

- `web/src/firebase-auth.js` validates public settings before lazy initialization, selects browserSessionPersistence and connects synchronously to the exact emulator URL. Review named SDK reuse and mismatched target rejection.
- `web/.env.example` provides the disposable settings and instructions for checking public values against the backend. Cloud validation assumes the default project.firebaseapp.com auth domain. Operators still need to verify API key and app ID ownership.
- `web/test/FirebaseAuth.test.js` adds four mocked T4 tests for the example, initialization order, single instance, target isolation and rejection of missing or mixed settings.
- Production count is 64 additions in two files with no dependencies added. No budget deviations.
- API tests passed 56 with one skip, web tests passed 25 with one skip, web build and git diff --check against 8e5ca83 passed. Checked new files separately for trailing whitespace. No lint script.
- The production entry point does not yet consume Auth. A separate local Node --conditions=browser check used jsdom with fetch blocked and the installed SDK. Signed-out initialization, loopback configuration and instance reuse across module reload passed. No sign-in, cloud operation or real browser persistence check ran in 4b.

## Increment 5. Pinia session and role management

Commit `98ce404` — `feat(authentication): manage Firebase sessions and roles in Pinia`.

- `web/src/stores/auth.js` starts one token observer per store, waits for initial claims, tracks UID changes separately from claim refreshes and clears privileges while claims are unresolved. Only UID and email enter the display identity. Operations return success flags and sanitized error codes. Token retrieval returns null on failure or session change.
- `web/test/AuthStore.test.js` adds nine mocked T4 cases for initialization, duplicate submissions, login, registration, logout, token failure, stale results, account switches, role refresh, errors and disposal.
- Review the SDK completion and observer ordering, including logout during a claim refresh. The store permits sign-out without waiting for an existing role lookup. A generation change invalidates token results even when a user later signs back in.
- Production count is 145 additions in one file with no new dependencies. No scope or budget deviations.
- API tests passed 56 with one skip, web tests passed 34 with one skip, web build and git diff --check against 8e5ca83 passed. New files checked separately for trailing whitespace. No lint script. The store is not mounted yet. Real session restoration and browser evidence remain pending. No emulator or cloud operations in this increment.

## Increment 6a. Login and registration forms

Commit `156bd36` — `feat(authentication): add shared login and registration form`.

- `web/src/views/AuthView.vue` selects registration via a Boolean route prop. Includes native validation, labelled controls, password confirmation and focus, pending status, disabled controls and error announcements. Switching modes clears passwords and carries the redirect query only between the two fixed form paths.
- `web/src/auth-errors.js` maps actionable errors to safe messages and uses one fallback for account-specific failures.
- `web/test/AuthNavigation.test.js` mounts the form with a memory router, real Pinia store and mocked Firebase SDK. Four T5 cases cover invalid input, duplicate submission, recovery, confirmation, ordinary registration, switching forms and error disclosure.
- Review password clearing and return path handling. Production route registration and validation of the final redirect belong to 6b. The application entry point does not yet include these views.
- Production count is 139 additions in two files with no dependencies added. No scope or budget deviations.
- `npm --prefix api test` passed 56 with one skip and `npm --prefix web test` passed 38 with one skip. Web build and `git diff --check 8e5ca83` passed. Checked new files separately for trailing whitespace. No lint script. No emulator or cloud operations in this increment.

## Increment 6b. Navigation and session guards

Commit `d4c0e11` — `feat(authentication): guard catalog navigation and support sign-out`.

| File | Change |
| --- | --- |
| web/src/router.js | Register guest forms and access denial, protect catalog routes and validate internal return paths against named protected routes. |
| web/src/main.js | Share one explicit Pinia instance with the router. |
| web/src/App.vue | Observe session changes, hide unauthorized content, remount on account changes and display email and sign-out controls. |
| web/src/views/AccessDeniedView.vue | Explain the restriction and link home. |
| web/test/App.test.js | Check guest links and public theme behavior with mocked signed-out Auth. |
| web/test/ReadView.test.js | Supply a mocked reader for existing catalog regressions. |
| web/test/AuthNavigation.test.js | Test direct guest entry, return validation, logout and delayed or lost admin claims with a test-only admin route. |
| web/test/ReadIntegration.test.js | Both mounted harnesses verify guest redirection and real emulator registration, logout and login before browsing. Allow the exact loopback Auth origin alongside relative API calls. |

Review redirect validation and mounted access changes during claim refresh. The production admin page follows in 7b. Catalog endpoints remain public and emulator-only until 7a. No deployment. Production count is 96 additions and 10 deletions across four files. No new dependencies or budget deviations.

- API tests passed 56 with one skip. Web tests passed 41 with one skip. Web build passed. Scanned built JS for Admin SDK, Firestore endpoint and private credential markers with no matches. Diff hygiene passed against 8e5ca83 and the new view was checked separately. No lint script.
- Separate plan v2 emulators:exec runs for read-ui and seed browse passed with ports free before and after each. Real Auth and mounted Vue exercised ordinary browsing and relationship navigation. These jsdom runs do not establish browser reload persistence. No cloud operations.

## Increment 6c. Authenticated API request helper

Commit `de4cde7` — `feat(authentication): centralize authenticated API reads`.

- `web/src/api.js` builds allowlisted relative URLs from a resource and optional ID. It requests a fresh SDK token reference per call, confines Bearer headers to same-origin fetches, rejects redirects and returns controlled outcomes without retries. Review generation checks after token acquisition, fetch and JSON parsing.
- `web/test/Api.test.js` isolates 11 T5 helper cases using mocked token and fetch functions. Covers all seven destinations, ID encoding, invalid inputs, session failures, non-success HTTP responses, transport and parse errors, cancellation and account changes.
- Production count is 48 additions in one file with no new dependencies. Tests are grouped in a dedicated helper suite. Existing callers stay unchanged until 7a.
- API tests passed 56 with one skip. Web tests passed 52 with one skip. Web build, diff hygiene against 8e5ca83 and new-file whitespace checks passed. No lint script. A fresh read-ui emulators:exec run passed signed-in browsing and relationships using the existing caller. Ports were released. No cloud operations.

## Increment 7a. Atomic catalog authentication cutover

Commit `f485e35` — `feat(authentication): protect catalog reads and bind Vue requests to sessions`.

| File | Change |
| --- | --- |
| api/src/app.js | Share mandatory authentication between the admin and catalog routes. |
| api/src/read-router.js | Match only list and detail paths. Authenticate before decoding IDs, including malformed escapes. |
| api/src/read-records.js | Use the shared server Firestore service and teardown. Preserve projections and relationship checks. |
| web/src/useRead.js | Use apiGet and abort or discard superseded reads on route or session changes. |
| web/src/views/ReadView.vue | Display an actionable session error on 401. |
| api/test/read-router.test.js | Check guest rejection before storage, both roles, invalid IDs, startup isolation and existing read contracts. |
| api/test/request-logging.test.js | Verify a catalog 401 produces a sanitized log. |
| api/integration/auth-fixtures.js | Create isolated in-memory SDK clients, verify role and audience, and obtain user credentials without initializing server Admin. |
| api/integration/read-fixtures.js | Require cold server state and send a user token on concurrent first requests. |
| api/integration/read-api.js | Exercise guest, regular and admin access with real fixtures while retaining data validation. |
| api/integration/seed.js | Authenticate all HTTP reads during seed browsing. |
| api/integration/firestore-rules.js | Add real user and admin client denials plus Admin SDK success. Standalone Firestore-only runs explicitly skip real roles. |
| web/test/ReadIntegration.test.js | Check the actual session token on mounted Vue reads without printing credentials. |
| web/test/ReadView.test.js | Check headers, 401, account changes, logout and late responses. |

Review the non-capturing route match, session invalidation and emulator-only fixture checks. Added one production view line beyond the four estimated files so 401 displays the required session message. Total production changes are 27 additions and 34 deletions across five files. No new dependencies. The read-ui launcher already uses the migrated fixture and passes explicit record fields only.

- API tests passed 56 with one skip. Web tests passed 54 with one skip. Web build and diff hygiene against 8e5ca83 passed. Checked the new helper separately for whitespace. No lint script.
- All seven plan v2 emulators:exec runs exited zero, with port checks before and after each. read-api and read-ui passed, as did seed full (1,000 documents and duplicate-free rerun), recovery, browse, auth and firestore-rules (41 passing including the parent). Both real client roles were denied get, list, create, update and delete on root and nested fixtures. No cloud operations. Browser reload testing remains open.

## Increment 7b. Administrator verification

Commit `c12e6a2` — `feat(authentication): verify administrator access in Vue`.

- `web/src/views/AdminVerificationView.vue` checks the protected endpoint, requires a true response flag, displays controlled failures and aborts on unmount.
- `web/src/router.js` registers /admin with both authentication and administrator requirements.
- `web/src/App.vue` exposes the Admin link only with resolved administrator claims.
- `web/test/AuthNavigation.test.js` exercises the production route, including guest entry, failed server verification, pending claims and role loss.
- `web/test/ReadIntegration.test.js` remounts with new Pinia and router state, restores the existing SDK session, checks regular denial, grants and revokes through the emulator CLI, forces new tokens and checks server confirmation, removal of access and logout.

Review the difference between signed-in navigation and actual Express confirmation. The role tests never expose credential values. Production count is 43 additions in three files and no new dependencies. No budget deviations.

API tests passed 56 with one skip. Web tests passed 59 with one skip. Build and diff hygiene against 8e5ca83 passed. Checked new view whitespace separately. No lint script. Fresh read-ui and seed browse runs both passed with the real Auth and Firestore emulators.

### T8 browser evidence during development

With the plan v2 PowerShell environment, Node 22.18.0, Java 24 and Firebase CLI 14.14.0, ran `firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node $env:TEMP\gigtrack-auth-check-7b.cjs"`. The temporary Playwright script used installed Edge 159.0.4402.78 headless. It checked empty collections, ran `node scripts/seed.js` from api, listened with Express on 127.0.0.1:3000 and used Vite createServer, build and preview with strict loopback ports. This automated the plan's separate terminal procedure. The script is local and outside Git. For repeat verification use the manual commands in plan v2.

| Mode | Same-tab detail URL | Reload |
| --- | --- | --- |
| Dev | http://127.0.0.1:5173/artists/gigtrack-42-100-300-600-2026-12-24-artists-0 | Same signed-in email, exact URL and record, Bearer GET 200 |
| Preview | http://127.0.0.1:4173/artists/gigtrack-42-100-300-600-2026-12-24-artists-0 | Same signed-in email, exact URL and record, Bearer GET 200 |

Both runs started at /tickets as a guest, registered a disposable regular account, signed out and signed back in via the protected URL. Ticket to event to artist links worked. Checked 360px layout and dark theme, then desktop reload at 1280px. /admin denied the regular user. After returning to the detail and signing out, the saved URL and reload led to Login. Back displayed no account or record. No credentials recorded. Browser, Vite, API and test-owned emulators closed. Ports 3000, 4173, 5173, 4400, 4500, 8080, 9099 and 9150 were released. No cloud operations or cloud smoke tests.

## Review and testing handoff

Use the plan v2 disposable PowerShell settings and stop on occupied ports. For the final build, a scan of generated JavaScript found no Admin SDK, Firestore endpoint or private credential markers. There is no lint script. The default suites skip the offline seed deadline and mounted integration cases. Both were exercised separately during development.

Cloud setup remains unexecuted. Obtain explicit student authorization before any cloud action. For an approved project, prefer Spark where supported, enable Email/Password and check authorized domains. Use production-mode Firestore in the student-selected location with deny-all client rules. Match the public web app settings and backend project ID, remove emulator settings, select cloud mode explicitly on both sides and configure ADC only on the backend. Require HTTPS for deployment. Never seed cloud data. A cloud role change requires separate authorization for the exact project, UID and operation. CLI confirmation alone is insufficient.

After the student commits the task records, start task-code-review in a fresh independent session on a clean branch. Record the actual review verdict before Task Testing. Stop after testing, before GitOps and Documentation Updates.
