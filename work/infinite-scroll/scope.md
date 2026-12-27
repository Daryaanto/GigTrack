---
task: infinite-scroll
artifact: scope
version: 2
status: confirmed
branch: infinite-scroll
roadmap_item: infinite-scroll
---

# Scope for Task 12 — Infinite Scroll & Pagination

## Goal

Let signed-in users browse Artists, Events, and Tickets through automatic incremental loading backed by bounded Firestore queries. Preserve Task 11 ordering and support the assignment's five-point pagination bonus, subject to evaluator acceptance.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Authenticated cursor pagination | Each list fetches bounded Firestore results with a default of 20 and a range of 1–100, and reports the final page correctly. |
| R2 | Validate page requests | Invalid or repeated parameters and malformed or incompatible cursors return a safe 400, unauthenticated requests are denied, and both User and Admin can browse. |
| R3 | Preserve Task 11 ordering | Concatenated event pages match the existing comparator for all criterion priorities and directions, including case, accents, and ascending ID ties. |
| R4 | Provide automatic loading and manual fallback | The sentinel appends records once per request, a keyboard-accessible Load More action can retry failures, and empty, loading, error, and completion states are distinct. |
| R5 | Invalidate stale pages | Sort changes, successful CRUD, and auth changes invalidate affected pages and obsolete responses, and list re-entry starts at the top with a fresh page. |
| R6 | Preserve API consumers | Existing response contracts stay compatible, relationship forms can find parents beyond the first page, and editing shows existing selections. |
| R7 | Preserve Dashboard behavior | Accurate totals and the independent upcoming preview match the existing local-day convention and refresh after mutations. |
| R8 | Stay within the free tier | Versioned index requirements fit the documented unbilled quotas and emulator evidence is identified separately from cloud verification. |
| R9 | Complete workflow gates | Independent critique and review, emulator regression tests, a build, and graphical verification instructions are recorded before the GitOps handoff. |
| R10 | Single runtime after verified migration | With no EVENT_ORDER_MODE, all ordinary lists paginate, Dashboard uses aggregates, and real query errors produce safe retryable failures without array fallback. |
| R11 | Maintain ordering metadata | Every event POST, merged PATCH and seed creation produces the pinned sort keys, and missing or incompatible ICU fails startup with a safe diagnostic. |
| R12 | Safe transition | Remove runtime safeguards only after authorized cloud work, verified key coverage, ready indexes and successful cloud queries on the intended project. |
| R13 | Repeat quality gates | Updated configuration examples, documentation and tests describe a single runtime and pass independent plan critique, code review and Task Testing before GitOps. |

## Out of scope

- Tasks 13 onward, billing activation, deployment, and real cloud index or data changes without separate explicit authorization.

## Options considered

| Approach | Benefits | Trade-offs | Decision |
| --- | --- | --- | --- |
| Direct composite ordering for each event sort | One bounded event query per page | 632 direction and priority configurations, including 576 with three or four user fields, exceed the free quota of 200 composite indexes. Raw strings also differ from Task 11 collation. | Ruled out |
| Merge bounded concert and festival queries | Globally ordered pages with at most two streams and 79 event index definitions plus one Dashboard preview | Up to twice the page lookahead and additional index maintenance. Existing data requires verified keys and indexes. | Selected |
| Materialize a ranking for every sort | Single-index queries and bounded page reads | A separate row per configuration costs up to 632 derived writes per event, before removal or rebuild work. Packing keys into event documents instead faces index and document size limits. Both have higher maintenance complexity. | Reserve only if the partitioned approach fails feasibility checks |

Sources

- [Firestore usage and limits](https://firebase.google.com/docs/firestore/quotas)
- [Firestore index overview](https://firebase.google.com/docs/firestore/query-data/index-overview)
- [Firestore data ordering](https://firebase.google.com/docs/firestore/manage-data/data-types)
- [ICU collation APIs](https://unicode-org.github.io/icu/userguide/collation/api.html)
- [Assignment](https://mihai-gheorghe.gitbook.io/tic/evaluation/individual-assignment)

## Constraints and assumptions

- The type partition count is based on the existing `concert` and `festival` domain. Within each partition, type compares equal. The global merge compares type at its original priority along with the other criteria. The type-only index supplements 6 single-field, 24 two-field, and 48 three-field combinations of name, date, and venue, all with ascending ID ties.
- Task 11 uses English accent-sensitive, case-insensitive collation for names and venues and JavaScript string ordering for ID ties. Firestore orders strings by UTF-8 bytes and limits indexed field values. Lowercasing or truncating values would change the ordering. The student selected Chromium 140 as the ordering reference and approved the bounded key approach. Each ICU 74.2 name and venue key must fit 1,024 bytes.
- Use an explicit paginated request mode for ordinary lists. Retain the legacy array response for existing consumers. Relationship forms can keep bounded-in-purpose full parent lookups to preserve native search and selection, with a documented scaling limit. Dashboard uses aggregate counts and a five-event preview.
- Separate implementation increments on `infinite-scroll` will target about 300 production lines, at most 10 production files, and at most one runtime dependency each. Exercise pagination and review using disposable emulators.

## Impact

- API catalog reads, event writes and seeding if derived values are selected, Firebase index configuration, catalog and Dashboard views, auth and mutation invalidation, and test coverage. The event data path has the highest migration risk.

## Transition and removal inventory

- Keep the current migration-capable build until the cloud gate passes. Inventory the intended database and reconcile existing definitions before deploying. Record separate authorization for cloud reads, index changes and document writes. Pause incompatible writers, verify migration coverage with zero pending or invalid events, check all required index states and exercise paginated Events and Dashboard before cleanup. Preserve unrelated indexes, rules and billing settings.
- API after verification. Remove eventOrderMode and optional key generation from api/src/event-order.js, both readiness responses in api/src/read-router.js and the mode dependency in api/scripts/migrate-event-order.js. Keep mandatory ICU validation in config.js, atomic write integration, both seed paths, real query failure handling and the standalone tool's default preflight, exact target confirmation, conditional updates and verification. Retain the distinct emulator and cloud target guards.
- Vue after verification. Remove the special 503 interpretation in web/src/api.js, array retry in stores/catalog.js, legacy flag and sort bypass in useCatalogRead.js, and local reordering and pagination suppression in views/ReadView.vue. Remove useDashboard.js collection fallback and retire production summarizeEvents and sortEvents where unused. Preserve localDay, sort controls, criteria validation, accessible retries and manual Load More. Keep any comparison oracle test-only.
- Compatibility. Preserve bare authenticated list responses for documented callers, including artist and event lookup in CatalogFormView.vue. Keep detail, CRUD and authorization contracts. No ordinary catalog or Dashboard failure may issue a compensating full-collection request.
- Verification. Replace mode-dependent mocks, configuration and seed expectations, migrate unkeyed emulator fixtures through the administrative tool, adapt native-key setup for child processes and validate all sorting, Dashboard, CRUD, stale-request and browser scenarios. Check 500 and 503 paths without fallback. Update api/.env.example and relevant startup, migration, rollback and architecture instructions for a stable ICU installation. Future deployments use the same runtime after database provisioning.

## Workflow state

- Task 12 stays on infinite-scroll. Development round 2 is recorded in e6499bb. F1 and F2 await independent re-verification. Prior approval covered plan v4 and scope v1.
- The student confirmed scope v2 for a single application runtime. Next, verify the student scope commit, revise plan v5 and repeat independent critique. Cloud operations require separate explicit authorization. Preserve safeguards until the cloud gate passes, then implement within normal increment budgets and repeat independent code review and Task Testing. Stop before GitOps and archiving.

## Open questions

- None about the desired end state. Cloud inventory, migration and production readiness remain unverified.
