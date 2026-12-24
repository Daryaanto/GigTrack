---
task: seed-data
artifact: dev-log
plan_version: 1
round: 1
status: done
---

# Development log: seed-data

## Increment 1: configuration, generation and validation (steps 1–2, R2–R6)

- Commit: `322b4a6686eb08cccb2fa5ddea03b56823b6a547` Generate reproducible GigTrack test data with Faker and validate entity relationships
- `api/package.json` pins development-only Faker 9.9.0 (+1).
- `api/package-lock.json` records it in both v2 sections (+24).
- `api/scripts/seed-data.js` parses strict pairs, generates linked rows and checks paths, shapes and references offline (+131).
- `api/test/seed-data.test.js` covers T1 defaults and count limits, T2 invalid inputs, T3 reproducibility and UTC limits, and T4 independent field and mutation checks (+182).
- Budget: 156 production additions, no deletions, three production files and zero runtime dependencies. Verified by inspecting the student commit.
- Review focus: expected IDs per position imply uniqueness. A fresh seeded generator and integer UTC day offsets avoid ambient time and locale. Count and date changes create separate paths.
- Decision and plan adjustment: followed the approved critique suggestion to cap offsets at available days and reverse only at absolute endpoints. This preserves both date directions one day inside either boundary. No scope change.

## Increment 2: guarded CLI, preflight, writes and evidence (steps 3–5, R1, R3, R7–R14)

- Commit: `5c84f21dae3c366af7c7ed4073ed0630854ebe88` Seed the local Firestore emulator with safe batch writes and resumable conflict handling
- `api/package.json` adds the explicit seed command (+1). Startup and the lockfile are unchanged.
- `api/scripts/seed.js` parses arguments, generates offline and emits one synchronous JSON summary, including recovery advice for uncertain outcomes (+28).
- `api/scripts/seed-store.js` validates before opening Admin, enforces the existing target guard, bounds each operation, compares all intended paths and creates missing rows in parent order (+110).
- `api/test/seed.test.js` covers T5 rejected settings, arguments and data, T6 batching and preflight, T7 races, interrupted or unacknowledged writes, cleanup and timeouts, and T12 real CLI failure with no listener (+230).
- `api/integration/seed.js` covers T8–T11 in independent full, recovery and browse scenarios (+211).
- Budget: 139 production additions, no deletions, three production files and no new dependencies. Tests add 441 lines. Verified by inspecting the student commit.
- Review focus: compare full bodies by path regardless of read order, including extra keys and lineup order. Only acknowledged commits advance counters. Create preconditions protect concurrent inserts. An uncertain commit requires an identical rerun. There is no cross-batch transaction or protection from concurrent parent edits.
- Decisions: preflight costs extra reads but detects late conflicts before issuing any write. The 10-second watchdog resets per operation. The CLI exits synchronously on expiry to bound SDK retries. Ordinary errors await cleanup. The small browse dataset fits the child environment and reuses the existing mounted test.
- Plan adjustment: Admin opens lazily. With zero requested documents a bounded read of `connectionChecks/seed` verifies reachability without creating a batch. Both online and offline tests cover this case.

## Commands

| Command | Result |
| --- | --- |
| I1 `npm --prefix api ci --no-audit --no-fund` | 306 packages installed after setting missing ComSpec for npm postinstall scripts |
| I1 `npm --prefix api test` | First run 18 passed and one syntax failure in the new test file. Fixed the closing parenthesis and reran, 31 passed including 13 new cases |
| I1 `npm --prefix web ci --no-audit --no-fund` | 135 packages installed |
| I1 `npm exec -- vitest run` from web | 21 passed, one gated integration skipped |
| I1 `npm --prefix web run build` | Passed |
| I2 repeated both clean installs above (T13) | Passed, 306 API and 135 web packages |
| I2 `npm --prefix api test` | 39 passed, one gated offline case skipped |
| I2 `npm exec -- vitest run` from web and `npm --prefix web run build` | 21 passed, one gated integration skipped, production build passed |
| I2 `node --test api/test/seed.test.js` with `GIGTRACK_SEED_OFFLINE=1` | 9 passed. Default and all-zero CLI calls each failed safely within the 20-second child limit with zero confirmed writes |
| T13 emulator: `npm --prefix api run check:firestore && npm --prefix api run test:rules && node --test api/integration/read-api.js && node api/integration/read-ui.js` | Admin read succeeded, 21 rules tests, one HTTP test and one mounted Vue test passed |
| T8–T9 emulator: `node api/integration/seed.js full` | Empty run wrote nothing. Default created 100/300/500/100 in order. All 1,000 bodies matched. Repeat skipped all with unchanged timestamps. Alternate date preserved originals and sentinel. Conflict and invalid arguments left storage unchanged |
| T10 emulator: `node api/integration/seed.js recovery` | Verified 900 persisted after interruption, 100 created on retry and zero on repeat. Concurrent insert survived the failed batch |
| T11 emulator: `node api/integration/seed.js browse` | Verified 4/8/16 records, 31 HTTP list and detail responses, and one mounted Vue navigation test with no skips |
| T14 `git --no-optional-locks show --numstat` for both commits, status and `diff --check bb9e165` | Intended paths and budgets verified. No whitespace errors, credentials, local settings, rule, frontend or startup changes |
| Lint | No configured command. Manual review and whitespace checks |

## Notes for testing

Used temporary Node 22.18.0 and npm 10.9.3 via npm-cli.js. Existing uuid and whatwg-encoding deprecation warnings remain.

Used Firebase CLI 14.14.0 with local Java 24. Each emulator row used a separate `firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack` session. Temporary directories contained unchanged copies of firebase.json and firestore.rules to keep emulator logs outside the repository. Commands ran from the repository root. No imports, exports or resets. Verified port 8080 free before and after the sessions.

The first browse harness expected JSON on stdout. Vitest wrote a report to disk showing one passing test, so parsing failed. Removed that generated report and verified the normal console summary and exit code instead. Reran the API suite, explicit offline checks and all three seed scenarios successfully after this correction and the empty-run probe.

The student confirmed scope v2. The independent round 1 critique recorded at `d1f0559` approved plan v1. This log records development evidence only. Independent code review and task testing follow separately.
