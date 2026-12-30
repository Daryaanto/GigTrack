---
task: ui-ux-polish
artifact: critique
round: 1
plan_version: 1
verdict: approved
---

# Plan critique: ui-ux-polish, round 1

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every requirement in scope.md is covered | pass | A–D cover R1–4, E–I cover R5–8, J–K cover R9–10 and T1–T8 plus L cover R11–14. H1–H3 and I implement the confirmed R15–18 exception. |
| One logical increment at a time, existing behavior preserved | pass | The shell keeps App.vue's keyed RouterView and claim handling. H1 adds the response before H3 requires it. H2 limits the additional revision dependency to useCatalogRead. |
| Within increment budget | pass | My estimates are 40–90 lines for H1, 60–120 for H2, 200–300 each for B2, C, E2 and I, and roughly 80–300 each for the remaining rows. I count 1–8 production files per planned feature step including manifests and font assets, up to 10 for L. Only B1 adds a runtime package. Apply the planned split rule to actual diffs. |
| Testable, essential tests mapped and commands given | pass | Existing test and integration entry points match the plan. T6 checks projections and read counts, T7 isolates timing and stale responses, T8 requires two sessions, actual screenshot inspection and keyboard checks. |
| Concise | pass | Under 200 lines with two short examples. |
| Follows docs/standards/ | pass | JS-1 module style, API-1 validation, DATA-1 parent checks, SEC-1 server authorization, TEST-1 separate evidence and GIT-1 single reviewed branch are preserved. |
| Consistent with docs/ARCHITECTURE.md | pass | readRecords already resolves unique parents for visible tickets. checkParents already validates the transaction's event and artists. Neither response path needs another query. Dashboard and editor useRead calls keep their existing dependencies. |
| No over-engineering | pass | Shared presentation components serve repeated layouts. The existing session listener, counters and Vue watcher suffice. |
| Placeholders recorded with removal conditions | pass | Deterministic local artwork is a deliverable. Optional src supports future Storage work. No temporary implementation is proposed. |
| Snippets correct and secure | pass | The helper selects four fields from a validated event and takes the projected ticket. The revision pair distinguishes either counter changing and is evaluated within the existing batched watcher. |
| Risks identified | pass | The plan addresses late baselines, cached snapshots, stale reads, live refresh costs, dialog behavior, fixture changes, rollout order and emulator isolation. |

## Required changes

None.

## Suggestions

- Count both license texts when sizing A2. If the combined diff grows too large, land font assets and their declarations together before the remaining control styles.
- For T7, distinguish one combined snapshot flush from a local write acknowledgement followed by a separate flush. catalogRealtime.acknowledge dispatches immediately. Record those timings separately when interpreting browser request counts.

## Decision

Approved for development against confirmed scope v2. This was a static review of plan v1, the brief, project guidance, source and test paths. No implementation or test execution was performed.

Next: task-development
