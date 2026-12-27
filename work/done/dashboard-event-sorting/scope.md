---
task: dashboard-event-sorting
artifact: scope
version: 1
status: confirmed
branch: dashboard-event-sorting
roadmap_item: [dashboard, event-sorting]
---

# Scope for Dashboard & Event Sorting

## Goal

Task 10.a (`dashboard`) gives signed-in users a catalog overview and the next five events. Task 10.b (`event-sorting`) lets them reorder the existing Events list.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Protect /dashboard and its navigation. | User and Admin can enter directly, refresh and traverse history after auth resolves, guests return via safe login, and Home and About remain public. |
| R2 | Count complete collections. | Cards show actual artists, events, concerts, festivals, ticket entries, upcoming and past totals, including confirmed zeros. |
| R3 | Classify calendar dates. | Against a controllable browser-local YYYY-MM-DD, earlier dates are past and today or later is explicitly upcoming across leap days, months and years without timestamp conversion. |
| R4 | Link to relevant records. | Show at most five upcoming events by ascending date then ID with linked name, type, date and venue, plus links to Artists, all Events and Tickets. |
| R5 | Distinguish unavailable data. | Loading and failed reads never imply zero, successful sections remain usable on partial network/API failure, recoverable failures offer retry, and session failure, empty collections and no upcoming events have clear messages. |
| R6 | Synchronize reads safely. | Successful artist, event and ticket writes refresh affected totals and event previews on active or subsequent reads, obsolete replies are ignored and logout or account changes clear protected data. |
| R7 | Offer one labelled native Events selector to both roles. | Users can select and restore earliest first, reverse date order, or sort by name, type or venue in either direction immediately without another request. |
| R8 | Preserve records and links. | Sort a copy by ISO date or case-insensitive English text, break ties by ascending raw ID in both directions and retain every detail destination exactly once. |
| R9 | Keep the selection in Pinia memory. | Navigation and event creation, editing and deletion preserve and reapply the choice, while reload, logout or identity change restore earliest first. |
| R10 | Preserve existing controls and feedback. | Only verified admins can mutate records and existing forms, validation, notices, relationship checks and delete confirmation still work. |
| R11 | Support both themes and narrow layouts. | Dashboard sections and sorting remain legible and keyboard accessible at mobile and desktop widths without horizontal page overflow. |

## Out of scope

No spending or sales assumptions, personal metrics, filtering, configurable secondary keys, pagination, listeners, polling, schema or API changes, new permissions, redesign, deployment or new roadmap work. The ID tie-breaker is internal to basic sorting.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Existing authenticated list reads and Vue computed values | Reuses validation, cancellation and revision tracking | Full transfers and repeated relationship reads grow with catalog size, separate reads are not an atomic snapshot | Chosen for current scale |
| Firestore aggregates behind Express | Smaller payloads | New contract and separate preview query | Rejected |
| Server ordering | Useful with future pagination | Extra round trips and field validation | Rejected |
| Pinia selection | Survives form and detail navigation without modifying notice URLs | Resets on reload | Chosen over local view state or URL preferences |

Sources include [Vue list sorting](https://vuejs.org/guide/essentials/list.html#displaying-filtered-sorted-results), [Pinia state](https://pinia.vuejs.org/core-concepts/state.html) and [Firestore aggregation](https://firebase.google.com/docs/firestore/query-data/aggregation-queries).

## Constraints and assumptions

Keep Vue 3.5.48, Pinia 4.1.1 and Vue Router 5.7.6. Use one read per collection on dashboard entry or revision, retry failed reads selectively and derive all event figures from one response. Use mocked Vitest, mounted Vue with disposable demo-gigtrack Auth and Firestore, Node regression suites and the web build. Exclude cloud credentials and local environment files from automated runs.

## Impact

Medium risk in shared route, session and list behavior. Limit production changes to the web client. Preserve Express authorization and deny-all direct access.

## Split and placeholders

One branch and one eventual PR from main at 68fb660. Independently test and commit each increment in order.

1. Dashboard calculations and calendar boundaries (~60 production lines, 1 file).
2. Dashboard view, protected navigation and read states (~210 lines, 3-4 files).
3. Event ordering, session selection and list control (~110 lines, 3-4 files).

No new dependencies or placeholders. Each increment targets at most 300 production lines and 10 production files.

## Follow-ups

None scheduled. Revisit aggregates and ordering if collections become paginated.

## Open questions

None. The student confirmed version 1 after reviewing the scope summary. Planning follows the manual scope commit.
