---
task: seed-data
artifact: critique
round: 1
plan_version: 1
verdict: approved
---

# Plan critique: seed-data, round 1

Reviewed plan v1 against confirmed scope v2 on `seed-data` at `f43a179`. This is a design review. Implementation and test results remain to be verified.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every requirement in `scope.md` is covered | pass | Steps 1–2 and T1–T4 cover R2–R6, including strict UTC dates and reproducibility. Steps 3–4 and T5–T10/T12 cover R1 and R7–R11. Step 5 and T11/T13/T14 cover R12–R14. |
| One logical increment at a time, existing behavior keeps working | pass | The confirmed split gives an independently testable offline generator followed by the guarded CLI. Neither increment changes startup, HTTP behavior, Vue, rules or schema. |
| Within the increment budget (files, lines, dependencies) | pass | My estimate for I1 is 150–200 lines for parsing, generation and validation plus 20–35 for both package files. I2 needs about 70–95 CLI lines, 95–135 storage lines and 1–3 manifest lines. Each touches three production files with zero new runtime dependencies. Count actual additions and deletions, including any I2 lock changes. |
| Testable, essential tests mapped to requirements, commands given | pass | Offline tests distinguish invalid input from storage failures. Disposable runs isolate default writes, recovery, browsing and existing regressions. T10's 900 persisted documents follow from the first three acknowledged batches. T11's first ticket links to the first event and its first artist as required by `web/test/ReadIntegration.test.js`. |
| Concise, under about 200 lines, snippets only for critical parts | pass | 155 lines with short date and commit examples. |
| Follows `docs/standards/` (rule IDs) | pass | JS-1 modules, DATA-1 relationship checks, SEC-1 credential protection, API-1 safe diagnostics, TEST-1 separate evidence and GIT-1 verified manual history are addressed. |
| Consistent with `docs/ARCHITECTURE.md` | pass | Verified the guard and opener in `firestore.js`, projection and connection exports in `read-records.js`, Express app export, fixture isolation and Vitest launcher. The [assignment](https://mihai-gheorghe.gitbook.io/tic/evaluation/individual-assignment) calls for a population script at stage 5. The existing ID links support the views without copying the example's category schema. |
| No over-engineering | pass | Injectable storage supports deterministic failure tests. Full preflight serves conflict detection across collections. Existing mounted tests need no frontend changes. |
| Placeholders recorded, with what removes them | pass | None. Later documentation and GitOps are explicitly outside this phase. |
| Snippets correct and secure | pass | UTC round trip rejects normalized invalid dates. [Faker v9 guidance](https://v9.fakerjs.dev/guide/usage) supports a pinned seed and fixed time basis. [WriteBatch.create](https://cloud.google.com/nodejs/docs/reference/firestore/latest/firestore/writebatch) fails the atomic batch on an existing path. Counters advance only after acknowledgement. |
| Risks identified | pass | The plan addresses unknown commit outcomes, partial progress, accumulated datasets, concurrent inserts, emulator isolation and the UI fixture size limit. Concurrent parent edits remain an explicit assumption. |

## Required changes

None.

## Suggestions

- Preserve the existing version 2 API lockfile format if npm proposes a migration. Check both dependency sections before counting the I1 diff.
- For T3, include a reference one day inside each four-digit year boundary. Capping an offset to the available days preserves both date directions wherever possible. At the absolute endpoints only one direction exists.

## Decision

Approved. Development can start after the student records this critique.

Next: task-development
