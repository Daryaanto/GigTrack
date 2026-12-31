---
task: catalog-sorting-scroll
artifact: critique
round: 1
plan_version: 1
verdict: approved
---

# Plan critique for catalog-sorting-scroll, round 1

Reviewed confirmed scope v1 and plan v1 on `catalog-sorting-scroll` at `6f7cd2c`. This was a static review. No implementation, tests, emulator sessions or cloud operations were run.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every requirement in scope | Pass | Steps 1–3 cover R1–R6, steps 4–6 cover R7–R12 and the documentation and evidence requirements span all six steps (R13). |
| Logical increments and compatibility | Pass | Six separately testable changes on the requested branch. Seed metadata can precede projection changes. Default paging works before controls land. Existing complete reads remain available. |
| Increment budget | Pass | Independent estimates below include the restored script. No added dependencies. |
| Essential tests and commands | Pass | Verified existing T2–T8 paths and the linked serial commands. T1 uses isolated stubs. T9 distinguishes two browser sessions from mounted tests and records unsupported checks (TEST-1). |
| Concision | Pass | Short examples illustrate boundaries and preserve implementation choices. |
| Standards | Pass | ES modules (JS-1), typed input and safe failures (API-1), existing authorization and isolated credentials (SEC-1), batched relationship checks (DATA-1) and branch history (GIT-1) are preserved. |
| Architecture | Pass | Verified projection, write transaction, page parser, both seed comparison and creation sites, Pinia guards, grouped ticket revisions, observer and Events comparator. Dashboard and selectors remain independent. |
| Over-engineering | Pass | Shared seed helpers remove duplicated logic. One observer and the existing listener suffice. |
| Placeholders | Pass | None planned. The plan records how to track later deferrals. |
| Snippets and security | Pass | The timestamp formatter preserves fractional precision. Typed value and ID anchors match query order. The 5,000-character cap fits the existing store guard. Private rebuild state and stale checks protect publication. |
| Risks | Pass | Covers uncertain POST outcomes, missing ordered fields, index assumptions, separate snapshots, refresh costs and full Events reads. |

## Independent estimate

Approximate changed production lines, excluding tests and documentation.

| Step | Files | Lines | Main cost |
| --- | ---: | ---: | --- |
| 1 | 4 | 160–195 | Restore CLI, redact failures and share seed metadata handling |
| 2 | 3 | 50–85 | Project timestamps and resolve committed creates |
| 3 | 2 | 140–210 | Validate typed cursors and construct queries |
| 4 | 6 | 105–160 | Carry preferences through guarded reads and controls |
| 5 | 2 | 145–220 | Rebuild, retry and rebind continuation |
| 6 | 5 | 160–235 | Criteria, focus, slicing and observer lifecycle |

The sibling backup matches the full SHA-256 in step 1. The target script was absent at review time. The reported historical migration remains independently unverified.

## Required changes

None.

## Suggestions

- In T4, include an empty legacy artist name at a page boundary. The current decoder requires every segment to be nonempty. Only the name segment should allow zero bytes.
- In T6, fail page two twice and exercise manual retry. Check that the retained first 40 rows stay mounted until the entire replacement succeeds and that the next append uses the replacement cursor.

## Decision

Approved. Next phase is `task-development`. The student owns commits.
