---
task: validation-feedback
artifact: scope
version: 1
status: confirmed
branch: validation-feedback
roadmap_item: validation-feedback
---

# Task 9 — Validation Feedback

## Goal

Administrators can correct catalog drafts, understand every write outcome and decide when to retry safely.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Validate on blur or completed selection and on Save. | Pristine forms stay quiet, invalid submissions show all applicable errors and send nothing, corrections update feedback immediately and changing record or mode resets it. |
| R2 | Validate names and event details. | Artist and event names and venues reject blank text, and events require concert or festival and a real YYYY-MM-DD date including valid past dates. |
| R3 | Validate event lineups. | Concerts require exactly one available artist and festivals two or more distinct available artists including four or more, with explicit guidance on type changes and unrelated values preserved. |
| R4 | Validate tickets. | Require an available event and a nonempty finite positive numeric price, accepting decimals and rejecting invalid text before conversion. |
| R5 | Recover from 400 and stale choices. | Preserve drafts, show safe form guidance for unstructured responses, refresh related choices and associate confirmed unavailable selections with their controls so correction and resubmission work. |
| R6 | Handle session and permission failures. | Existing 401 recovery stays bounded, 403 explains denial, regular users retain read access only and logout, identity or privilege changes clear unauthorized drafts and notices. |
| R7 | Handle missing targets and blocked deletes. | A 404 offers catalog navigation without recreating data and a 409 preserves the detail and explains which dependencies to reassign or remove first. |
| R8 | Guide safe recovery. | Server, service, network and malformed responses give safe guidance, preserve recoverable drafts and offer catalog inspection before manual retry of ambiguous writes without automatic POST replay. |
| R9 | Coordinate pending writes. | Delayed saves and deletes announce progress, block repeated or conflicting actions, restore controls on settlement and ignore obsolete responses after navigation or session changes. |
| R10 | Confirm each operation once. | Each of nine successful mutations shows one dismissible operation-specific notice at its destination until dismissed or left, and failures produce no success notice. |
| R11 | Make feedback accessible. | Labeled controls expose linked error text and invalid state, invalid submission focuses the first invalid control or summary, and keyboard focus, live feedback and non-color cues work across themes and mobile layouts. |
| R12 | Verify the complete flow. | Record Node, Vitest, mounted UI, disposable emulator and build results covering seeded edits, invalid input, persistence, stale reference correction, blocked then successful deletion, read-only access and all requested regression suites. |

## Out of scope

Future roadmap features, redesign, schema or business rule changes, new auth features, configuration fixes, cloud writes, deployment and cascade deletion.

## Options considered

| Option | Benefit | Cost | Decision |
| --- | --- | --- | --- |
| Extend catalogForm and Vue field bindings | Multiple actionable errors with existing drafts | Explicit timing and focus logic | Chosen over browser popups or a new form library |
| Keep the single error string API and recheck relationships | Preserves Task 7 clients and tests without parsing messages | An extra lookup after rejection and generic guidance for unexplained 400s | Chosen over optional field metadata because refreshed choices identify stale references independently |
| Extend Pinia notices and useMutation | Existing route and identity checks, user-controlled dismissal | Destination must consume the notice once | Chosen over a separate timed toast queue |

Sources include [Vue form bindings](https://vuejs.org/guide/essentials/forms.html), [ARIA invalid state](https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-invalid) and [native constraints](https://developer.mozilla.org/en-US/docs/Web/HTML/Guides/Constraint_validation).

## Constraints and assumptions

Use Vue 3.5.48, Router 5.7.6 and Pinia 4.1.1. Express authorizes and validates every write. Use existing authenticated requests, partial PATCH and disposable demo-gigtrack emulators. Keep credentials and local environment files out of tests and commits.

## Impact

Medium risk across web forms, relationship picker, API client, catalog store, mutation handling, delete confirmation, read views and tests. Session isolation and delayed responses need regression coverage.

## Split and placeholders

One branch and eventual PR. Independently test and commit shared validation, accessible form integration, request failure and relationship recovery, then pending and destination feedback with integration coverage. Split further before exceeding approximately 300 production lines, ten production files or one new runtime dependency per increment. No dependencies or placeholders planned.

## Follow-ups

Record decisions and limitations in active artifacts. Stop after independent review and Task Testing for student GUI verification before GitOps and final documentation.

## Open questions

None. The student confirmed version 1 on 2026-12-27. Planning follows the manual scope commit.
