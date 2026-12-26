---
task: frontend-crud
artifact: critique
round: 1
plan_version: 1
verdict: approved
---

# Plan critique: frontend-crud, round 1

Independent review of plan 6fc3d3e against confirmed scope 109ffb7 and the Task 8.a and 8.b request on `frontend-crud`. No previous round. This is a source and plan review. Implementation and test results remain pending.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every requirement in `scope.md` is covered | pass | Steps 3–5 cover R1–R6, the guard and route changes cover R7–R8, steps 1–3 and 6 cover R9–R13, and T7–T8 cover R14. |
| One logical increment; existing behavior keeps working | pass | Six independently testable increments as requested. Transport and state preserve apiGet and useRead before any new controls appear. Each resource enables both guarded routes together. |
| Within the increment budget (files, lines, dependencies) | pass | Independent estimates in step order, production lines/files, are 130/3, 165/2, 295/6, 275/6, 140/6 and 155/3. No new dependencies. Step 3 has little headroom. Apply the planned count and split before committing. |
| Testable: essential tests mapped to requirements, commands given | pass | Api, AuthNavigation, ReadView and ReadIntegration tests exist. The read-ui runner starts the mounted suite, which already grants and revokes emulator admin access. Explicit opt-in protects seed browse. The referenced authentication report defines Confirm-FreePorts. |
| Concise: under about 200 lines, snippets only for critical parts | pass | 165 lines including test commands. Only authorization and PATCH diff logic are sketched. |
| Follows `docs/standards/` (rule IDs) | pass | JS-1 modules and async actions, SEC-1 server enforcement, API-1 sanitized failures, DATA-1 checked relationships, TEST-1 separate evidence and GIT-1 student-controlled history. |
| Consistent with `docs/ARCHITECTURE.md` | pass | Existing per-app Pinia, accessRedirect, token observer and same-origin Express boundary are retained. The planned methods, fields and statuses match write-router.js, catalog-validation.js and write-records.js. |
| No over-engineering | pass | Local drafts and native selectors address the requested dataset. One revision counter avoids duplicate caches. |
| Placeholders recorded, with what removes them | pass | No new placeholders. T3 and T6 cover TD-authentication-2. Unrelated cloud configuration debt stays separate. |
| Snippets correct and secure | pass | Use the stated signed-out check before the role guard and the stated post-await checks throughout. Ordered array comparison works for these allowlisted scalar and ID-array fields. |
| Risks identified | pass | The plan distinguishes dispatched writes from UI cancellation, handles same-UID claim refresh separately from generation changes and accounts for uncertain responses. |

## Required changes

None.

## Suggestions

- Include an edit fixture with surrounding spaces in an unchanged name or venue. The API accepts those values. Comparing a trimmed draft with a raw baseline could inadvertently PATCH an untouched field.
- Exercise same-UID refresh during confirmed deletion too. Hiding controls while claims resolve can unmount DeleteRecord before the server replies. Check that the detail still recovers after 204 without showing stale feedback on another route.

## Decision

Approved. Development can start after the student commits this critique.

Next: task-development
