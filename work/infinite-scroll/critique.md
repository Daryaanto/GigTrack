---
task: infinite-scroll
artifact: critique
round: 3
plan_version: 4
verdict: approved
---

# Independent plan critique for Task 12, round 3

Reviewed plan v4 at `d7866a715e426b005f05c8defae0e0924f14c0db`, the previous critique at `ac0742e`, and the confirmed scope at `abb875f8d92e8ec43d1b1305b2cb2b5980208048`. The checkout was clean at the reviewed plan commit. This round reviewed the committed plan diff, the student's reference decision and the reported native and browser probe evidence. It did not repeat the probes or run application or emulator tests.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Scope coverage | Pass | R3 preserves the student-approved Task 11 Chromium reference for bounded values. Other requirements retain the designs accepted in round 2. |
| Safe implementation increments | Pass | Legacy and key-writing states preserve the existing paths until the project and index checks allow activation. |
| Increment size and dependencies | Pass | The plan budgets each increment, includes the generated lines, and limits the change to one pinned runtime dependency. Verify actual counts before each increment commit. |
| Testable with evidence mapped to requirements | Pass | The plan names cases, files, commands and environments; it separates query limits, emulator behavior, browser results and cloud readiness. |
| Concise plan | Pass | The plan remains under 200 lines. |
| Project standards and architecture | Pass | Auth-first input validation, repository data invariants, safe errors and separate integration evidence remain explicit. |
| Appropriately scoped complexity | Pass | The two-partition merge meets existing type semantics and bounded reads; complete relationship lookups remain scoped to forms. |
| Placeholders and removal criteria | Pass | Readiness modes define access during rollout and the checks required to switch readers. |
| Critical query paths and cursor safety | Pass | Earlier source-level cursor verification stands. Bounds, version binding, canonical validation and worst-case proxy requests are covered in the plan. |
| Risk controls | Pass | Library compatibility, index inventory, migration and rollback checks are explicit. Real cloud changes remain separately gated. |

## Findings and resolutions

| ID | Status | Resolution evidence |
| --- | --- | --- |
| C1 | Resolved in round 3 | The student chose the archived Task 11 browser, Chromium 140.0.7339.16, as the canonical reference after its ordering diverged from Node 22.18.0/ICU 77.1. The plan pins ICU4C 74.2 and Koffi 3.5.1 and identifies the no-cost upstream Windows and Linux paths. The planning probe recorded 16,900 matching comparison signs from ICU 74.2.0.0 against actual Chromium and included the known divergent pair. The plan requires browser-derived expected fixtures and blocks readiness on mismatch. The finite probe gives planning feasibility evidence. Linux loading, application clean installation, and integrated Chromium parity have separate verification gates. |
| C2 | Resolved | The affected event counts and upcoming preview share one read-only transaction. The installed SDK supports `Transaction.get` with both `AggregateQuery` and `Query`. Readiness-specific legacy behavior, local date inputs, cancellation and post-mutation refresh are specified. |
| C3 | Resolved | `legacy`, `key-writing` and `ready` distinguish writes and readers. A writer handoff, update-time preconditions, recomputed source-key coverage checks and rollback sequencing address stale and missing keys. Seed equality preserves unknown-field and business-data conflict detection, and allows only known derived fields. |
| C4 | Resolved | The deterministic generator specifies one index per generated line, allocates approximately 86 lines in the increment, and has canonical coverage tests. The plan estimates 79 event definitions plus one Dashboard preview before remote inventory and requires separately authorized inventory, readiness, storage and backfill checks. |
| C5 | Resolved | The test matrix specifies files, commands and representative cases, including all 632 sort configurations in deterministic coverage, actual partial cursor queries, safe malformed and oversized inputs, observer cleanup and cancellation, and emulator/browser/production evidence categories. |

## Prior finding C1 evidence

For `Intl.Collator('en', { sensitivity: 'accent' })`, round 2 directly observed a tie between U+13430 and U+113E1 in Node 22.18.0/ICU 77.1 and a strict ordering in Node 22.11.0/ICU 75.1. The v4 planning report establishes that archived Chromium puts U+13430 first and that the pinned ICU 74.2 key comparison agrees. The student's selected reference resolves which order to preserve. Expected Unicode signs must come from the selected browser even when the host Node runtime disagrees.

## Suggestions

- Add tie fixtures in which type is in the middle and the two partitions have equal prefixes that straddle the page boundary. Include both directions when asserting that the previous partition resumes strictly after the prefix while the later partition resumes inclusively.
- Keep the versioned collator compatibility fixture in the repository so the clean-install and browser parity checks exercise the same data. The verified Windows library can stay outside the workspace while the project records its expected version and path configuration.
- During readiness integration, test that an unrelated 503 or missing index after activation leaves the bounded error path visible instead of falling back to the full Events collection.

## Decision

Approved for Development on plan v4. C1–C5 are resolved. Count each increment before committing and retain the recorded Linux, browser, emulator, index inventory and cloud readiness gates. No Git writes or cloud operations were performed during this critique.
