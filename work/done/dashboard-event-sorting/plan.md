---
task: dashboard-event-sorting
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan for Dashboard & Event Sorting

## Summary

Task 10.a adds local calendar calculations, then a protected dashboard with seven totals and up to five upcoming events.
Task 10.b orders the existing Events list with one native selector and a per-session Pinia choice.
Keep three independently tested student commits on dashboard-event-sorting for one eventual PR (GIT-1).

## Context

- Confirmed scope v1 at aa65f0b and docs/ROADMAP.md establish this order. Follow docs/ARCHITECTURE.md and JS-1 for ES modules, const and async functions.
- api/src/read-records.js reads complete collections and validates relationships and calendar dates. Preserve Express projections and transaction checks (DATA-1).
- web/src/api.js restricts token-bearing requests to known paths. Express verifies access and restricts writes to administrators (SEC-1). Keep errors generic (API-1).
- App.vue gates and keys protected views by auth generation. The router waits for initialization and accepts named protected login returns. useRead already handles cancellation, generation, revision and retry.

## Files

All paths relative to web/. Numbers identify increments.

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | src/dashboard.js | create | Local day and event summary |
| 1 | test/Dashboard.test.js | create | Pure calculation tests |
| 2 | src/views/DashboardView.vue | create | Independent reads, cards, links and preview |
| 2 | src/router.js | modify | Named protected route |
| 2 | src/App.vue | modify | Signed-in navigation |
| 2 | test/DashboardView.test.js | create | Mounted route, state, access and synchronization |
| 2, 3 | test/ReadIntegration.test.js | modify | Extend existing disposable mounted CRUD sequence in each increment |
| 3 | src/eventSort.js | create | Options, default and copy sorting |
| 3 | src/stores/catalog.js | modify | Session selection |
| 3 | src/views/ReadView.vue | modify | Events-only control and derived list |
| 3 | test/EventSort.test.js | create | Ordering invariants |
| 3 | test/ReadView.test.js | modify | Selection, navigation and session behavior |

## Steps

### Step 1. Task 10.a calculations

Export localDay(now = new Date()) and summarizeEvents(rows, today). Use local getFullYear, getMonth + 1 and getDate padded to YYYY-MM-DD. Accept a day string for deterministic tests. Never parse stored dates as instants. Compare canonical strings and retain raw records.

```js
const upcoming = rows.filter(row => row.date >= today)
const concerts = rows.filter(row => row.type === 'concert').length
const compare = (a, b) => a < b ? -1 : a > b ? 1 : 0
const preview = upcoming.sort((a, b) =>
  compare(a.date, b.date) || compare(a.id, b.id)).slice(0, 5)
return {
  events: rows.length, concerts, festivals: rows.length - concerts,
  upcoming: upcoming.length, past: rows.length - upcoming.length, preview
}
```

Only the filtered array is reordered. The catalog validator allows exactly two event types. Count artist and ticket rows independently in Step 2.

### Step 2. Task 10.a route and dashboard

1. Register /dashboard as dashboard with requiresAuth true and add a Dashboard RouterLink inside the signed-in nav. Preserve public pages, admin guards, existing login return checks and generation key.
2. Set up three readers synchronously in DashboardView. Keep each state independent. Use top-level refs or explicitly unwrap nested refs in script. For example, for events use

```js
const retryEvents = ref(0)
const events = useRead({ resource: 'events' }, () => retryEvents.value)
const summary = computed(() => events.value.kind === 'list'
  ? summarizeEvents(events.value.rows, localDay()) : undefined)
```

3. Use exactly one list GET per collection per mount or catalog revision. A retry increments only that reader's counter. Existing writes invalidate all readers, including after navigation. Keep stale reply checks in useRead and catalog.load. Derive dates when event results arrive, including after re-entry or refresh. No polling.
4. Render a heading, named links to artists, events (All events) and tickets, and responsive labelled value cards. Show artist and ticket entry lengths only for list results. Group the five event figures and preview under one event state. Label upcoming as including today in local time. Show confirmed zeros and explicit empty messages, distinguishing an all-past catalog.
5. Show per-resource loading status and safe failure alerts with labelled Retry buttons for read failures. Give sign-out and sign-in guidance on session failure. Never default missing data to zero or obscure successful sections on a partial read failure.
6. Render a separate ordered preview with name linked through events-detail and raw params.id, type, unchanged date and venue. For blank names fall back to a readable ID, encoding whitespace-only IDs. Use scoped styles, wrapping grid tracks, inherited colors, visible borders and focus outlines. Keep long values and links within the viewport.

### Step 3. Task 10.b ordering

1. Export a fixed eight-option list, default key and sortEvents(rows, key). Map known keys to field and direction internally. Use English Intl.Collator with sensitivity 'accent' for case-insensitive text, lexical ISO dates and ascending raw IDs. Default unknown keys to earliest. Keep dashboard order independent.

```js
return [...rows].sort((a, b) => {
  const primary = field === 'date'
    ? compare(a.date, b.date) : collator.compare(a[field], b[field])
  return direction * primary || compare(a.id, b.id)
})
```

2. Expose eventSort as a ref from the catalog store. Restore the default in the synchronous auth.generation watcher alongside reset(). Keep the choice on same-UID role changes, including the separate role-loss reset, and on revision changes. Fresh Pinia starts at the default.
3. Bind a labelled native select to catalog.eventSort only on the Events list, including an empty list. Render computed ordered rows for event lists and existing rows elsewhere. Guard non-list states. Keep keys, detail destinations, mutation controls and notice handling intact. Use bounded width, inherited font, theme-appropriate native option colors and keyboard focus.

## Interfaces and data

- Use unchanged GET /api/artists, /api/events and /api/tickets. Full lists fit the present dataset and avoid a new aggregate API. Relationship checks repeat reads across requests and the three responses are independent snapshots. Revisit aggregates and server ordering before pagination.
- Events offers Date earliest first (default) or latest first, Name and Venue A–Z or Z–A, and Type concert first or festival first. Changing selection performs no request. The ascending ID fallback is internal to basic sorting. No configurable secondary criterion.
- Pinia preserves selection through detail and editor routes without URL changes or persistent storage. Reload and identity changes clear it. No model, permissions, index, configuration, package or API changes.

## Tests

| ID | File under web/test | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | Dashboard.test.js | Local components near midnight, leap day, month/year rollover, today, mixed types, empty/all past, more than five upcoming, tied IDs in date order, immutable inputs and uncapped totals | R2–R4 | new |
| T2 | DashboardView.test.js | Mount App with memory history and mocked requests. Check delayed auth, guest login return and no guest reads, both roles, direct entry, remount, back/forward, public routes, all seven values, ordered preview fields and exact destinations | R1–R4 | new |
| T3 | DashboardView.test.js | Delayed and empty lists, all past, malformed response, network and HTTP failures, 401, partial success, retry request counts, no misleading zeros, themes and accessible labels | R2, R4, R5, R11 | new |
| T4 | DashboardView.test.js | Successful store writes for artist, ticket and event creation/deletion, type and date edits, refreshed totals and preview, old responses after revision, logout and account switch | R1, R6 | new |
| T5 | EventSort.test.js | Default and all eight orders, mixed case, equal primary keys in both directions, raw IDs, frozen arrays, empty/singleton and exact record preservation | R7, R8 | new |
| T6 | ReadView.test.js | Both roles, labelled change and restore without GET, exact links, no selector elsewhere, navigation, delayed reads, same-user refresh, logout, replacement account, fresh Pinia and both themes | R7–R11 | extend |
| T7 | ReadIntegration.test.js | Mounted Vue, real Express and disposable Auth/Firestore flows below | R1–R4, R6–R10 | extend |
| T8 | All existing API and web suites | Guards, token handling, rules, read projections, validation, transactional restrictions, relationships, CRUD feedback and seed recovery | R1, R6, R10 | existing |

For T7 use the existing read-ui.js harness. Keep new fixture-specific expectations within GIGTRACK_CRUD_INTEGRATION so seed browse remains valid. Compare User dashboard counts to fixture records and verify absent mutation controls. In linkedCrud verify Admin totals after each creation and deletion. Create the temporary concert with a future date such as 2096-02-29, follow its upcoming link, then edit its date into the past and change type and venue. Return to the detail before each edit and check existing notices first. Preserve replacement artist, 400, both 409s and finally cleanup. In Step 3 change order as User, verify actual link order and keep a non-default choice through Admin creation, edit that moves the row and deletion. Check persisted rows against expected order after each operation.

Run T1, then T2–T4 and T7, then T5–T7 with their respective increments (TEST-1). Use npm.cmd --prefix web test -- Dashboard.test.js with the relevant filenames for focused tests. For T7 run the read-ui.js emulator command below. Run full regression from an isolated copy of tracked sources plus intended changes excluding local environment files and credentials. Use Node 22.18+ within 22.x, optional native packages and the [Task 7 demo exports](../done/api-validation-crud/pr.md#how-to-test). Keep port 8080 free for offline T12. Require zero exit codes.

```powershell
npm.cmd --prefix api ci --include=optional
npm.cmd --prefix web ci --include=optional
npm.cmd --prefix api test
$env:GIGTRACK_SEED_OFFLINE = '1'
node --test --test-name-pattern=T12 api/test/seed.test.js
Remove-Item Env:GIGTRACK_SEED_OFFLINE
npm.cmd --prefix web test
npm.cmd --prefix web run build
$checks = @('scripts/check-firestore.js','integration/auth.js','integration/firestore-rules.js',
  'integration/write-records.js','integration/write-api.js','integration/read-api.js',
  'integration/read-ui.js','integration/seed.js full','integration/seed.js recovery','integration/seed.js browse')
foreach ($check in $checks) {
  firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/$check"
  if ($LASTEXITCODE) { throw "Failed $check" }
}
```

No lint script exists. For R1 and R11 use the [Task 8 browser procedure](../done/frontend-crud/test-report.md#exploratory-checks) with disposable emulators and npm.cmd --prefix api start and npm.cmd --prefix web run dev in separate shells. Check direct reload, history, keyboard selection and links, focus contrast and no horizontal overflow with long labels at 360 and 1280 pixels in both themes. Report actual counts, skips, mocked, mounted, persistence and browser evidence separately. Cloud verification stays with the student.

## Placeholders and tech debt

None planned. Leave TD-api-validation-crud-1 and unrelated legacy label debt unchanged.

## Size

| Increment | Estimated production additions plus deletions | Production files | New dependencies |
| --- | ---: | ---: | ---: |
| 1 | 55 | 1 | 0 |
| 2 | 210 | 3 | 0 |
| 3 | 110 | 3 | 0 |

Each fits. Measure before each student commit and split before exceeding the budget. Keep tests with the implementation and workflow artifacts separate.

## Risks

- A tab left open over midnight uses the last read's reference day until refresh or re-entry. State this behavior in the handoff.
- The seed browser shares the mounted suite. Keep CRUD-only expectations isolated and rerun both modes.
- Windows npm may select an older Node or omit Rolldown. Use the explicit Node and npm-cli.js workaround from KI-validation-feedback-1 if needed.

Next after the manual plan commit is independent task-plan-critique. Require approval before development, independent code review after development and Task Testing before stopping for manual verification. Leave GitOps, final docs and archival untouched.
