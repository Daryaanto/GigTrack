---
task: seed-data
artifact: plan
version: 1
scope_version: 2
answers_critique_round: 0
---

# Plan: Reproducible GigTrack test data

## Summary

Add an explicit API-side ES module that populates only the local Firestore emulator.
Build and validate the entire fictional dataset offline, then compare every intended path before creating missing documents.
Verify storage independently and browse generated relationships through the existing Express and Vue applications.

## Context

- [Individual assignment](https://mihai-gheorghe.gitbook.io/tic/evaluation/individual-assignment), stage 5 and modeling example. Increment 1 adapts configurable Faker generation and parent-first relationships (T1-T4). Increment 2 reuses Admin, batches writes and reports totals (T5-T12). Security, API-only browser access and workflow evidence span T5-T14.
- [Confirmed scope v2](scope.md) at bb9e165 and docs/ARCHITECTURE.md preserve the Task 4 shapes. Current views show IDs and the record's own fields. Embedding snapshots would add synchronization work. The existing API pays for batched relationship checks.
- api/src/read-records.js exports isValidId, getConnection and closeConnection. Its private projection accepts some values unsuitable for generation. Keep stricter seed validation local. api/src/firestore.js already guards the target and owns Admin lifecycle.
- api/scripts/check-firestore.js demonstrates a bounded standalone check. api/integration/read-fixtures.js requires empty collections and supplies its own records, so keep that regression separate. Reuse the Vitest invocation from api/integration/read-ui.js with generated expectations.
- docs/TECH_DEBT.md and docs/KNOWN_ISSUES.md flag whitespace IDs, toolchain warnings and an intermittent API failure. Use readable ASCII IDs, Node 22.18+ within 22.x and npm 9+, and retain failing output even after a successful retry.

## Files

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | api/package.json | modify | I1 pin Faker for development, I2 add seed script |
| 2 | api/package-lock.json | modify | I1 lock exact dependency and integrity |
| 3 | api/scripts/seed-data.js | create | I1 parse, generate and validate offline |
| 4 | api/test/seed-data.test.js | create | I1 deterministic data and negative tests |
| 5 | api/scripts/seed.js | create | I2 executable, guard, deadline, reporting and exit |
| 6 | api/scripts/seed-store.js | create | I2 injectable orchestration, preflight and ordered writes |
| 7 | api/test/seed.test.js | create | I2 process checks and controlled storage failures |
| 8 | api/integration/seed.js | create | I2 isolated node:test scenarios for actual writes, HTTP and mounted Vue |

## Steps

### Step 1. I1 configuration (R2-R4)

Run `npm --prefix api install --save-dev --save-exact @faker-js/faker@9.9.0`. Inspect lock changes for unrelated churn. Use ES modules, const and descriptive names (JS-1).
Export parseOptions(argv). Consume exact flag/value pairs against a fixed allowlist, track seen flags, reject leftovers, duplicates and missing values. Check decimal digits before Number conversion and enforce bounds. Normalize equivalent numeric inputs before building IDs. Reject events without artists and tickets without events. Allow all zero, artists alone and zero tickets.
Validate the reference and generated dates by strict format and UTC round trip, including leap years.

```js
function calendarDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(value + 'T00:00:00Z')
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value
}
```

### Step 2. I1 generation and validation (R2-R6)

Export generateData(options). Create a fresh English Faker instance and seed it on every call. Build arrays of { id, ...fields } in artists, events, tickets order. Use a fixed prefix, normalized seed, all three counts in order, effective date, collection and zero-based index separated by hyphens. Never use wall time, locale formatting or random document paths.
Combine Faker adjectives and nouns with an ordinal for distinct stage names. Rotate lead artists by event index. Make every third event a festival when two or more artists exist, adding one or two consecutive distinct artists modulo the count. Otherwise generate concerts. Include the lead's exact name and a numbered fictional show title. Combine generated cities and venue names.
Alternate signed Faker offsets of 1-365 whole UTC days from the reference, reversing direction if the result leaves four-digit years. Cycle tickets over events and draw integer cents according to type (concert 1500-9000, festival 9500-25000), then divide by 100.
Export validateData(options, rows). Check exact counts, expected unique valid path IDs, exact keys, trimmed nonempty text, calendar dates, allowed types, lineup cardinality and uniqueness, lead title consistency, numeric finite positive prices and both references via maps (DATA-1). Validate before opening Admin. Run T1-T4 before the student's first increment commit.

### Step 3. I2 safe entry and lifecycle (R1, R3, R7, R11)

Set seed to `node scripts/seed.js`. Read process arguments and explicit environment only. Keep imports one-way from CLI to helpers. Leave startup and Express untouched. Pass options, rows, mutable progress and an injectable opener to the runner. Validate first, then call requireEmulator(process.env) before openFirestore() (SEC-1). Never select a fallback target.
Arm a 10-second watchdog for open, each bulk read, commit and close. Reset between awaited operations. On expiry synchronously emit one sanitized failure summary and exit 1 to bound SDK retries. Always await close in finally on ordinary completion or error. Keep a bound through process termination if cleanup fails. Report success only after close. Use fixed stage diagnostics, exposing only a generated path on conflict. Suppress raw arguments, rejected settings, record contents, SDK messages and stacks (API-1).

### Step 4. I2 compare then create (R8-R11)

For each collection strip id into the document reference. Bulk-read intended references in nonempty chunks of at most 500 via db.getAll. Match by path. Count only complete equal documents as skipped using node:util isDeepStrictEqual, including array order and extra keys. Queue missing records by collection. Abort on any conflict or read failure across all collections before creating a batch. Extra reads buy preservation of edits.
Process pending collections sequentially in parent-first order. Use create preconditions so concurrent inserts fail atomically within a batch. Never set, update, delete, reset or automatically retry a failed batch.

```js
for (const name of ['artists', 'events', 'tickets']) {
  for (const chunk of chunks(pending[name], 500)) {
    const batch = db.batch()
    for (const { ref, data } of chunk) batch.create(ref, data)
    await batch.commit()
    progress.created[name] += chunk.length
    progress.confirmedWrites += chunk.length
    progress.batches.push({ name, size: chunk.length })
  }
}
```

Wrap the illustrated commit in the same watchdog as reads. Stop on first failure. Preserve acknowledged counters and advise rerunning identical options after a timeout or unknown commit outcome. Recompute from storage on every invocation.

### Step 5. I2 evidence and boundaries (R12-R14)

Run T5-T14. In the later task artifacts record actual commands, expected versus observed results, separate unit and emulator evidence, limitations, decisions and alternatives, verified student commit IDs and sizes per increment, and independent critique and review verdicts (GIT-1, TEST-1). Keep one task branch. The student commits each artifact and increment manually. Stop after testing. No GitOps, documentation updates, archive or changes to UI, API behavior, schema, rules or roadmap.

## Interfaces and data

- `npm --prefix api run seed` defaults to 100 artists, 300 events, 600 tickets, seed 42 and UTC reference 2026-12-24.
- `npm --prefix api run seed -- --artists 4 --events 8 --tickets 16 --seed 17 --reference-date 2028-02-29`. Each count accepts 0-10000, seed 0-4294967295, date YYYY-MM-DD. Omission and explicit defaults are equivalent.
- Only GCLOUD_PROJECT=demo-gigtrack and FIRESTORE_EMULATOR_HOST=127.0.0.1:8080. No credentials or local files required. Faker 9.9.0 is development-only for reproducibility and compatibility.
- Store artists(name), events(name, venue, type, date, artistIds), tickets(eventId, price). Path IDs appear in API responses only.
- Print one JSON summary on stdout for success or stderr for failure. Include status, validated target, seed, referenceDate, requested/generated/created/skipped by collection, concert/festival counts, confirmedWrites, acknowledged batch count and ordered sizes. Use null for unavailable configuration, zero for unconfirmed work and a safe failure stage. Exit 0 only on success.

## Tests

| ID | File | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | seed-data.test.js | Defaults, explicit equivalents, custom leap example, all zero, artists only, single artist, no tickets, max counts and seed endpoints produce exact sizes | R2-R3 | new |
| T2 | seed-data.test.js | Unknown, duplicate, missing, positional, signed, whitespace, fractional, exponent, overflow, malformed dates, impossible leap days and missing parents fail | R3 | new |
| T3 | seed-data.test.js | Deep equality across repeated calls, shifted clock and subprocess timezones. Changing seed, any count or date separates every collection's IDs. Check four-digit date edges | R4, R9 | new |
| T4 | seed-data.test.js | Independently inspect every default field, diversity, both date directions, both types, price ranges, distinct lineups, linked titles, stable unique IDs and complete chains. Mutate fields, counts, IDs, dates, types, arrays, links and prices to require rejection | R3-R6 | new |
| T5 | seed.test.js | Spawn CLI without Express. Invalid inputs and missing, blank or alternate targets exit nonzero without leaking markers. Spy opener untouched for bad data and unsafe settings. Check startup has no seed import | R1, R3, R7, R11 | new |
| T6 | seed.test.js | Fake store checks 0/1/499/500/501/1000/1001 boundaries, non-overlap, parent order, exact default sizes, no empty batches, no stored id. Late conflict or failed preflight yields zero writes | R8-R9 | new |
| T7 | seed.test.js | Inject concurrent create, failed third commit, lost acknowledgement, close error and stalled operation. Assert safe error output, confirmed totals only, no later writes, ordinary cleanup, bounded exit and reconciled rerun | R7-R11 | new |
| T8 | integration/seed.js full | Run default npm CLI on empty emulator. Check all summary fields, 100/300/500/100 commits and 1000 confirmed. Query each collection independently, verify actual 100/300/600 sizes and compare every path and body to expected. Repeat for zero writes, 1000 skips and unchanged update times | R1-R6, R8-R11 | new |
| T9 | integration/seed.js full | Add unrelated sentinel, seed alternate date and verify disjoint paths and preserved originals. For a fresh configuration precreate a changed last ticket with extra field. Require conflict path only, no missing parents created, unchanged sentinel and modified record. Invalid CLI leaves snapshots intact | R3, R9, R11 | new |
| T10 | integration/seed.js recovery | Wrap real commits to fail before fourth. Verify 900 persisted, rerun CLI creates only 100, skips 900, then zero writes. Inject a competing create after preflight and verify winning document preserved | R8-R11 | new |
| T11 | integration/seed.js browse | Seed exact custom example. Verify real collection sizes and summary, compare all three Express lists by ID and detail responses to generated rows with HTTP 200 JSON. Run mounted Vue lists, details and ticket to event to artist clicks | R2, R6, R12 | new |
| T12 | seed.test.js | Explicit offline mode with verified free port, correct target and child timeout of 20 seconds. Require CLI's own bounded failure, zero confirmed writes and no secrets | R7, R11 | new |
| T13 | api/test, web/test, api/integration | Clean installs, existing suites, build, Admin check, denied client access, existing HTTP and mounted UI integrations and clean isolation | R1, R7, R12-R13 | existing |
| T14 | task records and diff | Check changed paths, secrets, unchanged rules and startup, actual budgets, requirement evidence, independent verdicts and real commit references | R13-R14 | manual |

Run from the repository root. I1 runs the first two commands, I2 repeats them and completes the rest. No lint script exists. Review manually.

```powershell
npm --prefix api ci
npm --prefix api test
npm --prefix web ci
Push-Location web
try { npx vitest run } finally { Pop-Location }
npm --prefix web run build
$env:GIGTRACK_SEED_OFFLINE='1'
try { node --test api/test/seed.test.js } finally { Remove-Item Env:GIGTRACK_SEED_OFFLINE }
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "npm --prefix api run check:firestore && npm --prefix api run test:rules && node --test api/integration/read-api.js && node api/integration/read-ui.js"
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "node api/integration/seed.js full"
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "node api/integration/seed.js recovery"
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "node api/integration/seed.js browse"
git --no-optional-locks status --short --untracked-files=all
git --no-optional-locks diff --check bb9e165
git --no-optional-locks diff --numstat bb9e165
```

Use a fresh shell with no conflicting variables. Verify port 8080 is free before offline and disposable runs. If occupied, report the blocker and leave the listener alone. Require safe target and empty collections before each seed scenario. Use separate ephemeral processes without import/export, verify shutdown and inspect workspace residue. Never purge collections or stop unrelated processes.
For browse, bind app.listen on loopback port 0 and use getConnection for independent reads. Spawn Vitest as in read-ui.js with GIGTRACK_READ_INTEGRATION=1, GIGTRACK_READ_ORIGIN and GIGTRACK_READ_RECORDS containing the complete small generated arrays in generation order. Require a passing test, no skip. Close server and closeConnection in finally.
Inspect the full diff and untracked additions for credentials, local env files and unintended changes without printing secrets. Check each student commit with `git --no-optional-locks show --numstat <verified-id>`. Expect only planned changes and no whitespace errors.

## Placeholders and tech debt

None. No confirmed work deferred.

## Size

- I1 estimates 160 generator lines, 2 manifest lines and 25 lockfile lines, about 187 production lines in 3 files. One development dependency.
- I2 estimates 70 CLI lines, 110 storage lines and 2 manifest lines, about 182 production lines in 3 files. No expected lock change. Count any actual lock changes too.
- Both fit about 300 changed production lines, 10 production files and zero new runtime dependencies per increment. Count additions and deletions including package files, report tests separately and reassess unexpected churn before each commit.

## Risks

- No cross-batch atomicity. A failed acknowledgement may hide committed writes. Fresh preflight reconciles them. Assume no concurrent parent edits.
- Different options accumulate datasets. Equal unrelated contents cannot be distinguished and stay untouched. Keep runs isolated and never overwrite conflicts.
- Large lists can exceed environment limits when passed to Vitest. Use only the small custom dataset for mounted navigation.
