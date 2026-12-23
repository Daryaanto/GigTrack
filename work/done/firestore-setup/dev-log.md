---
task: firestore-setup
artifact: dev-log
plan_version: 1
round: 1
status: done
---

# Development log: firestore-setup

## Increment 1. Firestore connection (3.a)

- Commit `729bed5` Verify the local Firestore Admin connection
- `.gitignore` excludes local credentials and emulator logs and allows the demo example.
- `api/.env.firestore.example` specifies the loopback host and disposable project.
- `api/package.json` pins firebase-admin 13.6.0 and adds the standalone check.
- `api/package-lock.json` locks the SDK and its optional Firestore client 7.11.6.
- `api/src/firestore.js` validates the target, opens a named app and handles partial initialization failures.
- `api/scripts/check-firestore.js` reads one randomly named absent document and waits for cleanup under a ten-second watchdog.
- `api/test/firestore.test.js` checks the example, invalid targets and isolated CLI overrides.
- `api/fixtures/firebase.json` selects loopback Firestore and adjacent rules with the UI disabled.
- `api/fixtures/firestore.rules` denies direct reads and writes recursively.
- Review focus includes the exact target check before initialization, read-only access, fixed diagnostics and cleanup.
- The initial install used `--before=2026-03-01` because @firebase/util 1.15.4 requires Node 24.12 or later. This keeps Node 22 compatibility. Clean installs use the lockfile without a cutoff.
- The increment added 81 production lines across eight files including the lockfile, excluding generated lines. One runtime dependency and one additional test file.

## Increment 2. Firestore rules (3.b)

- Commit `5cea6d8` Enforce and verify deny-all Firestore rules
- `firebase.json` moved unchanged from `api/fixtures/` and still loads the adjacent rules on the loopback emulator.
- `firestore.rules` moved unchanged from `api/fixtures/` with the recursive denial intact.
- `api/package.json` adds `test:rules`, @firebase/rules-unit-testing 5.0.0 and firebase 12.6.0 as development dependencies.
- `api/package-lock.json` resolves one compatible Firebase client for both packages and retains the Admin Firestore client.
- `api/integration/firestore-rules.js` checks get, list, create, update and delete for anonymous and signed-in clients at two depths. A 60-second watchdog covers setup through cleanup.
- Following the critique, cleanup removes both generated IDs per collection, including the target of an unexpectedly allowed create. Only fixture setup and cleanup bypass rules.
- Review focus includes the actual rules loaded by the CLI, server reads, exact denial codes, and cleanup even on assertion failure.
- The dependency install used the same `--before=2026-03-01` cutoff for Node 22 compatibility. No other plan deviations.
- Six production additions and one deletion across four files including two unchanged moves and the lockfile, excluding generated lines. No new runtime dependencies. The separate integration suite adds 65 lines.

## Commands for 3.a

| Command | Result |
| --- | --- |
| 3.a · `npm --prefix api ci` and `npm --prefix web ci` | Both passed. Deprecation warnings for uuid and whatwg-encoding. |
| T1, T4 · `npm --prefix api test` | 13 offline tests and 2 HTTP tests passed, including health, logging and 404 behavior. |
| T2 · `npm --prefix api run check:firestore` with emulator stopped | Expected exit 1 after 10.91 s including startup. Fixed timeout diagnostic. |
| T2 · `firebase emulators:exec --config api/fixtures/firebase.json --only firestore --project demo-gigtrack "npm --prefix api run check:firestore"` | Emulator 1.19.8 passed the missing-document read with exit 0 and shut down. Elevated run required for Java security configuration access. |
| T3 · `git check-ignore` and diff review | Local settings, credential samples and logs ignored. Example tracked with only two demo settings. |
| T5 · `npm --prefix web test` and `npm --prefix web run build` | 6 passed, production build passed. |
| Lint | No configured command. |

## Commands for 3.b

| Command | Result |
| --- | --- |
| `npm --prefix api ci` and `npm --prefix web ci` | Both passed without a cutoff. `npm ls` confirmed peer resolution and Firestore 7.11.6. |
| T1, T4 · `npm --prefix api test` | 13 offline and 2 HTTP tests passed after installation. An earlier run overlapped dependency installation and could not load firebase-admin. |
| T2 · `npm --prefix api run check:firestore` with emulator stopped | Expected exit 1 after 10.92 s with fixed timeout diagnostic. |
| T3 · `git check-ignore` and `git diff --check` | Ignore checks and whitespace checks passed. Both moved files matched their previous contents. |
| T5 · `npm --prefix web test` and `npm --prefix web run build` | 6 passed, production build passed. |
| T6 · Local assertion doubles and invalid project override | Only permission-denied passed. A resolved promise and unavailable error failed the assertion. The suite rejected the unsafe target without logging its value. |
| T6 · `npm --prefix api run test:rules` with emulator stopped | Expected timeout and exit 1 after about 60.8 s. |
| T6, T7 · `firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "npm --prefix api run check:firestore && npm --prefix api run test:rules"` | Elevated emulator 1.19.8 run passed the Admin read and all 20 permission-denied assertions (21/21 including the parent). Exit 0 and clean shutdown. |
| Lint | No configured command. |

## Notes for testing

Verified with Node 22.24.0, Java 24 and Firebase CLI 14.14.0. Run the combined 3.b command from the repository root with port 8080 free. The earlier 3.a fixture paths apply only to that commit. Emulator results do not establish cloud IAM permissions.

Copy `api/.env.firestore.example` to `api/.env.firestore` once if absent. Shell values override the file. Keep all real credentials outside the repository. The demo emulator requires no credentials. Cloud deployments would require Application Default Credentials and IAM. Admin bypasses rules, so API operations must enforce authorization.
