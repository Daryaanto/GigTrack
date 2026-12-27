---
task: infinite-scroll
artifact: critique
round: 2
plan_version: 3
verdict: changes-requested
---

# Independent plan critique for Task 12, round 2

Reviewed plan v3 at `22b14631b4472f939f6675e1c69e2890505d3f32`, the prior critique at `65f4423`, and the confirmed scope at `abb875f8d92e8ec43d1b1305b2cb2b5980208048`. The checkout was clean at the reviewed plan commit. The round reviewed the documented Windows probes, inspected the installed Firestore SDK, and directly compared the archived and proposed Node collators. It did not rerun the native probes or execute application or emulator tests.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Scope coverage | Fail | The proposed oracle changes R3 comparison semantics relative to the archived Task 11 test runtime. Other scope coverage passes. |
| Safe implementation increments | Pass | Legacy and key-writing states preserve the existing paths until the project and index checks allow activation. |
| Increment size and dependencies | Pass | The plan budgets each increment, includes the generated lines, and limits the change to one pinned runtime dependency. Verify actual counts before each increment commit. |
| Testable with evidence mapped to requirements | Pass | The plan names cases, files, commands and environments; it separates query limits, emulator behavior, browser results and cloud readiness. |
| Concise plan | Pass | The plan remains under 200 lines. |
| Project standards and architecture | Pass | Auth-first input validation, repository data invariants, safe errors and separate integration evidence remain explicit. |
| Appropriately scoped complexity | Pass | The two-partition merge meets existing type semantics and bounded reads; complete relationship lookups remain scoped to forms. |
| Placeholders and removal criteria | Pass | Readiness modes define access during rollout and the checks required to switch readers. |
| Critical query paths and cursor safety | Pass | Earlier source-level cursor verification stands. Bounds, version binding, canonical validation and worst-case proxy requests are covered in the plan. |
| Risk controls | Pass | Library compatibility, index inventory, migration and rollback checks are explicit. Real cloud changes remain separately gated. |

## Round 1 findings and resolutions

| ID | Status | Resolution evidence |
| --- | --- | --- |
| C1 | Blocking | Native binding feasibility is demonstrated for ICU 75.1. However, the proposed oracle is Node 22.11.0 with ICU 75.1 and CLDR 45, while the actual archived Task 11 automation used Node 22.18.0 with ICU 77.1 and CLDR 47. The two comparators demonstrably disagree for valid names. |
| C2 | Resolved | The affected event counts and upcoming preview share one read-only transaction. The installed SDK supports `Transaction.get` with both `AggregateQuery` and `Query`. Readiness-specific legacy behavior, local date inputs, cancellation and post-mutation refresh are specified. |
| C3 | Resolved | `legacy`, `key-writing` and `ready` distinguish writes and readers. A writer handoff, update-time preconditions, recomputed source-key coverage checks and rollback sequencing address stale and missing keys. Seed equality preserves unknown-field and business-data conflict detection, and allows only known derived fields. |
| C4 | Resolved | The deterministic generator specifies one index per generated line, allocates approximately 86 lines in the increment, and has canonical coverage tests. The plan estimates 79 event definitions plus one Dashboard preview before remote inventory and requires separately authorized inventory, readiness, storage and backfill checks. |
| C5 | Resolved | The test matrix specifies files, commands and representative cases, including all 632 sort configurations in deterministic coverage, actual partial cursor queries, safe malformed and oversized inputs, observer cleanup and cancellation, and emulator/browser/production evidence categories. |

## Required change

| ID | Evidence | Required change |
| --- | --- | --- |
| C1 | The archived Task 11 report identifies Node 22.18.0 and Chromium `140.0.7339.16`. The installed archived Node executable reports ICU 77.1. On Windows this round directly evaluated `new Intl.Collator('en', { sensitivity: 'accent' }).compare(String.fromCodePoint(0x13430), String.fromCodePoint(0x113e1))`. The proposed Node 22.11.0/ICU 75.1 returned `-1`, and the archived Node 22.18.0/ICU 77.1 returned `0`. A later criterion or the ID can therefore determine order on the archived runtime while the proposed runtime orders by name first. |
|  |  | Keep the actual Task 11 Node/ICU profile as the comparison reference, establish the pinned native binding against that profile, and include this directly verified divergence in the parity fixtures. Verify the archived Chromium runtime against the same case and pinned behavior. If the archived profiles disagree, identify the compatibility limit and obtain explicit student approval for selecting a canonical profile before representing it as exact Task 11 preservation. The student's approval of bounded indexed values covers the length constraint, while this finding involves comparison of values that fit within it. |

## Suggestions

- Add tie fixtures in which type is in the middle and the two partitions have equal prefixes that straddle the page boundary. Include both directions when asserting that the previous partition resumes strictly after the prefix while the later partition resumes inclusively.
- Keep the versioned collator compatibility fixture in the repository so the clean-install and browser parity checks exercise the same data. The verified Windows library can stay outside the workspace while the project records its expected version and path configuration.
- During readiness integration, test that an unrelated 503 or missing index after activation leaves the bounded error path visible instead of falling back to the full Events collection.

## Decision

Changes requested. Return to Planning for C1 and obtain independent verification of the revised comparison profile before Development. C2–C5 are resolved. No Git writes or cloud operations were performed during this critique.
