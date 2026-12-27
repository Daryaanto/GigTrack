---
task: advanced-sorting
artifact: critique
round: 2
plan_version: 2
verdict: approved
---

# Plan critique for advanced-sorting, round 2

Reviewed plan `bc8420a` against confirmed scope `287bad3`, round-one critique `6dc4180` and the code on `advanced-sorting`.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every scope requirement is covered | Pass | The product design covers R1–R7. T5 explicitly covers reload and browser-only behavior, T6 covers the handoff, and the architecture notes cover R9. |
| One logical increment at a time and existing behavior keeps working | Pass | The temporary key adapter preserves the current store and view until the controls and preference migrate together. `useRead` and Dashboard sorting remain independent. |
| Within the increment budget | Pass | Independent estimate of 75–110 changed production lines in one file for increment 1 and 215–280 in four files for increment 2. Test changes add no production files or runtime dependencies. |
| Essential tests mapped to requirements and commands given | Pass | The Vitest targets, emulator entry point and archived regression commands exist. T4 and T5 specify fixture cleanup and browser evidence. |
| Follows `docs/standards/` | Pass | The split fits JS-1, preserves API-1, DATA-1 and SEC-1 boundaries and honors the student's manual Git workflow under GIT-1. T5 distinguishes evidence and marks unrun checks pending under TEST-1. |
| Consistent with `docs/ARCHITECTURE.md` | Pass | Events sorting stays on the complete validated list, with auth generation and catalog revision preserving their existing responsibilities. |
| Concise and free of over-engineering | Pass | The plan is under 200 lines. One comparator, one store preference and one controls component fit the requirements. |
| Placeholders recorded with removal conditions | Pass | Increment 2 removes the compatibility adapter and its temporary tests. |
| Snippet is correct and secure | Pass | The direction applies only to the current field comparison. Raw ID stays ascending. The comparator runs after configuration validation and reads records already validated at the catalog boundary. |
| Risks identified | Pass | The plan addresses pagination limits, cleanup of additional Events fixtures and unavailable browser tooling. |

## Required changes

| ID | Status | Severity | Plan section | Resolution |
| --- | --- | --- | --- | --- |
| C1 | Resolved | Medium | Verification T4 | T4 tracks every extra Admin-created Event ID in a dedicated Set as soon as the POST succeeds. The cleanup attempts every deletion in a finally block and surfaces failures. Extra events have no dependent tickets. The existing per-resource map and child-first cleanup in `ReadIntegration.test.js` remain available to the linked CRUD scenario. R8, TEST-1. |
| C2 | Resolved | Medium | Verification T5 | T5 identifies the archived Chromium checks and requires keyboard use of four rows, focus and overflow checks at 360 px and desktop widths in both themes, and a reload while the same account stays signed in. If the run is blocked, the report records the blocker and pending criteria with graphical steps. R5, R7, R8, TEST-1. |

## Suggestions

- The revision also adopts both round-one suggestions. Increment 1 and T1 cover sparse arrays, and T4 requires explicit expected Dashboard preview links.
- Keep the extra fixture cleanup inside a scope that can obtain an Admin token, including when a User assertion fails. The existing integration test revokes Admin and signs out after its CRUD checks.

## Decision

Approved. Both prior findings are resolved and the revised plan introduces no required changes. Development can start through `task-development`.
