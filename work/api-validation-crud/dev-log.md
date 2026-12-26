---
task: api-validation-crud
artifact: dev-log
plan_version: 1
round: 1
status: done
---

# Development log: api-validation-crud

Plan v1 approved in critique round 1 at `2f836b0`.

## Increment 1. Validate catalog writes

- Commit `7d65dfa` Validate catalog creation and partial updates. Two production files, +79/-1, no dependency change.
- `api/src/read-records.js` exports the existing calendar check without changing GET behavior.
- `api/src/catalog-validation.js` checks allowlisted fields, complete records, partial updates and write IDs and defines controlled CatalogError messages.
- `api/test/catalog-validation.test.js` covers T1 valid inputs, missing fields, unexpected keys, invalid shapes, Unicode, byte boundaries, dates, lineups, types and prices.
- The validator preserves exact strings and rejects blank write IDs. Review the second complete validation needed after a PATCH merge and the absence of a generator-specific lineup ceiling.
- No plan deviation.

## Increment 2. Protect both relationships in storage

- Commit `72ef582` Protect catalog relationships with Firestore transactions. Two production files (+76/-1), no dependencies.
- `api/src/write-records.js` uses generated references outside retries, full merged validation, transactional parent reads and limited reverse queries.
- The extra export of project in `api/src/read-records.js` deviates from the file estimate to reuse existing GET checks for stored parents.
- `api/integration/write-records.js` covers T2 including critique S2, missing links, restrictive deletion and five races with persisted graph checks.
- Review contention, hidden fields and both deletion guards. The API does not control direct external writes.

## Increment 3. Expose authenticated administrator HTTP routes

- Commit `7f3d0ec` Enable administrator catalog writes through Express. Two production files (+61), no dependencies.
- `api/src/app.js` mounts `api/src/write-router.js` with the shared verifier. The router checks admin before decoding and parsing. JSON is bounded at 1 MiB and DELETE rejects any indicated payload including transfer encoding. Review error sanitization and middleware order.
- `api/test/write-router.test.js` covers T3 authorization and HTTP errors. `api/integration/write-api.js` covers T4 persistence and shared access across all record origins.
- No plan deviation.

## Increment 4. Integrate the existing cloud CLI

- Commit `48faac2` Add Cloud Firestore seed script. One production file (+160), no dependency changes.
- The student restored `api/scripts/seed-cloud.js`. It already validated deterministic Faker rows, gated cloud writes by project, checked all intended paths and used parent-first create-only batches. Kept the flags and emulator separation. Made imports inert, isolated per-run state, injected SDK access and replaced raw error codes with safe stages.
- `api/test/seed-cloud.test.js` covers T5 using offline doubles for confirmation, dry runs, conflicts, interrupted batches, reruns, concurrent inserts, cleanup and safe errors.
- Review partial completion and cleanup. Separate batches can commit independently. Avoid concurrent parent edits while seeding. No plan deviation.

All four increments fit their individual budgets. Git diff whitespace checks passed through `48faac2`. Next is independent code review after the student commits these two workflow artifacts.

## Commands

| Command | Result |
| --- | --- |
| Step 1, `node --test test/catalog-validation.test.js` in isolated API copy | T1 passed 11, failed 0, skipped 0. First temporary path failed Node's profile-directory access check before tests ran. Retried under the workspace outside GigTrack. |
| Step 1, API npm test (Node 22.18.0, isolated demo settings) | 67 passed, 0 failed, 1 skipped. T12 passed separately with port 8080 free and GIGTRACK_SEED_OFFLINE=1. Used a temporary npm cache and explicit cmd.exe after npm startup failed. |
| Step 1, web npm test and build | 59 passed, 0 failed, 1 skipped (mounted read integration reserved for read-ui). Vite production build passed. |
| Step 2, disposable demo-gigtrack emulators | Sandbox blocked java.security. With JDK access the read smoke check passed and integration/write-records.js passed 10/10 including the parent test, guard, merged type-only PATCH, missing references, restrictive deletion, five races and persisted graph checks. Ports released. |
| Step 2, API and web npm tests and Vite build | API 67 passed, 1 skipped (offline T12). Web 59 passed, 1 skipped (read-ui). Zero failures. Build passed. |
| Step 3, API and web npm tests and Vite build | API 77 passed including all 10 T3 router tests with doubles, 1 skipped (T12). Web 59 passed, 1 skipped (read-ui). Zero failures. Build passed. |
| Step 3, integration/write-api.js | 4/4 passed including the parent test and seed, manual and API scenarios with disposable Auth and Firestore emulators. Both roles, persisted documents, conflict handling and cleanup verified. |
| Step 4, isolated npm tests and Vite build | API 81 passed including 4 offline T5 cloud seed tests, 1 skipped (T12). Web 59 passed, 1 skipped (read-ui). Zero failures. Build passed. No live cloud execution. |
| Lint | No configured command |

## Notes for testing

- T1 imports the existing lazy Firebase module but calls no SDK services. Use isolated copies without local configuration or credentials for all checks.
- T2 covers critique S2 (type-only concert to festival PATCH). T3 covers S1 (DELETE with text or missing media type).
