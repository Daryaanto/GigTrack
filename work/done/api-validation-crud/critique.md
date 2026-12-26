---
task: api-validation-crud
artifact: critique
round: 1
plan_version: 1
verdict: approved
---

# Plan critique: api-validation-crud, round 1

Independent review of plan v1 at `487e492` against confirmed scope v1 at `e5c309f` on `api-validation-crud`. No previous round or resolutions apply. This review evaluates the design before implementation. No tests or cloud operations were run.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every requirement in scope.md is covered | pass | T1-T3 cover R1-R4. T2-T4 cover R5-R8. T4 and T6 cover R9. T5 covers R10. Emulator guards and offline doubles cover R11. |
| One logical increment at a time, existing behavior preserved | pass | Validation precedes storage. No mutation is exposed until the guarded router lands. The CLI has its own commit. |
| Within the increment budget | pass | Independent production estimates for steps 1-4 are 100-150 lines across 2 files, 120-190 in 1, 90-150 in 2 and 150-250 in 1. Zero new dependencies. The CLI estimate is provisional until restoration and measurement. |
| Testable, essential tests mapped and commands given | pass | The Node test script, integration entry points, withIdentity, T12 and the previous authentication report's port checks exist. T2 checks persisted outcomes and rejects arbitrary race failures. |
| Concise | pass | Under 200 lines with focused examples. |
| Follows project standards | pass | JS-1, API-1 and SEC-1 fit the existing modules, error envelope and verified shared-catalog roles. DATA-1, TEST-1 and GIT-1 are addressed by transactions, separate test evidence and the combined branch. |
| Consistent with architecture | pass | app.js shares authenticate. requireAdmin checks strict true. read-records.js exports isValidId and contains the proposed calendar helper. firebase-admin.js supplies the lazy connection and cleanup. |
| No over-engineering | pass | The three boundaries isolate validation, transactions and HTTP without a new framework or schema. |
| Placeholders recorded with removal conditions | pass | The inherited emulator variable issue has a debt ID, workaround and regression condition. No functional stub is planned. |
| Snippets correct and secure | pass | Raw route matching avoids premature parameter decoding. Transaction reads precede writes. Each dependent mutation reads the parent that a competing deletion must write, including when its reverse query finds no matches. |
| Risks identified | pass | Contention, index availability, direct edits and partial seed batches are bounded explicitly. The existing seed generator and validator exist. CLI flags and behavior remain subject to inspection in step 4. |

## Required changes

None. No blocking findings.

## Suggestions

- **S1 (low, step 3 / T3)** Exercise DELETE with a nonempty text/plain body and with a body lacking Content-Type. express.json can skip both, so verify that the no-body rule prevents the service call independently of parsed JSON.
- **S2 (low, step 2 / T2)** Include a PATCH changing only type on a one-artist concert to festival. Assert 400 and unchanged storage to isolate the merged-record check from ordinary field validation.

## Decision

Approved for Development. Both suggestions are nonblocking. Next: task-development.
