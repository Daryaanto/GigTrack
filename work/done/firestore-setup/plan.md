---
task: firestore-setup
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan: Firestore setup

## Summary

Keep one branch and one reviewed PR for both roadmap items (GIT-1).
Commit 3.a verifies a read-only Admin connection against a disposable local emulator.
Commit 3.b promotes the restrictive emulator fixtures to project configuration and verifies client denials under the same rules.
Run each commit's checks independently before proceeding. Keep developer instructions in this task artifact until Documentation Updates.

## Context

- `docs/ARCHITECTURE.md` keeps authorization in Express. Admin bypasses rules, so future API operations still require token and ownership checks (SEC-1).
- `api/src/app.js` serves constant health JSON. Keep startup, logging, routes, port validation and the entire web package independent of Firebase.
- `api/test/config.test.js` requires the existing port example to contain only PORT. Reuse its isolated subprocess pattern and Node's optional environment file support.
- `docs/KNOWN_ISSUES.md` records unverified Firebase integration. Local evidence covers emulator behavior only. No current debt entry applies.

## Files

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | `api/package.json` | modify both | Admin and check script in 3.a, client test dependencies and rules script in 3.b |
| 2 | `api/package-lock.json` | regenerate both | Reproduce each install |
| 3 | `.gitignore` | modify 3.a | Protect local settings, credentials and emulator logs |
| 4 | `api/.env.firestore.example` | create 3.a | Two safe local settings |
| 5 | `api/src/firestore.js` | create 3.a | Validate target and lazily open an Admin connection |
| 6 | `api/scripts/check-firestore.js` | create 3.a | Bound the read and cleanup, report status |
| 7 | `api/test/firestore.test.js` | create 3.a | Offline configuration and CLI failure tests |
| 8 | `api/fixtures/firebase.json` | create 3.a, move to `firebase.json` in 3.b | Start only loopback Firestore with explicit adjacent rules |
| 9 | `api/fixtures/firestore.rules` | create 3.a, move to `firestore.rules` in 3.b | Deny every direct operation from the first run |
| 10 | `api/integration/firestore-rules.js` | create 3.b | Explicit emulator suite outside default Node test discovery |

## Steps

### Step 1. Firestore connection (3.a)

#### Prepare the isolated target

1. Use Node 22.12+ in the 22.x series for both packages, Java 21+ and Firebase CLI 14.14.0. Check versions first. Node 22.11 on the default PATH falls below the web minimum. Select a compatible Node and expose the installed JDK on the session PATH.
2. Install `firebase-admin@13.6.0` with `npm --prefix api install --save-exact firebase-admin@13.6.0`. Keep optional Firestore packages installed. Review the lockfile and engine warnings.
3. Keep existing ignore patterns. Add an exact exception for `!api/.env.firestore.example` after the environment exclusions, ignore `*-firebase-adminsdk-*.json`, `application_default_credentials.json`, `credentials.json` and `*-debug.log*`. Document keeping all real credentials outside the repository.
4. Put only `GCLOUD_PROJECT=demo-gigtrack` and `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080` in the example. Copy once to ignored `api/.env.firestore` if absent. Shell values override file settings. Keep the port-only example intact.
5. In the fixture config set `firestore.rules` to the adjacent filename `firestore.rules`, bind `emulators.firestore` to 127.0.0.1 port 8080, disable the UI and retain single-project mode. Use only a fresh default database. Require both files before launch and treat missing-rule warnings as failures.

```text
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /{document=**} {
      allow read, write: if false;
    }
  }
}
```

#### Implement and verify the connection

1. Export a shared target guard and lazy `openFirestore()` in the API ES module (JS-1). Validate the actual process environment before SDK initialization in both verification paths. Reject any other value, including schemes, remote hosts and alternative ports. Never infer a live target or parse credential files.

```js
export function requireEmulator(env) {
  if (env.GCLOUD_PROJECT !== 'demo-gigtrack' ||
      env.FIRESTORE_EMULATOR_HOST !== '127.0.0.1:8080') {
    throw new Error('Expected the local GigTrack Firestore emulator')
  }
  return { projectId: env.GCLOUD_PROJECT, host: '127.0.0.1', port: 8080 }
}
```

2. After validation, initialize a named Admin app with explicit projectId, obtain `getFirestore(app)` and return the database plus an async close function using `deleteApp(app)`. Clean up on partial initialization failure. Use the SDK's emulator transport. No live mode, credential injection or startup import. Document the distinction between local emulation and cloud ADC/IAM.
3. Add `check:firestore` running `node --env-file-if-exists=.env.firestore scripts/check-firestore.js`. Start a 10-second CLI watchdog before opening. Perform exactly one `db.doc('connectionChecks/' + randomUUID()).get()` and require `snapshot.exists === false`. Never write or print data.
4. Await close in finally. Print a fixed success line only after cleanup. Map configuration, read and cleanup errors to fixed diagnostics and exit 1 without stacks or raw values (API-1, SEC-1). Keep the watchdog active through cleanup and force a nonzero process exit on expiry so retries cannot hang. Clear it on normal completion.
5. Run T1-T5 below against the fixture, then commit `Verify the local Firestore Admin connection`.

### Step 2. Firestore rules (3.b)

1. Move both fixture files together to the repository root, preserving the relative rules reference and removing the temporary copies. Keep the recursive deny as the only rule. Add no indexes, project aliases or deployment scripts.
2. Run `npm --prefix api install --save-dev --save-exact @firebase/rules-unit-testing@5.0.0 firebase@12.6.0`. Add `test:rules` running `node --env-file-if-exists=.env.firestore --test integration/firestore-rules.js`. Keep all client SDK code in that suite.
3. Require the same target before initializing a test environment with explicit projectId, host and port. Let the CLI load the root rules from disk. Avoid programmatically replacing them, which could conceal a broken config. Abort on initialization or fixture failure.
4. For each of `checks` and `checks/parent/children`, use a unique existing document and a separate absent ID. Create the existing document via `withSecurityRulesDisabled` only. Use anonymous and `authenticatedContext('test-user')` clients for all assertions. Require the exact denial code for each operation.

```js
const denied = operation => assert.rejects(operation, { code: 'permission-denied' })
await denied(() => getDocFromServer(existing))
await denied(() => getDocsFromServer(collectionRef))
await denied(() => setDoc(absent, { value: 1 }))
await denied(() => updateDoc(existing, { value: 2 }))
await denied(() => deleteDoc(existing))
```

5. Use fresh references per client. Remove only suite fixtures with rules disabled in finally and always await environment cleanup. Bound the suite with a 60-second process watchdog, including cleanup. Fail on timeouts, transport errors or unexpected success. Run T1-T7, then commit `Enforce and verify deny-all Firestore rules`.

## Interfaces and data

- Both npm commands run from the API package and exit zero only on success. No HTTP, persistent schema or frontend changes. The emulator process owns disposable data and stops after each run.
- Pin the versions above and verify peer compatibility at install. See [Admin emulator settings](https://firebase.google.com/docs/emulator-suite/connect_firestore) and [rules test contexts](https://firebase.google.com/docs/rules/unit-tests).

## Tests

| ID | File | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | `api/test/firestore.test.js` | Exact pair passes guard. Missing, blank, non-demo, malformed and non-loopback inputs fail before SDK use. Isolated CLI rejects invalid override over a valid file without leaking markers | R2, R3 | new |
| T2 | `api/scripts/check-firestore.js` | Stopped emulator returns nonzero within deadline plus startup allowance. Fresh emulator returns success for absent document. Inspect for read-only access | R1, R2 | new integration |
| T3 | `.gitignore`, example | Verify ignored local paths and tracked secret-free example. Inspect logs and staged changes for secrets | R3 | new manual |
| T4 | `api/test/{config,health,request-logging}.test.js` | Without Firebase settings, port behavior, HTTP 200 constant JSON, logging and 404 remain intact | R4 | existing |
| T5 | `web/test/App.test.js` | Routing, theme isolation and production build | R4 | existing |
| T6 | `api/integration/firestore-rules.js` | All 20 client operations return permission-denied. Stopped emulator fails. Verify assertion rejects a resolved promise and an unavailable error using local test doubles | R5, R6 | new integration and assertion checks |
| T7 | `api/scripts/check-firestore.js` | Repeat Admin check in the same emulator run as T6 | R6 | repeat integration |

Run from the root at each increment. Report offline tests, HTTP tests, web checks and emulator results separately (TEST-1). No lint command exists. Use review.

```sh
node --version
java -version
firebase --version
npm --prefix api ci
npm --prefix web ci
npm --prefix api test
npm --prefix web test
npm --prefix web run build
git check-ignore -v api/.env.firestore api/credentials.json api/demo-firebase-adminsdk-test.json api/application_default_credentials.json api/local-service-account.json
git check-ignore --no-index api/.env.firestore.example
```

Expect all local samples ignored and the final command to exit 1. With the example copied and port 8080 unused, run `npm --prefix api run check:firestore` and in 3.b `npm --prefix api run test:rules` separately. Both must fail within their bounds. Clear conflicting shell overrides before positive runs.

For 3.a require exit zero from the fixture run.

```sh
firebase emulators:exec --config api/fixtures/firebase.json --only firestore --project demo-gigtrack "npm --prefix api run check:firestore"
```

For 3.b require both checks to pass in one fresh run. The quoted command is executed by the CLI's child shell.

```sh
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "npm --prefix api run check:firestore && npm --prefix api run test:rules"
```

## Placeholders and tech debt

None. The fixture moves in 3.b within this task. Leave the roadmap and tasks 4.a, 5, 6 and 7.b unchanged.

## Size

- 3.a estimates 145 production/configuration lines in 8 files including the lockfile and fixtures, one runtime dependency (`firebase-admin`). One offline test file brings the total to 9 files.
- 3.b estimates 25 production/configuration lines in 4 files counting two moves, zero new runtime dependencies. One integration file brings the total to 5 files. Even counting both ends of each move gives 7 files.
- Both fit about 300 production lines, at most 10 production files and one runtime dependency per commit. Exclude generated lockfile lines. Recheck actual diffs before each commit.

## Risks

- Wrong target or leaked credentials could expose live storage. Require the exact demo pair, use explicit project selection and never run deploy, login or cloud checks.
- Missing Java, incompatible Node, blocked package or emulator downloads and occupied ports can prevent verification. Record the blocker and keep integration status unverified until rerun. Never substitute live storage.
- Admin success cannot establish client security or cloud IAM. Require exact client denials and a working Admin read together before review.
