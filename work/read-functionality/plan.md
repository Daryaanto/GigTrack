---
task: read-functionality
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan: Read functionality

## Summary

Task 4.a (`read-api`) adds six Express GET endpoints backed by the local Firestore Emulator.
Task 4.b (`read-views`) adds Vue list and detail pages with links between related records.
Use one branch, one reviewed PR and two independently tested implementation commits in this order (GIT-1).

## Context

- Confirmed scope v1 at `70c928f` defines the public fields and the roadmap split. Follow `docs/ARCHITECTURE.md` and use ES modules, const and async/await (JS-1).
- `api/src/app.js` exports a socket-free app. Keep logging first, health independent, unmatched routes unchanged and loopback binding in `server.js`.
- `api/src/firestore.js` validates the exact emulator target and returns a named Admin connection with a close function. The CLI has its own watchdog. HTTP requests need a separate deadline.
- `web/src/main.js` installs Pinia and the router per app. Keep the existing theme store, history factory and catch-all. The shell test asserts the complete navigation list.
- `docs/KNOWN_ISSUES.md` records dependency warnings and unverified browser access. `docs/TECH_DEBT.md` has no existing deferrals.

## Files

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | `api/src/app.js` | modify | Mount the read router after health |
| 2 | `api/src/read-router.js` | create | Fixed routes, ID validation, deadline and JSON errors |
| 3 | `api/src/read-records.js` | create | Lazy connection, projection and relationship checks |
| 4 | `api/test/read-router.test.js` | create | Offline HTTP and deadline tests |
| 5 | `api/integration/read-fixtures.js` | create | Shared temporary fixture and loopback server lifecycle |
| 6 | `api/integration/read-api.js` | create | Explicit emulator HTTP suite |
| 7 | `web/src/App.vue` | modify | Add three navigation links and allow wrapping |
| 8 | `web/src/router.js` | modify | Register six named routes with props |
| 9 | `web/src/views/ReadView.vue` | create | Shared loading, list, detail and failure rendering |
| 10 | `web/src/useRead.js` | create | Watch route inputs and fetch safely |
| 11 | `web/vite.config.js` | modify | Proxy API calls during development and preview |
| 12 | `web/test/App.test.js` | modify | Extend expected navigation and retain shell assertions |
| 13 | `web/test/ReadView.test.js` | create | Controlled responses and navigation races |
| 14 | `api/integration/read-ui.js` | create | Run web integration with temporary data and real Express |
| 15 | `web/test/ReadIntegration.test.js` | create | Opt-in mounted UI test using real HTTP |

## Steps

### Step 1. Task 4.a — Guard the HTTP boundary

Register literal collection paths and their `/:id` variants in a router factory accepting a reader and timeout for tests. Never derive a collection from arbitrary input. Validate Express-decoded IDs once before storage (API-1). Reject nonstrings, empty IDs, slash, lone surrogates, dot segments, reserved double-underscore names and values over 1,500 UTF-8 bytes. Share this predicate with stored references. Keep valid spaces and Unicode intact.

Handle malformed percent encoding with router error middleware for Express URI decoding errors. Catch storage exceptions inside handlers so even a storage URIError yields 500. Return 404 only for a missing requested document. Race the entire operation, including initialization and reference checks, against one 10-second timer. Only the handler writes a response.

```js
let timer
try {
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error('Timeout')), timeoutMs)
  })
  return await Promise.race([read(collection, id), deadline])
} finally {
  clearTimeout(timer)
}
```

### Step 2. Task 4.a — Read and verify records

Keep the ID predicate in `read-records.js`. Reuse `openFirestore()` through one lazy process-wide promise, clearing it on initialization rejection. Export a close helper for integration teardown. Share the promise across concurrent requests to avoid duplicate named apps. Never close the shared client on a request timeout.

Read a single document via `collection.doc(id).get()` or the whole collection via `collection.get()`. Project explicit fields from snapshots and take IDs from `snapshot.id`. Reject malformed required values with a generic 500. Validate date format and calendar validity, enum membership, string types and finite prices. Do not infer price limits or impose uniqueness or minimum length on artist arrays.

For events validate every artist ID, then check referenced artists. For tickets validate event IDs, load those events and check their artist relationships too (DATA-1). Deduplicate lookup IDs at each level, skip empty batches and use `db.getAll(...refs)` for each nonempty level. Reject missing targets or invalid relationships before sending any rows. Preserve original array order and repetitions. Detail reads must ignore unrelated corrupt records.

### Step 3. Task 4.a — Verify and commit independently

Use the real default app on an ephemeral loopback port. Share its guarded Admin connection with the fixture helper. Require initially empty target collections in a fresh disposable emulator. Abort on unexpected data. Use UUID-based IDs and create-only writes, tracking each successful creation immediately. In nested finally blocks delete only tracked documents in reverse dependency order, attempt all cleanups, report failures, verify absence, close the server and release Admin. Exercise cleanup after a deliberately thrown callback too.

Run T1–T4 before committing files 1–6 as `feat(read-api): expose local collection and document reads`. Keep emulator tests outside default Node test discovery.

### Step 4. Task 4.b — Add navigation and fetch after routing

Add Artists, Events and Tickets after About. Generate list and detail routes for each fixed resource before the catch-all. Pass the resource and optional decoded ID as props. Use named RouterLinks with raw ID params and encode each ID once for fetch. Guard dot segments before building a request to avoid URL normalization. Configure both Vite proxies for `/api` to `http://127.0.0.1:3000` without rewriting. Keep API port validation unchanged and use the default port for proxy checks.

Watch both props immediately in the composable. Clear previous data on navigation and invalidate pending work on reuse or unmount. Check response status before parsing, map detail 404 to missing and other failures to fixed text. Reject unexpected list/detail shapes. Guard every asynchronous state update, including errors.

```js
watch([() => props.resource, () => props.id], async ([resource, id], _, onCleanup) => {
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  state.value = { kind: 'loading' }
  try {
    const next = await fetchState(resource, id, controller.signal)
    if (!controller.signal.aborted) state.value = next
  } catch {
    if (!controller.signal.aborted) state.value = { kind: 'error' }
  }
}, { immediate: true })
```

Render one heading, status text, linked list items by name or ticket ID and price, and all public detail fields. Use escaped Vue text and theme-inheriting links. Link each artist ID to its artist and each ticket's event ID to its event. Show price without currency. Keep Home and About free of read requests.

### Step 5. Task 4.b — Verify and commit independently

Reuse the fixture lifecycle from Step 3. Spawn the installed web Vitest CLI with Node from `web/`, selecting only the integration file and passing the ephemeral loopback origin and generated IDs via child environment. Require an explicit integration flag in that file, skip it in offline runs and fail the wrapper on child failure or timeout. Mount the real shell with memory history and Pinia. Resolve relative API paths against the supplied loopback origin using native fetch, without replacing responses. Verify Vite forwarding separately in T8.

Run T5–T8 and repeat T1–T4 before committing files 7–15 as `feat(read-views): browse artists, events and tickets`.

## Interfaces and data

| Collection | Public JSON fields |
| --- | --- |
| artists | `id`, `name` (strings) |
| events | `id`, `name`, `venue` (strings), `type` (concert or festival), `date` (YYYY-MM-DD), `artistIds` (string array) |
| tickets | `id`, `eventId` (strings), `price` (number) |

For each collection, GET `/api/<collection>` returns 200 with an array, including `[]`. GET `/api/<collection>/:id` returns 200 with one object. JSON errors have a single `error` field containing `Invalid ID` (400), `Record not found` (404) or `Read failed` (500). UI paths omit `/api`. No new dependencies, credentials, rules, persistent data or production configuration keys.

## Tests

| ID | File | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | `api/test/read-router.test.js` | Ephemeral HTTP, all paths, encoded Unicode, slash, malformed escapes, reserved and oversized IDs, no invalid storage calls, missing document | R1, R2 | new |
| T2 | same | Missing and unsafe environment, rejected and stalled readers, late completion, fixed JSON without private markers, concurrent health, one finish log per response | R4, R7 | new |
| T3 | `api/integration/read-api.js` | Empty lists, concurrent first reads, exact arrays and objects ignoring list order, spoofed IDs and extra fields excluded, 404s, invalid fields, malformed and dangling references at both levels, unaffected details, cleanup | R1–R4, R8 | new |
| T4 | `api/test/{config,firestore,health,request-logging}.test.js`, `api/integration/firestore-rules.js` | Startup, target guard, health, logging, default 404s and all 20 direct denials | R4, R7 | existing |
| T5 | `web/test/App.test.js` | Five nav links, original routes, unknown URL, theme persistence and fresh reset | R5, R7 | existing, updated |
| T6 | `web/test/ReadView.test.js` | Six direct routes, relative encoded fetches, loading, empty, missing, network/JSON/500 failures, stale success and failure after ID or resource changes and unmount | R5, R6 | new |
| T7 | `api/integration/read-ui.js`, `web/test/ReadIntegration.test.js` | Real list-to-detail clicks for all collections, ticket → event → artist, exact fixture values and cleanup | R5, R6, R8 | new |
| T8 | Browser and HTTP smoke checks below | Proxy, history, reload, unavailable emulator and health | R4–R7 | new |

Use README prerequisites and Node 22.12+ on 22.x. From the root install with `npm --prefix api ci` and, for 4.b, `npm --prefix web ci`. Report offline and emulator results separately (TEST-1). No lint script exists. Use code review.

1. For 4.a run `npm --prefix api test`, then the command below. Require the Admin success message, all denials and passing HTTP checks. Fail on missing rules warnings.

```sh
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "npm --prefix api run check:firestore && npm --prefix api run test:rules && node --test api/integration/read-api.js"
```

2. With the emulator stopped run `node --env-file=api/.env.firestore.example api/src/server.js` on default port 3000. Use `curl.exe -i --max-time 12 http://127.0.0.1:3000/api/artists` and concurrently request `/api/health`. Expect generic JSON 500 within the bound and immediate 200 health. Stop the server. Include this check in 4.a.
3. For 4.b repeat the API checks, run `npm --prefix web test` and `npm --prefix web run build`, then run the integration command below. Confirm the UI test executed.

```sh
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "node api/integration/read-ui.js"
```

4. Start `firebase emulators:start --config firebase.json --only firestore --project demo-gigtrack`, the Step 2 verification server command above and `npm --prefix web run dev -- --host 127.0.0.1` in separate terminals. Repeat with `npm --prefix web run preview -- --host 127.0.0.1`. Check relative API calls return 200 empty lists and 404 for a missing detail, Back/Forward, direct reload, dark theme retention across navigation, light reset and unknown-page recovery. Stop all three processes.

## Placeholders and tech debt

None. No scoped work deferred. Task 5 (`seed-data`) and Task 6 (`authentication`) remain separate roadmap items.

## Size

| Increment | Estimated changed production lines | Production files | New runtime dependencies | Budget |
| --- | --- | --- | --- | --- |
| Task 4.a | 190 (app 5, router 65, records 120) | 3 | 0 | fits |
| Task 4.b | 210 (shell 10, router 25, view 100, composable 65, proxy 10) | 5 | 0 | fits |

Count tests separately. Reassess each increment before committing against roughly 300 production lines, at most 10 production files and one new runtime dependency.

## Risks

- Admin bypasses rules. Restrict reads to synthetic data on `demo-gigtrack` at `127.0.0.1:8080`. These unauthenticated endpoints cannot serve private or cloud data (SEC-1).
- The HTTP deadline bounds the response while SDK work may continue. Keep late work free of response writes and verify health under failure.
- Full scans and additional reference reads suit small disposable datasets. Run fixture suites serially to prevent interference.
