---
task: infinite-scroll
artifact: plan
version: 7
scope_version: 3
answers_critique_round: 5
status: ready-for-critique
---

# Task 12 - Artists and Tickets pagination

## Changes since version 6

Round 5 critique at 0353bd2 raised C6. The student approved G1, G4, G2, G3, G5, G6 in that order. G4 removes the generator and its test while partitionOrder is still available. G2 can then remove event-page.js without breaking module loading. Run the API suite at both boundaries. The student separately approved the G5 reversal below. Scope v3 remains unchanged.

## Changes since version 5

Confirmed scope v3 at 671e9fc replaces the earlier Events pagination and cloud setup design. Plan v5 approval at 81237ed applied to a different scope. Use completed Task 11 merge eb14405 as the behavioral and file comparison baseline. Keep the existing branch, commits and unrelated functionality. No cloud checks, setup, data changes, new indexes or deployments. Student performs Git writes. Keep the pending development log separate from planning commits.

## Evidence and contracts

- The branch diff shows Task 11 web/src/eventSort.js, EventSortControls.vue, dashboard.js and useRead.js are intact. The original DashboardView.vue used three independent reads and localDay/summarizeEvents. Restore that component and its error handling. Full collection reads are intentional for Dashboard, Events and relationship selectors. Their cost grows with dataset size.
- Ordinary Artists and Tickets lists alone request GET /api/{artists,tickets}?page=1&limit=20 with optional cursor. Keep the existing items and pagination envelope, hasMore and nextCursor. Bare collection GETs return arrays. Detail URLs, relationship validation, writes, seeding, authentication and role restrictions remain compatible. Reject unsupported pagination on Events with 400 after authentication. No paginated Events consumer remains.
- API-1 and SEC-1 require safe errors, token checks before query validation and no leaked credentials. DATA-1 requires checking related events and artists for visible tickets. TEST-1 separates unit results from emulator and browser evidence. Avoid changes to rules, schema and unrelated routes.
- Apply forward edits after fresh independent critique. Compare dedicated files with git show eb14405:<path> and inspect diffs for intervening work. No history rewrite or blanket checkout. Run local suites and build for every increment, splitting before exceeding the normal production budget. Estimates count edits and deletions. No new dependencies.

## Ordered increments

### G1. Restore browser behavior first (R1-R7, about 210 production lines, six files)

- Restore web/src/views/DashboardView.vue from Task 11 and remove web/src/useDashboard.js. In web/src/api.js remove dashboardGet, special 503 decoding and page sort parameters. In web/src/stores/catalog.js keep the array/detail load path and restrict loadPage to Artists and Tickets. Preserve response validation, cancellation, mutation revision and auth generation. Never retry a failed page as an array.
- In web/src/useCatalogRead.js select the read path from resource and presence of an ID. Use one normal load for Events or details. Remove sorting watchers, server criteria, legacy state and associated restart logic. Preserve cleanup, aborts, stale checks, deduplication, cursor progress checks, observer teardown, one in-flight append, manual load and retry. Never attach paging controls to Events or details.
- In web/src/views/ReadView.vue restore computed sortEvents(rows, catalog.eventSort) for Events only. Keep Task 11 sort controls and reset behavior. Sorting must not refetch. Both old and revised servers accept the restored bare reads.
- Restore web/test/DashboardView.test.js baseline coverage. Adapt web/test/{ReadView,ReadIntegration,CatalogForms}.test.js selectively. Assert full Events requests, local sorting without another fetch, independent Dashboard retry and complete form options. Exercise both paginated routes including first/next failures, repeated triggers, cursor exhaustion, stale route/session responses and mutation reloads. Preserve existing EventSort and relationship coverage.

### G4. Restore Firebase files (R8, about 133 production lines, three files)

- Restore firebase.json to eb14405, remove firestore.indexes.json, api/scripts/generate-firestore-indexes.js and api/test/firestore-indexes.test.js. Check that the emulator still uses the original rules and ports. No Firebase deployment.

### G2. Narrow API reads (R1-R7, about 240 production lines, five files)

- In api/src/read-router.js remove the Dashboard route, readiness checks and unused imports. Retain authenticated bounded reads and safe responses. In api/src/pagination.js allow only Artists and Tickets pages, page=1, unique known parameters and integer limits 1-100 (default 20). Keep the existing v1 collection binding and length-prefixed base64url ID encoding. Remove event criteria and binary sort fields. Reject malformed, oversized, noncanonical, trailing or cross-resource tokens and detail pagination. Keep shared record-values.js validators to avoid a circular import.
- In api/src/read-records.js remove event paging and Dashboard-only transaction plumbing. Keep FieldPath.documentId(), startAfter(last ID) and limit(size + 1), trim lookahead before projecting and validating references, and emit the last visible ID as anchor only when more exist. Delete api/src/{dashboard,event-page}.js. Preserve full read validation and missing-reference failures.
- Update api/test/{pagination,read-router}.test.js and api/integration/pagination.js for both resources. Cover authentication, URL errors, limits, page boundaries, empty and exact pages, malformed cursors, deleted anchors, lookahead and genuine read failures. Use ordinary related fixtures and traverse real emulator pages against expected IDs. Remove api/test/event-page.test.js and api/integration/dashboard.js. Old review F1 and F2 targeted removed paths. Review replacement coverage for Dashboard integrity and Task 11 multi-criteria ordering independently.

### G3. Restore ordinary writes and configuration (R6, R8, about 215 production lines, six files)

- Restore api/src/{config,write-records}.js and api/scripts/{seed-cloud,seed-store}.js to eb14405. Remove api/src/event-order.js and api/scripts/migrate-event-order.js only after checking imports. No new administrative script. Preserve transactions, conflict checks, validated fields and seed safeguards.
- Restore api/test/{config,seed,seed-cloud}.test.js baseline cases. Delete api/test/{event-order,migrate-event-order}.test.js and api/test/fixtures/event-collation.json. Run tests without a native library or special ordering environment. Verify create and merged update payloads, deterministic seeds and relationship integrity.

### G5. Dependency-only cleanup (R8, two package files)

- Restore api/package.json and api/package-lock.json exactly to eb14405 after confirming the diff contains only Koffi 3.5.1 and its optional binaries. The inverse diff is +2/-503 including generated lockfile churn. This is indivisible for a valid clean install. The approved G5 exception covers only this +2/-503 reversal in the two package files in a dedicated commit. All other increments retain the normal budget. No unrelated upgrades or application changes. Run npm --prefix api ci, check the installed tree and rerun all suites.
- Separately inspect the Task 12 user environment entry and installation under LocalAppData/GigTrack/icu/74.2. Remove only the confirmed Task 12 setting and files created during provisioning after verifying ownership, path and unchanged contents. Preserve other installations and settings. Do not delete shared temporary toolchains. Test in fresh processes.

### G6. Documentation and evidence (R8-R9)

- Audit README.md, docs/ARCHITECTURE.md and api/.env.example. Change only affected instructions if needed. Update TD-advanced-sorting-1 in docs/TECH_DEBT.md to retain the whole-collection limitation and remove the superseded Task 12 assignment. Preserve archived Task 11 notes. Record the two page endpoints and whole-list tradeoffs. Replace stale operational guidance in work/infinite-scroll/tech-debt.md and mark old work in dev-log.md superseded while preserving accurate historical evidence. Record actual commit IDs, budgets and checks separately. Keep prior review decisions until replaced by the independent reviewers.

## Verification and handoff

- From the repository root run npm --prefix api test, npm --prefix web run build and from web run npx vitest run. Use Node 22.18.0 and local runners where necessary. No lint script is defined. Run git diff --check and audit tracked runtime files, manifests, tests and active documentation for abandoned imports, settings, endpoints and generated keys. Compare dedicated restored files and dependencies to eb14405.
- With cloud credentials absent and FIREBASE_MODE=emulator, FIREBASE_PROJECT_ID=demo-gigtrack, use fresh disposable runs of firebase.cmd emulators:exec --only auth,firestore --project demo-gigtrack "node api/integration/pagination.js". Substitute auth.js, firestore-rules.js, read-api.js, write-api.js, write-records.js, read-ui.js and seed.js full, recovery and browse scenarios using the existing harness and required emulator variables. Never run a cloud seed. Record skips and failures separately.
- Chromium on the emulator, both roles, desktop and narrow layouts, light and dark themes. Inspect request URLs and response shapes, scroll and keyboard load, interruption and retry, navigation and logout during requests, CRUD and complete relationship selections. Verify multi-criteria Events ordering including accents and ties without network sorting, Dashboard totals, local-day preview and independent retry against Task 11. Check direct detail links and authorization failures.
- Repeat independent code review on the resulting commits, fix findings and re-review. Repeat Task Testing on the approved revision. Stop for student manual application verification before GitOps, PR work or archiving.
