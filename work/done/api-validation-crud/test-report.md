---
task: api-validation-crud
artifact: test-report
round: 1
tested_commit: 068fe14
verdict: pass
---

# Test report: api-validation-crud, round 1

## Environment

- Windows NT 10.0.26300, Node.js 22.18.0, npm 10.9.0. Review round 1 approved `52194d0`. The diff from that commit to tested HEAD excluding `work` was empty. `git diff --check main...HEAD` passed. No lint command is configured.
- Isolated copy of tracked inputs without local environment files or cloud credentials. Each integration run used disposable `demo-gigtrack` emulators with repository rules, Auth on 127.0.0.1:9099 and Firestore on 127.0.0.1:8080. Checked `requireEmulator` and `firebaseSettings` before persistence. T2 includes rejection of unsafe settings. T5 used synthetic settings and injected doubles only. No production Firebase data or identities were accessed or changed.

## Automated tests

- Offline clean installs via `node npm-cli.js --prefix <package> ci --offline --no-audit --no-fund` added 306 API and 220 web packages. Transitive deprecation warnings did not block installation.
- `npm --prefix api test` first returned 79 passed, 2 failed and 1 skipped. Two existing config tests timed out while spawning Node (port parsing and absent environment file). An unchanged full rerun passed 81, failed 0 and skipped only T12.
- With port 8080 free and `GIGTRACK_SEED_OFFLINE=1`, `node --test --test-name-pattern=T12 api/test/seed.test.js` passed 1, failed 0 and skipped 0.
- Vitest in `web` passed 59, failed 0 and skipped the single live read check. `npm --prefix web run build` succeeded. The live check passed separately in read-ui and again within seed browse.
- Fresh `firebase emulators:exec --only auth,firestore --project demo-gigtrack` runs executed `node api/integration/<suite>.js` with the indicated seed scenario where applicable. Node runner counts include parent tests. All reported zero failures and skips. The auth and smoke scripts use assertions or process exit status without runner totals.
  - write-records 10 passed, write-api 4 passed, firestore-rules 41 passed (40 denials plus parent), read-api 1 passed, read-ui 1 Vitest check passed.
  - seed full, recovery and browse each passed 1 outer test. The scenarios cover deterministic default generation and reruns, conflicts, interrupted writes, concurrent insertion and protected browsing.
  - auth passed token verification, role grant and removal, token refresh and admin endpoint checks. `node api/scripts/check-firestore.js` confirmed a local Admin read.
- All 11 isolated invocations including exploration exited 0. Emulators stopped, disposable state was discarded and ports were released.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 | yes, `api/test/catalog-validation.test.js` | Pass, 11 validation cases including UTF-8 IDs, dates, merged field rules, lineups and prices |
| T2 | yes, `api/integration/write-records.js` | Pass, 10 including the parent, unsafe configuration, invalid merged state, both deletion restrictions and five races |
| T3 | yes, `api/test/write-router.test.js` | Pass, 10 covering all nine mutations and sanitized errors. Expired tokens and storage faults used doubles |
| T4 | yes, `api/integration/write-api.js` | Pass, 4 including the parent and seed, manual and API origins using emulator identities |
| T5 | yes, `api/test/seed-cloud.test.js` | Pass, 4 offline tests covering confirmation, dry run, preflight, batches, conflicts, recovery and cleanup |
| T6 | yes, backend suite, auth, firestore-rules, read-api, read-ui, seed, web tests and build | Pass, including separately executed conditional checks |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Invalid JSON, IDs, body shape, missing, immutable and unexpected fields, empty PATCH rejected without changes | T1, T3, T4, E2 | pass |
| R2 Validate types, blank strings, dates, event types and finite positive prices on create and merged update | T1–T4, E3–E4 | pass |
| R3 Reject bad, missing or duplicate links and inconsistent lineups. Accept festivals beyond the seed limit | T1, T2, E3–E4 | pass |
| R4 Authenticate and require strict boolean admin before parsing all writes, irrespective of origin or spoofed claims | T3, T4, T6, E1–E2 | pass |
| R5 Each POST returns 201 and a generated ID. PATCH returns 200 with stable ID and omitted fields preserved. Detail GET matches | T4, E3, E5 | pass |
| R6 Explain 409 restrictions, delete independently with empty 204, then return 404 | T2, T4, E3–E5 | pass |
| R7 Concurrent create or reassignment versus parent deletion at both levels and same-ticket update versus deletion preserve graph and unrelated rows | T2, T4 | pass |
| R8 Missing update/delete targets return 404. Unexpected storage errors return sanitized 500 in a single error field | T3, T4 | pass |
| R9 Both roles retain six GET routes, health, role checks, rules, frontend and emulator seed compatibility | T4, T6, E1–E5 | pass |
| R10 Deterministic validated seed, cloud-only guard, confirmed create-only writes, safe rerun and unrelated data preservation, sanitized errors and closure | T5 | pass |
| R11 Isolated emulator targets, credentials rejected and no real cloud seed operations | T2, T5, T6, E1–E5 and environment checks | pass |

## Exploratory checks

A temporary Node script used HTTP against the Express app on a dynamically assigned loopback port and fresh emulator accounts. Each error response was checked for a single nonempty error field.

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Request public health, submit anonymous malformed JSON, then DELETE a malformed path with an invalid bearer token | Health available, authentication first | 200 JSON `{"ok":true}`, 401, 401 | pass |
| E2 | Verify both roles, spoof admin in header and body, submit malformed JSON and a bad escape as admin | Only admin verified, no invalid writes | 403 and 200 with admin true, spoof 403, malformed inputs 400, artists empty | pass |
| E3 | Create five artists with Unicode names and a leap-day festival. Try invalid leap day, type-only concert conversion, duplicate and absent artists, then delete a participant | User sees exact festival, bad edits leave it intact and deletion explains dependency | 201 creates, matching GET before and after four 400s, 409 naming event | pass |
| E4 | Create a 0.01 ticket. Try price `1e999`, missing event, DELETE with JSON and parent deletion | Reject all mutations and retain original ticket | 201, three 400s, unchanged user GET, 409 naming ticket | pass |
| E5 | Convert to concert with one artist in one PATCH, remove released artists, ticket, event and final artist | Preserve omitted fields, no cascades or leftovers | 200 matched merged object, seven empty 204s with subsequent 404s, three empty lists | pass |

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| None outstanding | | | |

## Known issues to record

| Description | Severity |
| --- | --- |
| Two initial configuration child-process timeouts cleared on unchanged rerun. Monitor on slower Windows runs. | Low |
| Existing `TD-api-validation-crud-1` tracks cloud mode rejecting inherited `FIREBASE_EMULATORS_PATH`. The validator remains unchanged. | Low |

## Decision

Pass. Stop for student verification before GitOps. Emulator races establish the observed outcomes only. They do not measure production contention, IAM or direct administrative edits. The real cloud seed was deliberately excluded.
