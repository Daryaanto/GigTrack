---
task: frontend-crud
artifact: review
round: 1
plan_version: 1
reviewed_commit: c5983ee
verdict: changes-requested
---

# Code review: frontend-crud, round 1

## Reviewed

- `git diff main...c5983ee` covers 27 files, +1980 / -74 lines. Clean frontend-crud branch at entry. Diff whitespace check passed.
- Independent Node 22.18.0 runs in the isolated development copy after matching tracked API and web inputs excluding environment examples. API 81 passed, 0 failed, 1 skipped. Vitest 140 passed, 0 failed, 1 skipped. Vite production build passed. No lint script. Emulator regression and browser checks were not run in this review.
- Reviewed the original request, confirmed scope, approved plan and critique, development log, debt register, architecture and standards. Findings below follow from the source and request ordering, without a live browser reproduction.

## Increments

| Increment | Commit | Plan step or finding | Notes |
| --- | --- | --- | --- |
| 1 | `e549a02` | 1. Transport | Same-origin allowlist, role checks and status handling. 113 changed production lines in 3 files. |
| 2 | `363f902` | 2. State | Owner-specific lock and revision invalidation. 128 lines in 2 files. |
| 3 | `650bd0f` | 3. Forms and artists, F1 | Guarded form routes, draft isolation and partial updates. 210 lines in 6 files. |
| 4 | `15b17ff` | 4. Events | Explicit lineup changes and reloadable artist choices. 176 lines in 4 files. |
| 5 | `d46e5c7` | 5. Tickets | Searchable event choice and numeric PATCH comparison. 69 lines in 4 files. |
| 6 | `58ab1e3` | 6. Deletion and integration, F2 | Keeping the write in ReadView survives claim refresh but its status also survives detail changes. 83 lines in 2 production files plus test infrastructure. |

No dependency changes. Shared route generation and reuse of the mutation helper account for the smaller file sets.

## Findings

| ID | Severity | Location | Finding | Rule | Required change |
| --- | --- | --- | --- | --- | --- |
| F1 | major | `web/src/views/CatalogFormView.vue:29-34` | Submit an edit, navigate away and reopen the same edit before PATCH completes. If the new GET returns the old record first, it initializes the disabled form. PATCH success triggers a fresh GET, but the existing baseline prevents the new record from reaching the form. It now shows stale editable values and compares future changes against the wrong baseline. | R1, R10, TEST-1 | Initialize from the post-write read when reopening during a pending mutation, or refresh both baseline and draft while pristine. Preserve dirty drafts and allow recovery on failure. Add a mounted test resolving the old GET before PATCH, then the refreshed GET, and assert the current value and correct next diff. |
| F2 | major | `web/src/views/ReadView.vue:61-63`, `web/src/components/DeleteRecord.vue:27-29` | Confirm deletion of A and navigate to detail B before DELETE settles. Vue reuses ReadView. If B loads first, the new confirmation component receives the still-true saving flag and reports “Deleting B…” even though only A was confirmed. The existing late-delete test resolves DELETE before rendering B. | R10, R11, TEST-1 | Bind the deleting status to the originating resource and ID. Keep the global write lock and avoid attributing another operation to B. Extend the mounted test so B renders before DELETE settles and assert no deletion status for B, no second write and no redirect. |

## Previous findings

First review round.

## Tech debt

- No placeholders or new TODOs requiring a debt entry.
- Accepted as debt in this review, none.

## Decision

Changes requested. Return to task-development for F1 and F2, then repeat independent review before task-testing.
