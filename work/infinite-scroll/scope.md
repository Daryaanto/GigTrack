---
task: infinite-scroll
artifact: scope
version: 3
status: confirmed
branch: infinite-scroll
roadmap_item: infinite-scroll
---

# Task 12 - Infinite scroll for Artists and Tickets

## Goal

Keep bounded Firestore cursor pagination and infinite scroll on the Artists and Tickets list routes. Restore Events and Dashboard to completed Task 11 (merge eb14405). This replaces the uncommitted cloud setup proposal. The existing branch and commit history stay intact.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Paginate Artists and Tickets | Signed-in Users and Admins traverse both lists in deterministic order using bounded Firestore cursor queries, default 20 and limits 1-100, with no gaps or duplicate records on static data. |
| R2 | Validate requests | Authenticate first, reject invalid or repeated pagination parameters and malformed or incompatible cursors safely, and preserve bare array and detail contracts. |
| R3 | Restore Task 11 Events | The Events view loads the complete array and applies the original multi-criteria controls, priorities, directions, collation, defaults and ID ties locally without a page request or load-more UI. |
| R4 | Retain accessible infinite scroll | Artists and Tickets append once per request, offer keyboard-accessible manual loading and retry, and distinguish loading, empty, failed and exhausted states. |
| R5 | Prevent stale results | Navigation, CRUD and session changes invalidate affected reads, stale completions cannot leak data and list re-entry starts fresh. |
| R6 | Preserve consumers | Relationship forms resolve selections beyond page one and existing CRUD, authorization, authentication, themes and detail views keep working. |
| R7 | Restore Task 11 Dashboard | Independent collection reads, totals, event breakdown, local-day upcoming preview and per-collection retry match eb14405 regardless of loaded list pages. |
| R8 | Remove abandoned work | Application code, manifests, lockfile, Firebase configuration, fixtures, active instructions and tests require no event ordering keys, native dependency, migration, custom index setup, runtime switch or transitional fallback. |
| R9 | Repeat quality gates | Independent critique and code review, local suites, build, disposable emulator and Chromium checks cover both paginated resources and restored behavior before manual verification. |

## Decisions and constraints

- Use Task 11 full reads for Events, Dashboard and existing relationship selectors. Their cost grows with collection size. Keep pagination scoped to ordinary Artists and Tickets lists. Do not silently retry failed page requests as full reads.
- Restore writes and both seed paths from the baseline without deriving ordering metadata. Remove only Task 12 additions from Firebase configuration. No cloud inspection or mutation is needed. No index deployment, IAM or rule changes, migration, billing, production seeding or cloud tests.
- Remove the project dependency on ICU and Koffi, including setup instructions and project-specific local configuration. Preserve unrelated installations, settings and earlier Git history. Retain historical review evidence as superseded, separate from active instructions.
- Use forward commits with student-controlled Git operations. Keep each increment near 300 production lines and at most ten production files. Isolate dependency cleanup and account for generated lockfile churn separately. No new dependencies.

## Impact and workflow

- Compare shared read routes, store, list view, test helpers and integration coverage selectively against eb14405. Restore dedicated Dashboard, event write and seed behavior while preserving unrelated changes.
- Supersede plan v5 and its cloud gate. After scope confirmation, prepare plan v6, repeat independent critique, implement and review the revised work and run Task Testing. Stop before GitOps, archival or PR work for student application testing.

## Open questions

None.
