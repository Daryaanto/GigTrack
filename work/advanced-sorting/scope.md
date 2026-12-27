---
task: advanced-sorting
artifact: scope
version: 1
status: confirmed
branch: advanced-sorting
roadmap_item: new
---

# Task 11 Advanced Multi-Criteria Sorting

## Goal

Let both authenticated roles sort the Events list by one to four independently directed criteria in priority order. This targets the assignment’s five-point advanced multi-criteria sorting bonus, subject to evaluator acceptance.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Preserve basic sorting and the existing default | The first visit shows Date, Earliest first, with all eight existing field and direction combinations available using a single criterion. |
| R2 | Configure priorities and directions | Users can add, change, remove and move criteria, set each direction independently, and reset to Date, Earliest first. |
| R3 | Keep configuration valid | Only unique Name, Date, Type and Venue fields and their supported directions are accepted, with one to four rows and priority defined by array position. Invalid updates leave the last valid selection in place. |
| R4 | Apply lexicographic comparison | Fixtures with tied primary and secondary values prove precedence through four criteria, case-insensitive name and venue comparison, ISO date order, explicit concert and festival order, and ascending raw document ID for complete ties. The source list and its records are preserved. |
| R5 | Retain session-aware sorting | Details, navigation, catalog refresh and successful creates, edits and deletes preserve sorting and reorder the current records. Account changes and browser reload restore the default. |
| R6 | Preserve catalog access and Dashboard behavior | Both authenticated roles can sort, guests encounter the existing guard, mutations remain administrator-only, and the Dashboard keeps its own date and ID ordering. |
| R7 | Provide accessible and responsive controls | Labeled native controls work by keyboard, convey priority, disable invalid actions, and move focus predictably after adding or removing rows. Both themes support ordinary mobile widths without horizontal overflow. |
| R8 | Verify and prepare the student handoff | Focused Vitest, mounted tests and disposable emulator flows cover the acceptance criteria. The report records regression and build results, distinguishes evidence types and provides graphical verification and cleanup steps. |
| R9 | Record architecture and pagination constraints | Active artifacts document the choice and alternatives, full-collection requirement, cursor ordering and indexing or collation considerations for Task 12. |

## Options considered

| Option | Benefits | Trade-off | Decision |
| --- | --- | --- | --- |
| Unified client-side sorting controls with existing Pinia ownership | One configuration works for both basic and advanced sorting and reacts to existing catalog reads | Requires the complete Events collection | Chosen |
| Basic dropdown with expandable advanced controls backed by the same state | Preserves a compact initial toolbar | Two presentations of the same state require additional interaction rules | Deferred |
| API and Firestore ordering | Could establish global ordering before fetching pages | Adds query validation and index work, and raw Firestore text order differs from the current case-insensitive comparison | Revisit in Task 12 |

Sources include the [assignment](https://mihai-gheorghe.gitbook.io/tic/evaluation/individual-assignment), [Vue computed properties](https://vuejs.org/guide/essentials/computed.html), [Pinia state](https://pinia.vuejs.org/core-concepts/state.html) and [Firestore cursors](https://firebase.google.com/docs/firestore/query-data/query-cursors).

## Constraints and impact

- Extend the existing JavaScript sorting module, Pinia catalog store and shared Events read view using the pinned Vue 3.5.48 and Pinia 4.1.1 dependencies. Preserve the existing Express API, Firestore records, rules, authentication and CRUD behavior.
- Name and Venue offer A to Z and Z to A. Date offers Earliest first and Latest first. Type offers Concerts first and Festivals first.
- Two independently testable increments are expected, one for comparison and configuration, and one for the accessible controls and integration. Each targets approximately 300 production lines and at most ten production files. No runtime dependencies are planned.
- Run automated persistence checks on disposable Auth and Firestore emulators. Keep credentials, environment files, cloud verification, paid services and billing outside development and automated tests.
- Scope, plan, independent critique, development, independent review and task testing stay on one branch. The handoff precedes GitOps, final documentation and archiving.

## Out of scope

Pagination and infinite scrolling, filtering, search, real-time updates, Firebase Storage, deployment, full UI redesign, assignment audit, personal catalog features, payments, schema changes and unrelated refactoring.

## Follow-ups

The approved supplementary sequence is recorded in the accompanying roadmap draft for publication through the documentation workflow. Task 12 must apply the full ordered criteria and a unique tie-breaker before limiting each page, and bind the cursor to that order. Review composite index requirements and how to preserve client collation across pages.

## Open questions

None. The student confirmed scope version 1 on 2026-12-27. Planning follows the manual scope commit.
