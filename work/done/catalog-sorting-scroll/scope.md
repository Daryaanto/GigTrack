---
task: catalog-sorting-scroll
artifact: scope
version: 1
status: confirmed
branch: catalog-sorting-scroll
roadmap_item: new
---

# Catalog Sorting, Infinite Scroll and Live Update Ordering

## Goal

Both signed-in roles can browse all three catalogs newest first, change the global order and keep their place as other users change records. This follow-up preserves Tasks 11–14 and their history.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Immutable creation time | For each entity, POST stores a server timestamp atomically with the version change, all record responses expose resolved UTC timestamps at stored precision, PATCH preserves them and client timestamps return 400. |
| R2 | Preserve the student's backfill | Isolated fixtures prove dry-run, project confirmation, createTime, skipping existing fields, 400-write batches, update preconditions, safe reruns, unchanged IDs and business data, safe errors and cleanup. |
| R3 | Both seed paths | New documents receive server time, identical reruns preserve timestamps, and deterministic data, relationships, recovery, business conflicts and cloud guards pass tests. |
| R4 | Default and legacy data | Fresh catalogs use descending creation time with deterministic ID ties, full reads and explicit orders handle missing or invalid times explicitly, and guidance explains missing-field exclusion on newest pages. |
| R5 | Global artist and ticket order | With 45 tied and distinct records, each default and both directions of artist name or numeric ticket price return 20/20/5 unique rows in order with batched ticket summaries intact. |
| R6 | Safe continuation | Authenticated page requests reject unknown orders and malformed, mismatched or obsolete cursors with 400, resume after deleted anchors and terminate correctly on empty and exact pages. |
| R7 | Advanced Events order | Newest first and reset use zero criteria, while one to four unique name, date, type and venue criteria retain independent direction, priority editing, comparison rules and ascending ID ties. |
| R8 | Progressive Events display | Sorting the full response before slicing yields 20/40/45 visible rows without extra reads or network spinners, with keyboard fallback and a single observer cleaned up on exit. |
| R9 | User changes | Every order change returns to the first 20 results at the start of the list and invalidates earlier requests and cursors. |
| R10 | Live changes | In two authenticated sessions, creates, edits and deletes appear in correct order under default and explicit sorts while preserving selection, loaded depth and scroll where practical and clamping after shrinkage. |
| R11 | Refresh races | Bursts, in-flight continuation, sorting, navigation and logout cannot publish stale or duplicate rows, and paged refresh rebuilds only the loaded range with fresh cursors. |
| R12 | UI and regressions | Desktop and mobile checks in both Electric Night themes preserve labeled keyboard controls, loading, retry, empty and live states, permissions, CRUD, drafts, details and complete Dashboard totals and upcoming events. |
| R13 | Evidence and guidance | Documentation covers API, migration, seed, index, collation, read costs and limits, and reports separate automated, disposable emulator, build and actual browser outcomes with gaps identified. |

## Out of scope

Cloud execution or configuration, additional listeners, polling, scans for missing timestamps, new dependencies or stored sort keys, event server pagination, extra ticket criteria, redesign, roadmap renumbering, GitOps, PR preparation and archival.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Single-field Firestore order plus same-direction document ID | Global order and bounded pages | Cursor needs exact value and ID | Chosen for Artists and Tickets |
| Full local sort followed by slicing | Preserves advanced comparisons and avoids scroll requests | Initial reads and memory grow with Events | Chosen for Events |
| Sort loaded pages locally | Simple | Cannot order unseen rows | Rejected |

Sources include [indexes](https://firebase.google.com/docs/firestore/query-data/index-overview), [cursor boundaries](https://firebase.google.com/docs/firestore/query-data/query-cursors), [field existence](https://firebase.google.com/docs/firestore/query-data/order-limit-data), [value ordering](https://firebase.google.com/docs/firestore/manage-data/data-types), [Admin releases](https://firebase.google.com/support/release-notes/admin/node) and [Vue releases](https://github.com/vuejs/core/releases).

## Constraints and assumptions

Keep Firebase Admin 13.6.0, Firebase 12.6.0 and Vue 3.5.48. The student reports the cloud backfill is complete, independently unverified. Newest paged queries exclude absent fields. Use null for unavailable times on readable records, place them last in local newest order and surface invalid paged ordering data safely. Firestore names use case-sensitive UTF-8 byte order. Verify default index coverage against documentation and query behavior locally, stopping if cloud changes are required. Refreshing loaded pages repeats page, lookahead and relationship reads. Events still reads the complete dataset.

## Impact

High impact across API projections, transactions, seeds, pagination, Pinia, read composables and catalog views. Keep Express authorization, the existing versions listener and full Dashboard and selector reads.

## Split and placeholders

One branch, six independently tested increments, each targeting about 300 production lines, at most ten production files and zero new dependencies. Keep existing behavior in place until its replacement passes the relevant checks.

1. Restore and verify the original backup, test the backfill and adapt both seed paths (R2–R3).
2. Add immutable creation and compatible API projections (R1, R4).
3. Add ordered page queries, validation and value cursors (R5–R6).
4. Connect paged sort controls and reset handling (R9, R12).
5. Preserve loaded ranges on version changes and guard races (R10–R11).
6. Add Events default, advanced reset and progressive display (R7–R12).

Include tests and documentation with each increment and verify R13 across the integrated branch.

## Follow-ups

None planned outside this branch.

## Open questions

- None
