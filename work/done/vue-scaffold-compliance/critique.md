---
task: vue-scaffold-compliance
artifact: critique
round: 1
plan_version: 1
verdict: approved
---

# Plan critique: vue-scaffold-compliance, round 1

Reviewed confirmed scope v1 and plan v1 at `51f12b9` on the clean task branch. This was a static review. Generation, baseline measurements and test outcomes remain unverified.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every requirement in `scope.md` is covered | pass | R1 precedes migration. R2-R3 start the candidate from the complete official output and trace each file through reconciliation and promotion. T1-T6 cover R4-R8. |
| One logical increment; existing behavior keeps working | pass | Promote only the tested candidate after comparison. The router factory, per-app Pinia, read logic, views and both proxies retain their behavior. |
| Within the increment budget (files, lines, dependencies) | pass | The four existing targets total 53 lines. Even full replacement with about 70 lines plus 30 for both new generated configs gives about 153 additions and deletions across six production paths, zero new runtime dependencies. Of 16 tracked web files, eight source files, three tests and the lockfile are unchanged copies. Recount all generated and migrated differences before promotion and split if needed. |
| Testable: essential tests mapped to requirements, commands given | pass | All three jsdom suites exist. The separate read-ui harness explicitly enables the fixture-backed test. Browser checks exercise actual startup, both ports and modes, failure states and navigation before and after migration. |
| Concise: under about 200 lines, snippets only for critical parts | pass | Commands and a short bootstrap illustrate the critical steps. |
| Follows `docs/standards/` (rule IDs) | pass | JS-1 and GIT-1 preserve ESM and history. SEC-1, API-1 and DATA-1 are addressed through isolation, secret review and existing error and reference checks. TEST-1 separates ordinary and emulator results. |
| Consistent with `docs/ARCHITECTURE.md` | pass | Shared Vue plugin, HTML5 history, in-memory theme and Express-only reads remain intact. |
| No over-engineering | pass | Temporary copies and regeneration support provenance. No additional application layer or package is needed. |
| Placeholders recorded, with what removes them | pass | None proposed. Existing debt remains separate. |
| Snippets correct and secure | pass | The router factory accepts no arguments for browser history. The fixture callback receives all three arrays. The existing emulator guard requires demo-gigtrack on 127.0.0.1:8080 and cleanup runs in finally. |
| Risks identified | pass | CLI options require confirmation against pinned help. Test discovery, runtime compatibility, occupied ports, cleanup and evidence of adoption have explicit checks. |

## Required changes

None.

## Suggestions

- Use the same final directory name in two distinct temporary parents for T6 so the package name stays constant during hash comparison.

## Decision

Approved. Next: task-development. Record the original T1-T5 baseline before changing web sources.
