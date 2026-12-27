---
task: infinite-scroll
artifact: scope
version: 1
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

## Out of scope

- Tasks 13 onward, billing activation, deployment, and real cloud index or data changes without separate explicit authorization.

## Options considered

| Approach | Benefits | Trade-offs | Decision |
| --- | --- | --- | --- |
| Direct composite ordering for each event sort | One bounded event query per page | 632 direction and priority configurations, including 576 with three or four user fields, exceed the free quota of 200 composite indexes. Raw strings also differ from Task 11 collation. | Ruled out |
| Merge bounded concert and festival queries | Globally ordered pages with at most two streams and up to 78 event index definitions when always partitioning by type | Up to twice the page lookahead and additional index maintenance. Exact name, venue, and ID keys, legacy coverage, and migration need proof. | Proposed for Planning |
| Materialize a ranking for every sort | Single-index queries and bounded page reads | A separate row per configuration costs up to 632 derived writes per event, before removal or rebuild work. Packing keys into event documents instead faces index and document size limits. Both have higher maintenance complexity. | Reserve only if the partitioned approach fails feasibility checks |

Sources

- [Firestore usage and limits](https://firebase.google.com/docs/firestore/quotas)
- [Firestore index overview](https://firebase.google.com/docs/firestore/query-data/index-overview)
- [Firestore data ordering](https://firebase.google.com/docs/firestore/manage-data/data-types)
- [ICU collation APIs](https://unicode-org.github.io/icu/userguide/collation/api.html)
- [Assignment](https://mihai-gheorghe.gitbook.io/tic/evaluation/individual-assignment)

## Constraints and assumptions

- The type partition count is based on the existing `concert` and `festival` domain. Within each partition, type compares equal. The global merge compares type at its original priority along with the other criteria. The 78 configurations are 6 single-field, 24 two-field, and 48 three-field combinations of name, date, and venue, all with ascending ID ties.
- Task 11 uses English accent-sensitive, case-insensitive collation for names and venues and JavaScript string ordering for ID ties. Firestore orders strings by UTF-8 bytes and limits indexed field values. Lowercasing or truncating values would change the ordering. Current write validation has no event name or venue length cap.
- Use an explicit paginated request mode for ordinary lists. Retain the legacy array response for existing consumers. Relationship forms can keep bounded-in-purpose full parent lookups to preserve native search and selection, with a documented scaling limit. Evaluate aggregate counts and a limited preview for Dashboard in Planning.
- Separate implementation increments on `infinite-scroll` will target about 300 production lines, at most 10 production files, and at most one runtime dependency each. Exercise pagination and review using disposable emulators.

## Impact

- API catalog reads, event writes and seeding if derived values are selected, Firebase index configuration, catalog and Dashboard views, auth and mutation invalidation, and test coverage. The event data path has the highest migration risk.

## Planning feasibility gates

- Demonstrate a compatible representation for exact collation and ID order within Firestore limits. If preserving currently supported data requires a new input restriction or a change in ordering semantics, stop for a scope decision.
- Verify composite index definitions, cursor progress in both partitions, quota and storage estimates, and rollout and rollback with existing records before Development. Index counts here are design estimates, not deployment evidence.

## Workflow state

- Local and live remote `main` matched at `eb14405ca7147a0e24f5f3a1045da68493369d41`. Task 11 was merged and archived. No conflicting task artifacts or branch existed before the student created `infinite-scroll`.
- The student confirmed the scope and authorized local investigation of derived order values during Planning. Cloud data changes and index deployment require separate authorization.
- Next action is the student-controlled scope commit. After verifying it, proceed to `task-planning`.

## Open questions

- None for scope confirmation. The feasibility gates above remain required before Development.
