---
task: api-validation-crud
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan: API Validation & CRUD

## Summary

Task 7.a (API Validation) establishes reusable checks for shared catalog records.
Task 7.b (API CRUD) implements transactional storage before exposing nine administrator routes.
Integrate the existing cloud seed CLI separately. Keep one branch and one eventual PR (GIT-1).

## Context

- Confirmed scope v1 at e5c309f. Follow docs/ARCHITECTURE.md and JS-1 (ES modules, const, async/await).
- api/src/read-records.js already validates path IDs and calendar dates and projects approved fields. Preserve GET semantics including legacy whitespace IDs. KI-read-functionality-1 remains a UI concern.
- api/src/read-router.js matches raw paths before decoding. app.js already owns authentication, public health, logging and admin verification. Reuse authorization.js and the shared lazy Admin connection (SEC-1, TD-authentication-1).
- Existing seed-data.js limits generated lineups only. seed-store.js is emulator-only. Keep its guard, rules, configuration, roles, dependencies and frontend unchanged.

## Files

Paths relative to api/ except workflow logs. Numbers identify increments.

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | src/read-records.js | modify | Export isCalendarDate alongside isValidId |
| 1 | src/catalog-validation.js | create | Allowlist, request checks, final record validation, safe domain errors |
| 1 | test/catalog-validation.test.js | create | Payload and identifier cases |
| 2 | src/write-records.js | create | Transactional mutation service and dependency queries |
| 2 | integration/write-records.js | create | Guarded persistence, consistency and race tests |
| 3 | src/write-router.js | create | Protected fixed routes, JSON handling and error mapping |
| 3 | src/app.js | modify | Mount router with existing authenticate |
| 3 | test/write-router.test.js | create | HTTP boundaries with verifier and service doubles |
| 3 | integration/write-api.js | create | Real emulator identities, HTTP CRUD and read compatibility |
| 4 | scripts/seed-cloud.js | restore and inspect | Preserve student's CLI, correct material defects and isolate dependencies for tests |
| 4 | test/seed-cloud.test.js | create | Offline CLI behavior using injected doubles |
| 1-4 | work/api-validation-crud/dev-log.md and tech-debt.md | create and maintain | Record decisions, evidence, commit IDs, deviations and debt separately |

## Steps

### Step 1. Validate catalog writes

Use lightweight functions (API-1). Define a CatalogError with controlled status and public message. Require a JSON object with own keys only, reject arrays, null, empty PATCH and any unlisted key including id, ownerId, admin and __proto__ before merging. Require every field on POST. Validate supplied PATCH fields then validate the complete record inside the transaction. Preserve text and ID values exactly.

~~~js
const validWriteId = value => isValidId(value) && value.trim().length > 0
const distinct = ids => new Set(ids).size === ids.length
~~~

Require well-formed nonblank name and venue strings, calendar round-trip YYYY-MM-DD, exact concert or festival, an array of distinct valid artist IDs (one for concert, at least two for festival), valid eventId and finite numeric price > 0. No Faker ceiling or coercion. Give field-specific fixed messages. Pass T1 before committing.

### Step 2. Protect both relationships in storage

Implement writeRecord(collection, method, id, body) only for the fixed route combinations. Reuse serverFirestore. Validate request before storage. Allocate a generated doc() once outside retries for POST. Read PATCH/DELETE target first inside runTransaction and fail missing with 404. Merge approved existing fields with PATCH, validate, and update only supplied fields to preserve unrelated stored data. Return the committed projection with path ID directly, avoiding a second read race.

~~~js
// Inside the transaction, before any write
const parents = await tx.getAll(...refs)
if (parents.some(parent => !parent.exists)) {
  throw new CatalogError(400, 'A referenced artist does not exist')
}
~~~

Read all resulting event artists, or the ticket's resulting event and its artists, using transactional reads. Check existing parent fields for GET compatibility. Treat corrupt stored dependencies as safe failures. Skip empty lookups. Use tx.create, tx.update or tx.delete only after all checks.

~~~js
// After reading the parent being deleted
const dependent = db.collection('events').where('artistIds', 'array-contains', id).limit(1)
if (!(await tx.get(dependent)).empty) {
  throw new CatalogError(409, 'An event still references this artist')
}
~~~

Likewise query tickets where eventId == id before event deletion. Tickets need no reverse lookup. Default single-field indexes suffice. Restriction avoids cascaded loss and orphaning (DATA-1). Reading the same parent during link creation/reassignment and deletion coordinates races even when a reverse query is empty. Firestore serializes successful transactions and can retry contention. Keep callbacks free of external effects. Blind batches and prechecks alone cannot protect links. Pass T2 before mounting any route.

### Step 3. Expose authenticated administrator HTTP routes

Use createWriteRouter(authenticate, write = writeRecord) and import requireAdmin. Register each collection explicitly via a fixed loop, with no capturing parameters. Follow read-router's raw path pattern. Decode exactly once after both guards, catch URI errors locally, reject blank and invalid IDs. Match missing PATCH/DELETE IDs to return 400. Keep unrelated routes unchanged.

~~~js
router.post(list, authenticate, requireAdmin, parseJson, create)
router.patch(detail, authenticate, requireAdmin, parseJson, update)
router.delete(detail, authenticate, requireAdmin, parseJson, remove)
~~~

Use route-local express.json with a bounded body, handling parser failures at that boundary as safe 400 errors. Require application/json on POST/PATCH. DELETE accepts no payload, reject a supplied body including malformed JSON. Return only known CatalogError messages, otherwise 500 with a constant error. Do not copy the GET timeout race to mutations since a timed-out write could commit later. Pass T3-T4.

### Step 4. Integrate the existing cloud CLI

Only here ask the student to run `Move-Item ../seed-cloud.js api/scripts/seed-cloud.js` from the repository root. Verify restoration and inspect before acceptance. Keep existing flags and generator. Require firebaseSettings cloud mode, validated deterministic generateData/validateData output and explicit matching project confirmation before writes. Fail closed on ambiguous flags. Make import inert and isolate serverFirestore and closeServerFirebase behind injected functions. Test only with doubles.

Preflight all generated paths before any batch, compare complete matching documents, skip identical rows and refuse conflicts. Dry runs read only. Create missing rows parent-first in batches of at most 500 via batch.create. Never overwrite, delete or touch unrelated paths. Sanitize all failures, close in finally and report failures with nonzero exit. Pass T5 and regressions.

## Interfaces and data

| Collection | Required POST fields and allowed PATCH fields |
| --- | --- |
| artists | name |
| events | name, venue, type, date, artistIds |
| tickets | eventId, price |

POST /api/{collection} returns 201 and PATCH /api/{collection}/:id returns 200 with the complete GET-shaped object including id. PATCH preserves omitted fields, unlike PUT replacement. DELETE /api/{collection}/:id returns empty 204. No persisted ID, schema change, ownership or migration.

Errors use `{"error":"message"}`. Missing, invalid or expired credentials return 401, regular users 403, unavailable verification 503. Invalid input or missing requested references return 400, missing targets 404, blocked deletion 409, unexpected storage failure 500.

Cloud CLI usage for later documentation only, from api/ with existing cloud environment loaded: `node scripts/seed-cloud.js --dry-run` or `node scripts/seed-cloud.js --confirm-cloud <project-id>`. Verify exact syntax on restoration. Never execute against cloud during this task.

## Tests

| ID | File | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | test/catalog-validation.test.js | All entities valid creates and partial updates, missing or wrong types, blank strings, immutable and unknown keys, empty patches, invalid IDs including UTF-8 byte limit, leap dates, enum, duplicate and invalid artist IDs, cardinalities including four, invalid prices including Infinity | R1-R3 | new |
| T2 | integration/write-records.js | Both links valid, missing on create and reassignment, blocked deletion, successful removal after unlinking, unchanged unrelated rows. Race create and reassignment against deleting destination at both levels, plus PATCH vs DELETE on same record. Check outcomes and persisted graph after settlement | R2-R3,R5-R8,R11 | new |
| T3 | test/write-router.test.js | All nine routes with missing, invalid, expired, regular, spoofed header/body, nonboolean claim and verified admin. Check guards precede malformed JSON and raw bad escapes, encoded slash, blank IDs, parser errors, no rejected calls, safe 500 even for SDK-like errors | R1,R4,R8 | new |
| T4 | integration/write-api.js | Each entity POST, GET, PATCH, GET, DELETE, GET 404, missing update/delete, invalid create/update with no changes, 409 and release, exact stored fields, generated IDs and unrelated rows. Both roles on all GETs, regular denied and admin allowed across generated seed, manual fixture and API rows on all writes | R1-R6,R8-R9,R11 | new |
| T5 | test/seed-cloud.test.js | Synthetic settings, reject unsafe modes and confirmations, deterministic validated data, dry run, late conflict, partial failure and rerun, concurrent insert, unrelated sentinel, batch order, cleanup and sanitized errors. No live SDK calls | R10-R11 | new |
| T6 | test/*.test.js, integration/{auth,read-api,read-ui,firestore-rules,seed}.js, web Vitest and build | Existing auth, config, logging, health, rules, reads, seed, Vue and build regressions | R4,R9,R11 | existing |

T2 must assert serial outcomes. A committed new link blocks destination deletion with 409, or deletion succeeds and linking fails with 400. Concurrent target deletion prevents resurrection. Do not count arbitrary errors as race success. Use fresh fixtures and verify no dangling links or collateral changes.

Run in an isolated copy without local env files, secrets, ADC or inherited cloud settings. Use the clean PowerShell setup and Confirm-FreePorts in work/done/authentication/test-report.md, including demo Vite settings. Require free ports and repository rules, no import/export or port substitution. Before any new integration SDK call assert requireEmulator(process.env) and firebaseSettings(process.env).mode === 'emulator', demo-gigtrack and exact loopback hosts (8080 Firestore, 9099 Auth). Test rejection of unsafe settings offline. Require empty collections, use withIdentity, clean only owned fixtures and close resources in finally.

Run backend and frontend checks each increment. Run applicable integration suites as introduced and all at final testing. No configured lint command. Use code review and git diff --check. Record actual counts, skips and failures separately (TEST-1).

~~~powershell
npm.cmd --prefix api test
Push-Location web
try { npx.cmd --no-install vitest run } finally { Pop-Location }
npm.cmd --prefix web run build
Confirm-FreePorts
$env:GIGTRACK_SEED_OFFLINE='1'
try { node --test --test-name-pattern=T12 api/test/seed.test.js } finally { Remove-Item Env:GIGTRACK_SEED_OFFLINE }
foreach ($suite in 'write-records','write-api','auth','firestore-rules','read-api','read-ui','seed full','seed recovery','seed browse') {
  Confirm-FreePorts
  $file,$scenario = $suite.Split(' ')
  firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/integration/$file.js $scenario"
  if ($LASTEXITCODE -ne 0) { throw $suite }
  Confirm-FreePorts
}
~~~

## Placeholders and tech debt

| Placeholder | Why | Removed by |
| --- | --- | --- |
| TODO(TD-api-validation-crud-1) in task tech-debt.md | Cloud validator rejects inherited FIREBASE_EMULATORS_PATH. Clear only in launching shell with `Remove-Item Env:FIREBASE_EMULATORS_PATH -ErrorAction SilentlyContinue` | Future Firebase configuration fix with redirect-variable regression tests |

No functional placeholders. Record evidence for TD-authentication-1 without closing roadmap items here.

## Size

| Step | Estimated production lines / files | New runtime dependencies | Student implementation commit |
| --- | --- | --- | --- |
| 1 | 110 / 2 | 0 | Validate catalog creation and partial updates |
| 2 | 145 / 1 | 0 | Protect catalog relationships with Firestore transactions |
| 3 | 105 / 2 | 0 | Enable administrator catalog writes through Express |
| 4 | 190 / 1 including restoration | 0 | Add Cloud Firestore seed script |

Each fits approximately 300 lines, ten files and one dependency. Check actual changes before each student commit. Split before exceeding limits or seek approval for material exceptions. Commit workflow artifacts separately. Require independent approval of this version before Development, independent code review after Development and passing Task Testing before stopping for manual verification. No GitOps, archiving or documentation finalization.

## Risks

Contention, SDK limits or disabled indexes can fail writes. Return sanitized errors and never promise unlimited retries. Emulator results cannot establish cloud IAM or production timing. Direct trusted edits and concurrent seed runs bypass API coordination. Serialize maintenance, since separate batches can partially commit and identical reruns only reconcile matching data.
