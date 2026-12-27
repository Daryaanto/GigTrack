---
task: infinite-scroll
artifact: critique
round: 1
plan_version: 2
verdict: changes-requested
---

# Independent plan critique for Task 12, round 1

Reviewed plan commit `5d6bb8e8f8d27fdc01ca91f1d04f6d09cc133c0b` and scope commit `abb875f8d92e8ec43d1b1305b2cb2b5980208048` against the task brief, project standards, implementation, and installed Firestore SDK. This round involved source and API verification. No application or emulator tests were run.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every scope requirement is covered | Fail | All features are represented, but R3, R7, and R8 require the decisions below before implementation. |
| Increments leave a working application | Fail | The boundary between legacy readers, derived writers, migration, and paginated readers needs explicit behavior. |
| Within increment budget | Fail | Individual estimates fit on paper, but generated index configuration lacks a countable format and independently testable landing step. |
| Testable, with evidence mapped to requirements | Fail | The coverage grid lacks actual test paths, commands, and sufficient cross-partition cases. |
| Concise plan | Pass | The plan is 96 lines and focuses on the application and migration paths. |
| Follows project standards | Fail | API-1 validation and authorization are addressed. DATA-1 and TEST-1 need specific migration, seed and verification rules. |
| Consistent with architecture | Pass with conditions | Existing array reads and relationship selection remain valid. The selected Dashboard aggregation architecture needs consistent event reads. |
| Avoids unnecessary complexity | Pass | Two partitions are sufficient for both valid event types, and full parent lookups preserve the current form search without a second relationship API. |
| Placeholders and removal criteria | Fail | The readiness switch has no defined states, defaults, gates or behavior during an overlapping rollout. |
| Query and cursor design is correct and secure | Pass with conditions | The global anchor proof holds. Request length, parse behavior and validation need executable cases. |
| Risks identified | Pass | Version skew, migration, index quota, cloud authorization and concurrent catalog modifications are identified. |

## Verified design points

- The installed Admin SDK's `Query.createCursor` accepts fewer cursor values than `orderBy` fields, and `startAt` and `startAfter` set opposite cursor inclusivity. The Firestore wire API explicitly allows a position prefix. Across the opposite type partition, a row is later exactly when the pre-type prefix is later, or when that prefix ties and its constant type is later. The cursor must query all or skip the partition when there is no pre-type prefix. The proof does not depend on reading the anchor document after it was returned. [StructuredQuery](https://firebase.google.com/docs/firestore/reference/rest/v1/StructuredQuery)
- Bounded `limit + 1` queries in each relevant partition suffice because a candidate omitted from one partition already has at least `limit + 1` earlier candidates in that partition alone. The maximum query result is 42 event documents at size 20, before separate projection and relationship reads. Two partitions can re-read lookahead candidates. The complexity and cost report should distinguish returned records, primary documents, related document reads and potentially billed index-entry scans.
- The 79 collection-scope event ordering definitions plus one Dashboard preview imply 80 expected composites before any existing cloud inventory. A full-width top-level `events` document name is 1,524 bytes. The two ICU keys contribute at most 2,048 bytes, the two UTF-16BE ID fields at most 3,000 bytes, and type, date and composite overhead add 52 bytes, for approximately 6,624 bytes per maximum-size entry using the documented formula. Even 80 such entries account for approximately 518 KiB per event before existing indexes, below 8 MiB per document. At the historical 300 events this deliberately pessimistic estimate is approximately 152 MiB before existing storage. The plan should carry these bounds and deployment prerequisites into the quota assessment. [Firestore size formula](https://firebase.google.com/docs/firestore/storage-size) · [Firestore quotas](https://firebase.google.com/docs/firestore/quotas)
- Existing forms call `useRead({ resource: parent })` independently of list view state. Keeping the bare array contract retains the complete chooser data and existing edit values. Existing details and both roles can continue through the existing authenticated read router.

## Required changes

| ID | Section | Problem | Required change |
| --- | --- | --- | --- |
| C1 | Indexed keys and R3 | The plan postpones a central feasibility requirement to the first implementation increment. The Windows DLL inspected so far has a different ICU version from the reference Node runtime, and no supported pinned distribution or validated Windows binding is identified. Finite parity fixtures cannot establish exact collation across unrelated ICU releases. | Before Development, name the pinned Node and ICU library/data profile, Windows and Linux artifact sources and versions, and the zero-cost provisioning and verification path. Run a small API feasibility check outside production code on the available Windows host to establish matching symbols, collation configuration and key parity with the declared reference. Establish an explicit reference/browser parity criterion and how a version mismatch blocks readiness. Keep unexecuted platform verification explicit. If the technical fit remains unproven, record the blocker instead of approving Development. |
| C2 | Dashboard and R7 | Independent total, upcoming and filtered count requests can produce impossible values under CRUD. For example, total events can return zero before a create and upcoming can return one after it, yielding a negative past count. Before the new index or keys are ready, the new route also has no defined behavior. | Use a shared read snapshot for the dependent event totals and preview, or equivalent consistent arithmetic. The installed SDK supports `Transaction.get(AggregateQuery)` and a read-only transaction. Define response, auth/cancellation, legacy Dashboard continuity before readiness, and tests for post-mutation refresh and event partitions. Keep the existing date-only local-day input and ascending ID ties. |
| C3 | Rollout and DATA-1 | The trigger for derived writes, reader availability, and safe rollback is underspecified. Current `seed-store.js` does strict document equality and would either reject previously seeded rows on reruns or ignore a real conflict if all extras were stripped. A version migration with concurrent legacy writers can make a readiness check stale. | Define fresh or legacy, key-writing, and reader-ready behavior and a supported target guard for each. State the default when ICU or readiness is unavailable and whether the client uses the legacy UI or displays explicit migration-required feedback; retain the bounded-only path when enabled. Explain writer handoff, production index readiness, exclusive or conditional backfill, and how verification prevents missing, mixed-version or stale keys when readers are enabled. Compare canonical business fields and only authorized derived keys for seed reruns, preserve create-only conflict detection, and cover API writes, PATCH, local and cloud seed paths, rollback and conflicting changes. |
| C4 | Index and increment budget | Estimated totals do not account precisely for the generated JSON, and a generic instruction to split it will not split a single large file across independent functional increments. The deployment check currently rests on an unverified cloud inventory. | Name the generator and its test and define a line-budgeted format, for example one generated configuration entry per line while keeping the generator readable. State total definitions and byte/storage assumptions, count the generated artifact honestly, and split source and generated output into useful testable changes if needed. Require a student-run or explicitly authorized read-only inventory and quota check before deployment, preserve unrelated remote indexes, and account for separate deployment and backfill costs. |
| C5 | Implementation and verification, TEST-1 | The plan template calls for concrete file paths, commands and test mapping. The present grid groups requirements without specifying fixture files or how to demonstrate the two-partition proof, request limits, observer lifecycle, or integration suite coverage. | Specify the planned files and commands using the existing Node, Vitest, emulator and browser workflow. Cover all comparator configurations in a deterministic merge/cursor test and a focused emulator matrix with type first, middle and last, absent, both directions, ties, exact page boundaries and deleted anchors. Include size and duplicate/malformed query cases, worst-case GET cursor through the local proxy, roles, legacy API shape, fail-safe outputs, measured bounded reads, relationship choices beyond page one, Dashboard counts, and stale responses after sort, CRUD, auth and unmount. Distinguish executed emulator, real browser and production index evidence. |

## Suggestions

- Keep catalogue read authorization and Vue request cancellation in the existing helpers. Deriving an event order key does not require the browser to embed ICU or the API's native dependency.
- For a maximum-size cursor, carrying the two binary ID segments and optional criteria in one binary envelope avoids nested base64 growth. Document the permitted encoded length and behavior for malformed bounds, including any impossible ID encoding.

## Decision

Changes requested. Return to `task-planning`, address C1–C5, and obtain another independent critique before Development. No cloud changes or Git writes were performed during this critique.
