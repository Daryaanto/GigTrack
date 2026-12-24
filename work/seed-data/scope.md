---
task: seed-data
artifact: scope
version: 2
status: confirmed
branch: seed-data
roadmap_item: seed-data
---

# Scope: GigTrack test data

## Goal

Populate a local emulator on demand with reproducible fictional records that can be browsed through the existing Express and Vue applications.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Assignment stage 5 and JS-1 — standalone ES module | `npm --prefix api run seed` runs `api/scripts/seed.js` without Express, and server startup never seeds. |
| R2 | Configurable generation | Default counts are 100 artists, 300 events and 600 tickets with seed 42 and reference date 2026-12-24, and valid overrides produce exactly the requested counts. |
| R3 | Validate before writes | Unknown, duplicate, missing, malformed or out-of-range arguments, invalid calendar dates, impossible relationships and invalid generated records fail with zero writes. |
| R4 | Assignment Faker example — reproducibility | Two runs with identical options and pinned Faker generate identical documents and unique stable IDs per collection regardless of clock or timezone. |
| R5 | Meaningful variety | Defaults include varied fictional artist and event names, venues, concerts, multi-artist festivals, calendar dates before and after the selected UTC reference date and varied positive numeric prices derived using event type and Faker. |
| R6 | Assignment modeling and DATA-1 | Each event links distinct generated artists and each ticket links a generated event, with any artist text in event titles taken from the linked record. |
| R7 | Assignment security and SEC-1 | Existing Admin guard accepts only demo-gigtrack at 127.0.0.1:8080, rejects absent or unsafe settings and fails within a bounded time on unavailable storage without cloud access or secrets. |
| R8 | Assignment batch example | An empty isolated emulator receives 1,000 verified documents in four sequential create-only commits of 100, 300, 500 and 100. |
| R9 | Non-destructive reruns | Different reference dates yield disjoint IDs in every collection, exact matches are skipped, differing target documents abort preflight, concurrent creates cannot be overwritten and unrelated records remain unchanged. |
| R10 | Recovery | After a later batch fails, rerunning the same configuration fills only missing documents and a complete rerun confirms zero writes. |
| R11 | Auditable outcome | CLI reports safe target, seed, reference date, requested and generated counts, type totals, created and skipped counts per collection, confirmed writes and batches, and final status with nonzero exit on failure. |
| R12 | Assignment API boundary and TEST-1 | Real Express lists and details return seeded records and mounted Vue lists, details and ticket-to-event-to-artist links work with generated data. |
| R13 | Regression and isolation | Clean installs, node:test, Vitest, web build, rules and existing integrations pass with unchanged rules, no secrets or local env files added and no test residue. |
| R14 | Assignment architecture and agent workflow | Task records map requirements to plan steps and test evidence, capture choices, rationale, alternatives and trade-offs, and identify verified increment commits and independent verdicts. |

## Out of scope

No schema, UI, API behavior, rules or roadmap changes. No accounts, CRUD, sorting, pagination, infinite scroll, dashboards, storage, real-time features, cloud operations, deployment or reset. Stop after testing, before GitOps and Documentation Updates.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Current ID links and self-contained display fields | Matches all six routes without redundant snapshots | Express still validates references with batched reads | Chosen |
| Embed related names like the assignment's category example | Useful if views show names alongside links | Current views display IDs and extra copies could drift | Rejected |
| Bulk-read intended IDs, compare full documents, then batch.create missing records | Preserves edits and detects conflicts before writing | Extra reads and no cross-batch atomicity | Chosen |
| Random IDs or unconditional batch.set | Fewer checks | Duplicates or overwrites edits | Rejected |

Sources: [Individual assignment](https://mihai-gheorghe.gitbook.io/tic/evaluation/individual-assignment), [Faker usage](https://fakerjs.dev/guide/usage), [Faker 9.9.0](https://www.npmjs.com/package/@faker-js/faker/v/9.9.0), [Firestore batches](https://firebase.google.com/docs/firestore/manage-data/transactions), [WriteBatch.create](https://cloud.google.com/nodejs/docs/reference/firestore/latest/firestore/writebatch).

## Constraints and assumptions

- Proposed CLI example: `npm --prefix api run seed -- --artists 4 --events 8 --tickets 16 --seed 17 --reference-date 2028-02-29`. Counts are decimal integers from 0 to 10,000 each for bounded local generation. Require at least one artist and an event for any tickets. Seed range is 0 through 4294967295. Optional `--reference-date` accepts a real UTC calendar date in strict YYYY-MM-DD format. Omission is equivalent to explicitly passing 2026-12-24. Reject impossible dates such as 2027-02-29 before writes.
- Pin @faker-js/faker 9.9.0 as a dev dependency (Node >=18, npm >=9). Version 10.6.0 excludes documented Node 22.12. Use a compatible local toolchain for development and testing.
- Store artists(name), events(name, venue, type, date YYYY-MM-DD, artistIds) and tickets(eventId, price). Document IDs come from paths. No genre, currency, ticket category or denormalized snapshot fields exist in Task 4. Venue carries location.
- Include seed, all counts, effective reference date, entity and index in stable IDs. Changing seed, counts or reference date adds a separate dataset, so lists accumulate records. Never delete or overwrite. An identical unrelated document is indistinguishable and left untouched. Report a differing path without its data. Assume no concurrent edits to parents during local seeding.
- Commit artists, then events, then tickets in chunks of at most 500. Only acknowledged commits count. Earlier commits remain after errors. Recheck on rerun after an uncertain outcome. Use disposable isolated emulator runs for testing.

## Impact

- Code areas touched: API scripts, package manifest and lockfile, API unit and integration tests using existing Vue checks.
- Blast radius: medium because the CLI writes persistent records for the emulator session using privileged Admin access.
- Increment budget: two independently tested commits under one task, branch, artifact set and PR. Include manifest and lockfile changes in actual counts. No new runtime dependency.

## Split and placeholders

1. Configuration, deterministic generation and validation (R2–R6), estimated 180 production lines in 3 files including both package files, with offline tests.
2. CLI, safety, preflight, writes and reporting (R1, R7–R13), estimated 180 production lines in 3 files including the manifest, with failure and isolated integration checks. Record R14 throughout.

## Follow-ups

No scope deferred. Preserve evidence for the later architecture and usage updates.

## Open questions

None. The student confirmed the scope with the reference date adjustment incorporated in version 2.
