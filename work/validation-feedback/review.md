---
task: validation-feedback
artifact: review
round: 1
plan_version: 1
reviewed_commit: d8d20ff
verdict: changes-requested
---

# Code review: validation-feedback, round 1

## Reviewed

- `git diff main...d8d20ff` covered 22 files, +925 / -91 lines. The task branch was clean and the development log was done. The whitespace check passed.
- The production build passed with 68 modules. API tests had 81 passes, zero failures and one skip. Vitest had 193 passes, zero failures and one skip. No lint command exists.
- I verified source hashes against the isolated demo copy and checked its example fixtures. My escalated run was interrupted. The parent agent launched the review rerun and I inspected review1api.log, review1web.log and review1build.log. These counts exclude separate emulator runs. Browser and cloud checks were outside this review.

## Increments

| Increment | Commit | Plan step or finding | Notes |
| --- | --- | --- | --- |
| 1 | `64b932d` | 1. Collect validation results | Conforms. Checks complete prices, dates, selection availability and partial updates. |
| 2 | `093bf0a` | 2. Integrate accessible fields | Conforms. Mounted tests check timing, linked errors, focus and reset. |
| 3 | `aa20d5f` | 3. Recover from failures | See F1. The existing HTTP contract and relationship refresh are preserved. |
| 4 | `a9715f6` | 4. Coordinate feedback across routes | Notice ownership, dismissal, interrupted navigation and the nine mounted operation checks match the plan. F1 affects recovery across a claim refresh. |

All four increments fit their budgets. No dependencies, backend changes or undocumented scope changes were introduced.

## Findings

| ID | Severity | Location | Finding | Rule | Required change |
| --- | --- | --- | --- | --- | --- |
| F1 | major | `web/src/api.js:71,95` | If a dispatched POST loses its response or JSON decoding fails during a same-account claim refresh, both catch paths call blocked() while rolePending is true. This returns forbidden. Even if the administrator claim resolves successfully, useMutation receives a denial and hides the catalog inspection link. Retrying can duplicate a committed creation. | R6, R8, TEST-1 | Preserve cancellation and confirmed privilege loss while resolving pending claims before classifying these failures. Test both rejection paths during a deferred same-account refresh. Verify uncertainty guidance, catalog inspection, draft retention and one POST when admin access remains. |

## Previous findings

None. This is the first review.

## Tech debt

- Every placeholder has a corresponding TODO and debt entry. No placeholders were added.
- No findings were accepted as debt.

## Decision

Changes requested. Resolve F1 and repeat independent code review before Task Testing.

Next: task-development
