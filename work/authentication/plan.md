---
task: authentication
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan — Task 6 authentication and role-based access control

## Summary

Add Firebase email/password authentication to Vue and verify Firebase ID tokens in Express. Both authenticated roles can browse all catalog records. Demonstrate administrator authorization through a single read-only page and endpoint. Provide an operator CLI to update the administrator claim. Preserve API-only Firestore access and emulator-only seeding.

## Context

- The confirmed scope at commit 8e5ca83 supersedes the planned owner-scoped catalog in docs/ARCHITECTURE.md. Keep the scope as the architectural decision record until Documentation Updates.
- api/src/app.js owns the public health endpoint and mounts the catalog router. The logger captures method, query-free path, status and duration. Keep the logger independent of identity and credentials.
- api/src/firestore.js currently opens an emulator-only Admin app. api/src/read-records.js caches a connection. The seed CLI and Firestore smoke check depend on the emulator-only interface.
- Vue uses a router factory, per-app Pinia and a centralized useRead composable. Preserve relative API requests, the Vite dev and preview proxies, record validation and relationship navigation.
- Use API-1 for controlled errors, JS-1 for module style, SEC-1 for server verification, DATA-1 for relationship preservation, TEST-1 for distinct mocked and integrated evidence, and GIT-1 for manual, reviewed history.
- The official assignment Stage 6 maps to R2 and R4 for middleware and R6–R8 for UI and guards. Its API-only Firestore and credential requirements map to R1, R3, R9, R10 and R12. R5 and R11 demonstrate the chosen RBAC policy. R13 documents the workflow and live demonstration. Future write protection is a Task 7 obligation.

## Production files and increment estimates

Counts are additions plus deletions. Tests and task artifacts are listed separately. Every increment gets its own manual commit.

| Increment | Production paths and purpose | Estimated changed lines | Files | New runtime dependencies |
| --- | --- | ---: | ---: | --- |
| 1. Firebase environment | api/src/firebase-admin.js validates settings and holds shared app lifecycle; api/src/read-records.js uses shared Admin Firestore; api/src/config.js and api/src/server.js validate startup without opening Firebase; api/.env.example documents backend settings; firebase.json adds Auth emulator | 175 | 6 | 0 |
| 2. API authentication | api/src/authentication.js parses and verifies Bearer credentials; api/src/app.js wires mandatory authentication into catalog routes; api/src/read-router.js accepts explicit route middleware | 115 | 3 | 0 |
| 3. Admin authorization | api/src/authorization.js checks the verified admin boolean; api/src/app.js adds the verification endpoint; api/scripts/admin-role.js implements the trusted command | 155 | 3 | 0 |
| 4a. Web SDK dependency | web/package.json and web/package-lock.json pin firebase 12.6.0, matching the API's existing test SDK | About 1,150 generated lockfile lines plus manifest edit, provisional exception | 2 | 1 |
| 4b. Browser initialization | web/src/firebase-auth.js validates settings and initializes the app/Auth once; web/.env.example documents public values; .gitignore exempts the example only if needed | 100 | 3 max | 0 |
| 5. Pinia session and role | web/src/stores/auth.js wraps the Firebase session, operations, role state and invalidation | 185 | 1 | 0 |
| 6a. Forms | web/src/views/AuthView.vue supplies shared login and registration form; web/src/auth-errors.js maps common Firebase codes | 165 | 2 | 0 |
| 6b. Navigation | web/src/router.js adds route metadata, guards and safe return validation; web/src/main.js wires explicit per-app Pinia; web/src/App.vue adds role-aware navigation and sign-out; web/src/views/AccessDeniedView.vue gives a safe exit | 205 | 4 | 0 |
| 7a. Catalog API integration | web/src/api.js centralizes token-bound fixed relative requests; web/src/useRead.js preserves parsing, cancellation and auth invalidation | 135 | 2 | 0 |
| 7b. Admin demonstration | web/src/views/AdminVerificationView.vue calls the protected endpoint; web/src/router.js registers /admin; web/src/App.vue links to it for admins | 105 | 3 | 0 |

The existing API lockfile has 87 Firebase package entries and about 1,130 serialized lines for the dependency closure, counting top-level dependencies. This is an estimate, since web resolution and npm metadata can differ. The official firebase package is one runtime dependency even though npm records its transitive packages. Keep its manifest and complete generated lockfile atomic. Do not mix in version or formatting churn. Independent critique must assess the explicit generated-lockfile exception, and the student must authorize it before development. During installation record actual changed lines and check existing resolved versions. Reopen review if the exception cannot cover the resulting diff. All other increments fit the planning budget and are checked again before each commit.

## Implementation steps

### 1. Configuration and Firebase lifecycle

- Introduce FIREBASE_MODE (emulator or cloud), FIREBASE_PROJECT_ID and existing SDK emulator host variables. Emulator mode requires demo-gigtrack, FIREBASE_AUTH_EMULATOR_HOST=127.0.0.1:9099 and FIRESTORE_EMULATOR_HOST=127.0.0.1:8080. Keep GCLOUD_PROJECT=demo-gigtrack for existing seed and rule tools and reject conflicting project aliases. Reject cloud credentials in emulator mode and emulator variables in cloud mode, including empty values. Cloud uses explicit real project ID and applicationDefault(). Reject demo project IDs in cloud mode. Never infer mode from absent settings.
- Validate the normal server and dev preflight independently of storage connectivity. Preserve PORT and health-only application imports for tests. Initialize the named server Admin app lazily and use it for both Auth and Firestore. Provide coordinated teardown for owned integration resources. Preserve the existing openFirestore() emulator-only interface and its callers. Add Auth to firebase.json while keeping rules unchanged.

### 2. Authentication and catalog reads

- Provide a verifier-injected middleware factory for tests. Production uses Firebase Admin verifyIdToken against the configured project, without per-request revocation checks. Parse exactly one Bearer credential, reject duplicates and malformed values, attach only verified uid and strict boolean admin, and handle known token errors with generic 401 and unexpected infrastructure failures with controlled 503. Set WWW-Authenticate on 401. Keep health public.
- Bind middleware to matched catalog routes and keep existing record handling after verification. Make dependency injection explicit in tests and ensure normal app wiring always supplies real verification. Add authentication credentials to existing live fixture requests in this increment, or run those fixtures through newly authenticated test support before claiming their regression checks passed.

### 3. Administrator authorization and operator CLI

- Run requireAdmin after authentication. Only req.auth.admin === true passes. GET /api/auth/admin returns a small JSON confirmation. An authenticated regular user gets 403, and missing or invalid identity gets 401 from authentication.
- CLI form is node --env-file-if-exists=api/.env api/scripts/admin-role.js grant|revoke --uid UID --project PROJECT. Validate flags before lookup and require exact configured project match. Cloud additionally requires a deliberate cloud confirmation argument bound to the project, an authorized target, and ADC. Read the existing user and update only the admin key of a copied custom claims map. Close only the CLI-owned app and emit a controlled result without raw SDK exceptions. Serialize concurrent role changes operationally for the same UID because Firebase replaces the claims object.

### 4–5. SDK initialization and Pinia

- Install the pinned official firebase package as the isolated dependency increment. Import only firebase/app and firebase/auth in application code. Use VITE_FIREBASE_MODE, VITE_FIREBASE_PROJECT_ID and VITE_FIREBASE_API_KEY. Document VITE_FIREBASE_AUTH_DOMAIN and VITE_FIREBASE_APP_ID for cloud and VITE_FIREBASE_AUTH_EMULATOR_URL for emulator. Emulator requires the demo project, a documented dummy API key and exact loopback URL. Cloud requires matching public web config for the approved project and rejects emulator settings.
- Initialize Auth synchronously with browserSessionPersistence selected, then connect the emulator before starting any Auth operation. Reuse an existing initialized instance safely. Unit-test invalid config and single initialization. Document that web config is public and the operator must verify its project against the backend project.
- Observe onIdTokenChanged once per store lifetime and resolve initial identity and claims before guard decisions. Track a session generation for UID changes and logout, and a separate observer sequence to ignore stale async claims. Clear administrator permissions if claim resolution fails. Expose pending and controlled errors, token retrieval, Firebase signup/sign-in/sign-out, and explicit error clearing. Guard duplicate operations in the store and form. Unsubscribe on store disposal. Never persist credentials outside Firebase.

### 6–7. Forms, navigation and protected requests

- Use one accessible form for /login and /register with route-specific labels, appropriate autocomplete, required email and password, password confirmation on registration, safe errors and progress. Translate password, network and rate limit failures without exposing account-existence details. Hide protected links when signed out and show the signed-in email and sign-out action.
- Wait for identity on protected and guest-only routes and require resolved administrator claims on /admin. Direct guests to Login and regular users denied on /admin to /access-denied. Only accept return destinations that resolve to known internal protected route names, with no protocol-relative, backslash, guest-only or external destination. Watch identity and claim changes while a protected page is already mounted and remove access immediately when its requirements fail.
- Centralize Bearer requests using fixed resource and administrator paths. Reject external and unexpected paths and disable fetch redirects. On 401 surface a controlled session error without retry. Abort superseded reads and compare the captured session generation before assigning parsed results. Reuse existing view loading, missing and error states. The /admin page shows the Express authorization result only.

## Test and evidence plan

| ID | Files and evidence | Requirements |
| --- | --- | --- |
| T1 | New api/test/firebase-admin.test.js plus existing config, firestore and seed tests. Validate strict modes, reuse, port and disconnected health. In a separate process verify a locally issued emulator token is rejected by the cloud verifier using the emulator project mismatch or deterministic SDK rejection before network access. No real cloud requests. | R1, R10, R12 |
| T2 | New api/test/authentication.test.js and extended api/test/read-router.test.js and request-logging.test.js. Cover all auth failures, response/log sanitization, middleware identity, both roles, catalog contracts and 404s, public health, spoofing and admin 403. Unit verifier doubles are identified as such. | R2–R4 |
| T3 | New api/test/admin-role.test.js for arguments, mismatches and safe failures. Real role grant/revoke and unrelated claim preservation run through the operator CLI in emulator integration. | R5, R11 |
| T4 | New web/test/FirebaseAuth.test.js and web/test/AuthStore.test.js. Mock SDK initialization, one listener, initialization ordering, operations, token failures, stale observer callbacks, role changes and session generation. | R1, R6, R7, R12 |
| T5 | New web/test/AuthNavigation.test.js and extended App.test.js and ReadView.test.js. Cover forms, duplicate submission, guarded routes, unsafe redirects, admin denial, 401 and stale response handling, theme and relationship regressions. Use mocked SDK and controlled async responses. | R6–R9 |
| T6 | New api/integration/auth.js and real Auth helper api/integration/auth-fixtures.js. Adapt read-fixtures.js, read-api.js, read-ui.js, seed.js and web/test/ReadIntegration.test.js to supply real emulator identity and preserve prior assertions. Exercise default 1,000-document seed and rerun, cold catalog reads, both roles, CLI grant/revoke, old tokens, fresh tokens, logout and no token requests. | R2–R5, R7, R9–R11 |
| T7 | Extend api/integration/firestore-rules.js with real user/admin client access cases through the test-only Firebase SDK. Preserve existing exact denial checks, nested fixtures and Admin success checks. Auth emulator-issued tokens are used for new role cases. | R10, R11 |
| T8 | Extend the mounted Vue integration harness with real signup/login, fresh mount session restoration, direct guarded navigation, admin refresh and logout. Run the existing dev and preview proxy browser checks and verify responsive, themed auth views. If browser-based refresh cannot be exercised, report the exact coverage and gap. | R6–R9, R11–R13 |
| T9 | Test report and development records capture clean installs, build, diff/bundle review, assigned ports, approved cloud setup, independent verdicts, actual commit sizes and manual commands. Cloud smoke requires separate authorized project and account. Record unexecuted cloud checks as such. | R12, R13 |

Use npm.cmd on Windows where PowerShell blocks npm.ps1. Verify a supported Node version, npm, Java and Firebase CLI before running suites. Baseline commands are npm.cmd --prefix api ci, npm.cmd --prefix web ci, npm.cmd --prefix api test, npm.cmd --prefix web test and npm.cmd --prefix web run build. In testing, use disposable firebase emulators:exec with --only auth,firestore --project demo-gigtrack and run the test harness against loopback. Check ports and test isolation before seeding, run no resets against development processes, and tear down test-owned resources only. Verify diff hygiene using git diff --check against the confirmed scope commit. No lint script exists.

## Follow-ups and risks

- No write placeholders or role-management UI. In the development tech-debt artifact track verification of administrator-only writes for Task 7 and corresponding controls for Task 8.
- Stale admin tokens retain their issued authority until expiry under the approved policy. Record that sign-out ends the browser session without revoking an issued token. Operators can demonstrate claim changes through a forced refresh in the harness or a fresh login.
- During implementation, preserve clean installation and security boundaries at every checkpoint. The API protection increment intentionally changes access before the Vue integration is complete. End-to-end behavior is restored through the catalog API wiring.
- Preserve local and cloud separation. Report cloud configuration and actual cloud verification independently. Defer formal README, architecture and roadmap updates to the authorized final phase.
