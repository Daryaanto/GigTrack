---
task: catalog-sorting-scroll
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Catalog Sorting, Infinite Scroll and Live Update Ordering

## Summary

Give all three catalogs immutable creation times and a newest-first default.
Page Artists and Tickets by indexed values and ID. Sort all Events locally before revealing groups of 20.
Reuse authenticated Express reads and the existing versions listener to replace loaded results without resetting user choices.

## Context

- `docs/ARCHITECTURE.md` and Tasks 11–14 describe the frozen Pinia preference, ID-only paging, session revisions, batched relationships and Electric Night UI. Preserve Dashboard full reads and separate chronological preview.
- `docs/TECH_DEBT.md` and `docs/KNOWN_ISSUES.md` record full-read costs, independent page snapshots and Windows setup limits. Keep prior artifacts and roadmap intact (GIT-1).
- Existing allowlists reject extra POST/PATCH fields. `project` selects public fields. `validRecord` tolerates metadata. Keep draft and relationship inputs limited to business fields.

## Files

Paths in braces denote individual files. Tests are inventoried below. Modify existing files unless marked new.

| Step | File | Purpose |
| --- | --- | --- |
| 1 | `api/scripts/backfill-created-at.js` (new to Git) | Restore student CLI and protect errors |
| 1 | `api/scripts/{seed-store,seed-cloud}.js`, `api/scripts/seed-metadata.js` (new) | Shared metadata handling for both writers |
| 2 | `api/src/{record-values,read-records,write-records}.js` | Format timestamps, project and persist |
| 3 | `api/src/{pagination,read-records}.js` | Parse orders, bind typed cursors, page by value |
| 4 | `web/src/{api,stores/catalog,useRead,useCatalogRead}.js` | Pass order and cancel superseded reads |
| 4 | `web/src/views/ReadView.vue`, `web/src/styles/catalog.css` | Labeled responsive select |
| 5 | `web/src/useCatalogRead.js`, `web/src/views/ReadView.vue` | Rebuild loaded range, suspend continuation and expose recovery |
| 6 | `web/src/{eventSort,stores/catalog,useCatalogRead}.js`, `web/src/{components/EventSortControls,views/ReadView}.vue` | Default, focus, progressive results and shared observer |
| 1–6 | `README.md`, `docs/ARCHITECTURE.md` | Replace superseded usage and architectural claims in each relevant increment |
| All | `work/catalog-sorting-scroll/{dev-log,tech-debt}.md` (new) | Record actual commits, deviations, checks, costs and unresolved limits |

## Steps

### 1. Restore the migration and support both seeds

Copy the external sibling `GigTrack-backfill-79084372.js` into the absent script path without overwriting anything. Verify both SHA-256 values equal `790843728C2B1873390F2A7B5CDF9D2C759E6F6910E86CA947D9E861ABF01A49` before editing. Leave the backup untouched. Record verification and the narrow diff.
Keep the original cloud guard, exact arguments, scanning, skip-if-present, update precondition and 400-write chunks. Replace raw exception output with fixed safe messages including cleanup failure. Test the CLI in an isolated temporary module tree with a stub Firebase module and synthetic environment only. Never invoke the actual cloud entry point.
Share two ES module helpers (JS-1). Omit only the top-level stored `createdAt` from strict deep comparison. Add the sentinel only when creating missing documents. Keep deterministic generation, all-path preflight, parent-first batches, existing safeguards and progress recovery.

```js
const { createdAt, ...business } = stored
return isDeepStrictEqual(business, generated)
// At the create-only boundary in both paths
batch.create(ref, { ...data, createdAt: FieldValue.serverTimestamp() })
```

Document historical student execution as independently unverified, CLI syntax, dry-run reads, partial commits, precondition failure and safe reconciliation. Do not prescribe rerunning the migrated project.

### 2. Add immutable timestamps to the API

Use the Admin Timestamp class and fixed-width UTC RFC 3339 strings with nine fractional digits. Format from whole seconds and nanoseconds to avoid rounding. Return null for absent or invalid legacy times on readable records. Keep nested ticket event summaries unchanged (DATA-1).

```js
if (!(value instanceof Timestamp)) return null
const second = new Date(value.seconds * 1000).toISOString().slice(0, 19)
return second + '.' + String(value.nanoseconds).padStart(9, '0') + 'Z'
```

Keep timestamp out of public validation and PATCH merging. Serialize it from the transaction target for PATCH. POST adds `FieldValue.serverTimestamp()` to the same transaction create as the version increment. After successful commit, read the allocated reference once for only the resolved timestamp. Combine with the transaction's business projection, parent summary and version. Do not reread parents or replay the transaction on read failure. Missing/deleted target or unresolved time yields the existing safe 500 and an uncertain outcome. Document this extra read and manual reconciliation. Keep DELETE, permissions and headers unchanged (API-1, SEC-1).

### 3. Order and continue pages globally

Extend strict parsing by one optional `sort` parameter. Map only allowed resource/order pairs to field and direction with a Map. Keep the existing length-prefixed binary base64url format with a new binding `v2/<collection>/<sort>/`, ID and an additional typed value segment. Encode raw UTF-8 name (allow empty legacy strings), canonical finite JSON number for price, or a JSON pair of timestamp seconds and nanoseconds from the last visible snapshot.
Bound token length to 5,000 characters before parsing. Check lengths, exact segment count, valid ID, canonical re-encoding, value types, integer timestamp bounds via Admin Timestamp and allowed binding before constructing a query. Catch malformed input as InvalidPage (400). Reject v1 and mismatched cursors. No anchor lookup. Handle invalid stored sort values as safe read errors (500), including names beyond the [1,500 indexed UTF-8 bytes](https://firebase.google.com/docs/firestore/quotas). Document this limit without changing CRUD validation.

```js
let query = source.orderBy(field, direction).orderBy(FieldPath.documentId(), direction)
if (anchor) query = query.startAfter(anchor.value, anchor.id)
const docs = (await query.limit(limit + 1).get()).docs
```

Project only visible rows, retaining deduplicated batched event and artist fetches. A missing ordered field is [excluded by Firestore](https://firebase.google.com/docs/firestore/query-data/order-limit-data). Document migration prerequisite and the lack of a fallback scan. Match the [default single-field index ID direction](https://firebase.google.com/docs/firestore/query-data/index-overview) and check repository overrides and emulator query results. Stop if a new index or cloud configuration is required. Emulator success alone cannot establish deployed index state.

### 4. Connect paged sort controls

Use Pinia per-resource choices retained across navigation and cleared on auth generation change. Add an optional final sort argument to `loadPage` and `catalogPage`. Omit the default query parameter. Keep fixed paths, URLSearchParams, token guard and abort signals. Render a labeled native select outside the loading transition on paged list routes only, including empty lists. Reuse theme tokens and responsive controls.
Add an optional order getter as a separate watch source to `watchRead`, include its captured value in stale checks and require unchanged order for a revision refresh. On order or identity change, clear rows, cursor history and pending continuation, scroll to the start and request page one. Preserve existing behavior for other readers. Ignore queued observer callbacks from obsolete states.

### 5. Preserve loaded ranges on live changes

On a same-session, same-order revision keep visible rows mounted, mark refreshing, clear the stale continuation and disable observer/manual append. Capture the number of successfully loaded 20-row groups (minimum one, round final partial groups up). Rebuild sequentially from page one into private state per attempt, bounded by that depth and early end. Use the existing grouped ticket/event revision, cancellation and one delayed retry. Publish once after validation. A later notification supersedes the whole attempt.

```js
for (let index = 0; index < depth; index++) {
  if (stale()) return { kind: 'cancelled' }
  const page = await catalog.loadPage(resource, cursor, signal, dependency, order)
  if (stale() || page.kind !== 'list') return page
  // Validate unique IDs and cursor progress before adding to private state.
  cursor = page.nextCursor
  if (!cursor) break
}
```

Reject duplicate IDs and repeated cursors during rebuild and retry from scratch. Rebind ordinary append to the new ID set, cursor history and next cursor only on success. Keep ordinary continuation retry and duplicate suppression. On persistent refresh failure block stale continuation and offer full range retry. Clear protected rows for session loss. Avoid scroll commands during refresh and use stable keyed cards. Document up to one page request per loaded group per attempt, lookahead and relationship reads, clamping after shrinkage and separate snapshot limits.

### 6. Sort all Events before progressive rendering

Use a frozen empty criteria array for default/reset. Permit zero through four distinct valid rows. For zero compare canonical timestamps descending with null/invalid last and ascending raw ID ties. Preserve all explicit comparison semantics and ID ties. Show Newest first even collapsed, enable removal of the final criterion, focus Add criterion after final removal and keep Reset keyboard accessible.
Keep sort changes outside network watchers. Compute the full sorted copy once per data/criteria change, then slice by a local visible limit. Start at 20, add 20 per reveal, clamp on shrink with a minimum capacity of 20, preserve depth on live replacement and reset on route/session changes. Each criteria change or reset, including repeated reset, restores 20 and scrolls to the results start. Use a fresh frozen empty array on explicit reset to trigger the local watcher.
Extend the single post-render observer to dispatch local reveal or remote append. Capture state, sort identity and current limit, ignore stale or repeated callbacks, disconnect on cleanup and keep the keyboard button when observer support is absent. Show visible count and end status with no network spinner for local reveals. Leave Dashboard and editor reads unchanged.

## Interfaces and data

- Authenticated `GET /api/{artists|tickets}?page=1&limit=20&sort=newest[&cursor=...]`. Keep 1–100 limit, `items`, `pagination.hasMore` and nullable `nextCursor`. Cursor survives limit changes. Unpaged lists, details and Events retain existing query rules.
- Artists offer Newest first, Name A–Z and Name Z–A (`newest`, `name-asc`, `name-desc`). Firestore compares case-sensitive UTF-8 bytes, unlike Events' English collator. Tickets offer Newest first, Price Low to High and Price High to Low (`newest`, `price-asc`, `price-desc`).
- Only new stored field is `createdAt`. GET, POST and PATCH expose e.g. `2026-12-30T12:34:56.123456000Z` or legacy null. No configuration, dependencies, rule or listener changes.

## Tests

| ID | File | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | `api/test/backfill-created-at.test.js` | Dry run, rejected confirmation, 401 missing rows across batches, original metadata, skip existing, IDs/fields, concurrent changes abort batch, rerun, cleanup and redacted errors | R2 | New |
| T2 | `api/test/{seed,seed-cloud}.test.js`, `api/integration/seed.js` | Both seed paths, real emulator timestamps, migrated reruns, conflicts including extra fields, recovery and browse projections | R3,R13 | Extend |
| T3 | `api/test/{catalog-validation,ticket-response}.test.js`, `api/integration/{write-api,write-records}.js` | All three POST/PATCH timestamps, spoofing, failure after commit, retries, versions, references, permissions and delete races | R1,R12 | Extend |
| T4 | `api/integration/{read-fixtures,read-api,pagination}.js`, `api/test/{pagination,read-router}.test.js` | Timestamped fixtures and legacy null/exclusion, sub-ms ties, invalid stored values, six orders over 45 rows, exact/empty pages, numeric ties, case, deleted anchor, malformed/cross-sort tokens and bounded joins | R1,R4–R6 | Extend |
| T5 | `web/test/{Api,CatalogStore,ReadView}.test.js` | Sort URLs, reset at depth, keyboard and empty states, stale continuation, navigation, logout and failed loading | R5,R6,R9,R11,R12 | Extend |
| T6 | `web/test/{CatalogRealtime,ReadView}.test.js` | Burst and combined ticket/event revisions, old requests resolving last, reset during rebuild, retries, create/edit/delete at depth, shrink and scroll spies | R9–R12 | Extend |
| T7 | `web/test/{EventSort,CatalogStore,ReadView,ReadIntegration}.test.js` | Default, explicit permutations, final removal, reset/focus, 0/20/40/45, global sort before slice, local-only actions, observer cleanup, live depth and updated mounted CRUD expectations | R4,R7–R12 | Extend |
| T8 | `web/test/{DashboardView,CatalogForms,Relationships}.test.js` and full suites | Totals, chronological preview, drafts, parent choices, notices and security | R12,R13 | Existing |

Run affected tests and update any impacted fixture expectations in the same increment. Run all checks at the reviewed commit (TEST-1). From a clean isolated tracked-file copy without credentials, local overrides or existing services, use Node 22.18+, compatible Java and Firebase CLI. Follow the [serial emulator commands](../done/infinite-scroll/pr.md#how-to-test) with both example emulator environments and demo-gigtrack only.

- `npm.cmd --prefix api ci`, `npm.cmd --prefix web ci --include=optional`, `npm.cmd --prefix api test`, `npm.cmd --prefix web test`, `npm.cmd --prefix web run build`. No lint command. Run offline seed T12 separately with emulators stopped per linked instructions.
- Run `firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/$check"` for each linked check separately, including rules, auth, read-api, read-ui, pagination, both writes and all three seed scenarios. Verify ports 8080/9099, loaded rules, empty start and failure-safe cleanup. Stop on failure or unexpected target.
- T9 (R8–R13) with fresh disposable emulators, start Express and Vite using `npm.cmd --prefix api start` and `npm.cmd --prefix web run dev`. Use separate authenticated Chromium contexts with admin and regular accounts, 45+ records per resource, both themes at 360 and 1280 px. Verify first/next/final groups, network counts, sorting, reload, keyboard fallback, roles, drafts and Dashboard. At depth 40 create, edit and delete through admin UI for each order mode. Verify regular session updates without reload, preserved scroll, correct positions and fresh continuation. Capture actual evidence separately from mocks and mounted tests. Record unsupported checks explicitly.

## Placeholders and tech debt

No deferred implementation. Track any newly deferred finding under the project TODO convention. Stop after testing, before GitOps and archival.

## Size

Estimated changed production lines/files by step including the restored script, excluding tests and documentation. 1 uses 170/4, 2 uses 75/3, 3 uses 180/2, 4 uses 130/6, 5 uses 175/2 and 6 uses 185/5. Each fits the roughly 300-line and ten-file budget with zero dependencies. Check actual diffs before each manual commit and split before exceeding limits.

## Risks

Server timestamps can tie within a seed batch. ID ties ensure stable order. Browser memory and initial Events reads remain proportional to the entire dataset. Live updates converge on the latest notified version without snapshot isolation across pages. Document these limits alongside index assumptions, student migration provenance and refresh costs.
