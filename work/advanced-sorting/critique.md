---
task: advanced-sorting
artifact: critique
round: 1
plan_version: 1
verdict: changes-requested
---

# Plan critique for advanced-sorting, round 1

Reviewed plan `b09692f` against confirmed scope `287bad3` and the code on `advanced-sorting`.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every scope requirement is covered | Fail | The product design covers R1–R7 and the architecture notes cover R9. The verification plan leaves R5 reload and R7 browser-only behavior without a definite execution path under R8. |
| One logical increment at a time and existing behavior keeps working | Pass | The temporary key adapter preserves the current store and view until the controls and preference migrate together. `useRead` and Dashboard sorting remain independent. |
| Within the increment budget | Pass | Independent estimate of 75–110 changed production lines in one file for increment 1 and 215–280 in four files for increment 2. Test changes add no production files or runtime dependencies. |
| Essential tests mapped to requirements and commands given | Fail | The Vitest targets, emulator entry point and archived regression commands exist. T4's fixture ownership and T5's acceptance evidence need clarification. |
| Follows `docs/standards/` | Pass | The split fits JS-1, preserves API-1, DATA-1 and SEC-1 boundaries and honors the student's manual Git workflow under GIT-1. TEST-1 findings are listed below. |
| Consistent with `docs/ARCHITECTURE.md` | Pass | Events sorting stays on the complete validated list, with auth generation and catalog revision preserving their existing responsibilities. |
| Concise and free of over-engineering | Pass | The plan is under 200 lines. One comparator, one store preference and one controls component fit the requirements. |
| Placeholders recorded with removal conditions | Pass | Increment 2 removes the compatibility adapter and its temporary tests. |
| Snippet is correct and secure | Pass | The direction applies only to the current field comparison. Raw ID stays ascending. The comparator runs after configuration validation and reads records already validated at the catalog boundary. |
| Risks identified | Fail | The pagination risks are explicit. The integration plan misses the current fixture tracker limitation. |

## Required changes

| ID | Status | Severity | Plan section | Problem and required change |
| --- | --- | --- | --- | --- |
| C1 | Open | Medium | Files and Verification T4 | `web/test/ReadIntegration.test.js` tracks successful POSTs in a map keyed by resource. Another Events POST overwrites the earlier ID, and the cleanup loop can only delete the remaining ID. `api/integration/read-fixtures.js` cleans documents created through its own fixture helper. Specify how every additional tied fixture will be tracked and removed even when an assertion fails, while preserving the existing linked CRUD cleanup. Either use the parent fixture helper for the extra ties and keep Admin writes in the CRUD scenario, or track extra Admin-created IDs separately with failure-safe cleanup. Update the file list if the former requires changing the fixture entry point. R8, TEST-1. |
| C2 | Open | Medium | Verification T3 and T5 | Identity changes and a fresh Pinia instance cover reset logic, but the plan has no explicit browser reload assertion with the same signed-in account. Browser checks are conditional even though real keyboard navigation, focus and layout at narrow widths in both themes are acceptance outcomes. Specify a real-browser run using a four-row configuration at 360 px in both themes, including keyboard actions and focus, and verify that reloading with the same signed-in account restores Date, Earliest first. Identify the archived Chromium workflow or an equivalent student verification path and require the test report to mark any unrun checks as pending. R5, R7, R8, TEST-1. |

## Suggestions

- Include a sparse array in the malformed configuration cases so a validation loop that skips empty entries cannot admit one.
- When asserting Dashboard preview order from the tied fixtures, use explicit expected link IDs. The current integration helper checks totals and preview length, while the pure Dashboard tests already handle date and ID ties.

## Decision

Changes requested. Revise the plan through `task-planning` and return the new version for independent critique before development.
