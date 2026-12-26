---
task: frontend-crud
artifact: scope
version: 1
status: confirmed
branch: frontend-crud
roadmap_item: [entity-form, frontend-crud]
---

# Scope: Entity Forms & Frontend CRUD

## Goal

Task 8.a adds reusable create and edit forms. Task 8.b lets administrators manage the entire shared catalog through GigTrack while regular users retain read-only access.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Share create and edit behavior. | Each form opens blank or prefilled with all editable values and relationships, blocks duplicate saves, preserves drafts on recoverable failure and cancels without writing. |
| R2 | Validate artists. | Only a nonblank name can be submitted. |
| R3 | Validate events. | Require nonblank name and venue, a real YYYY-MM-DD date and exactly one distinct artist for a concert or two or more for a festival, including four or more and changes of type. |
| R4 | Validate tickets. | Require one existing event and submit a positive finite numeric price including decimals. |
| R5 | Select relationships by name. | Searchable choices support 100 artists and 300 events, show event date and venue, prevent duplicate artists and handle loading, empty, failed and unavailable options without manual ID entry. |
| R6 | Preserve usable layouts. | Labeled keyboard-accessible inputs, Save, Cancel, status and error feedback remain usable on mobile and desktop in both themes. |
| R7 | Restrict controls and routes (TD-authentication-2). | Only resolved admins see list Add and detail Edit/Delete or open forms, guests get safe login returns and regular users get access denied on direct form visits. |
| R8 | Preserve navigation. | For each collection, /actions/new and /:id/edit under its list path support direct loads, refresh, history and missing targets without shadowing detail IDs or changing public and fallback routes. |
| R9 | Reuse authenticated Express writes. | Each collection uses current-token same-origin POST (201), nonempty changed-fields-only PATCH (200) without IDs and bodyless DELETE (204) for seeded and new records. |
| R10 | Synchronize via Pinia. | Successful saves show feedback and the saved detail, and revisiting lists, details and lookups reflects changes without a browser reload or stale response overwrites. |
| R11 | Confirm restrictive deletion. | Identify the target, allow cancellation, prevent repeat submission, return to the refreshed list on success and keep the detail visible with a dependency explanation on 409. |
| R12 | Fail safely. | Missing records, changed references, 400, 401, 403, 404, server and network failures show safe actionable feedback without false success. |
| R13 | Isolate sessions. | Logout, identity changes and loss of admin access invalidate obsolete operations and remove unauthorized state and controls, including during claim resolution. |
| R14 | Verify integration and regressions. | Record mocked and mounted tests, linked CRUD persistence, restrictive deletion and read-only access on disposable emulators, existing API, auth, rules, read, transaction, CRUD and seed suites and the web build separately. |

## Out of scope

- Task 9 advanced feedback, Task 10 dashboard and sorting, pagination, infinite scroll, redesign, deployment, Storage, live updates, ownership, commerce, schema, auth, backend and configuration changes.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Dedicated guarded routes | Existing guards and history, no collision with an ID of new | Longer create URL | Chosen over dialogs requiring focus and history management |
| Local Vue drafts and filtered native controls | Accessible without dependencies | Explicit selection checks | Chosen over a form library |
| Pinia actions with invalidation and refetch | Fresh related data, no competing cache | Additional reads | Chosen over optimistic cross-list updates |

Sources: [Vue forms](https://vuejs.org/guide/essentials/forms.html), [Router meta](https://router.vuejs.org/guide/advanced/meta.html), [Pinia actions](https://pinia.vuejs.org/core-concepts/actions.html).

## Constraints and assumptions

Keep Vue 3.5.48, Vue Router 5.7.6, Pinia 4.1.1 and Firebase 12.6.0 as pinned. Express remains authoritative. Use only disposable demo-gigtrack services for persistence tests, no cloud credentials, local environment edits or cloud operations.

## Impact

Medium risk across web API, catalog state, routes, read views, forms and tests including the emulator harness. Keep session, authorization and data contracts intact.

## Split and placeholders

One branch and eventual PR. Test and commit independently in order: authenticated transport, Pinia catalog operations and read synchronization, shared guarded forms with artists, events with artist selection, tickets with event selection, confirmed deletion and linked integration coverage. Expose controls only for finished flows. Split further before exceeding about 300 production lines, 10 production files or one new runtime dependency per increment. No new dependencies planned.

## Follow-ups

Preserve roadmap order and future scopes. Stop after independent review and Task Testing for student GUI verification before GitOps, final docs and archiving.

## Open questions

None. The student confirmed version 1 on 2026-12-26. Planning follows the manual scope commit.
