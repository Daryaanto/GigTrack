---
task: ui-ux-polish
artifact: scope
version: 2
status: confirmed
branch: ui-ux-polish
roadmap_item: ui-ux-polish
---

# Scope: Task 14 — Electric Night

## Goal

Give every GigTrack route a cohesive, responsive music discovery experience while retaining Tasks 0–13 and the existing cloud footprint.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Centralize the supplied palettes, typography, spacing, controls and motion. | New visitors see dark at first paint, light and dark selections survive reload and navigation, and blocked storage leaves a usable theme. |
| R2 | Brand the shell, footer, favicon, titles and error pages with original local artwork. | Horizontal desktop and expandable mobile navigation show active routes and appropriate account, role, theme, Admin and logout actions, with Escape, focus return and close on navigation. |
| R3 | Redesign Home, About, Login and Register. | Cinematic and editorial public pages expose no catalog data, and responsive split forms preserve validation, role defaults, safe returns and accessible password visibility. |
| R4 | Build reusable local artwork and optional image support. | Stable ID variants, alt text, loading, cropping, lazy loading where appropriate and failure fallback work for square artists, 16:10 event cards, 16:9 details, panoramic banners and 3:4 auth art. |
| R5 | Redesign Dashboard and live feedback. | The Events CTA, seven real metrics, independent retries and up to five chronological upcoming cards retain local-day and tie rules, and only server-confirmed updates show success with failure and retry handled separately. |
| R6 | Present responsive Artist and Ticket cards. | Long names, ticket identity, linked event information and unchanged numeric prices remain readable through cursor loading, manual continuation, retry and live resets. |
| R7 | Present Events as dated cards with venue and text type badges. | Keyboard and touch users can inspect, add, remove, direct, reorder and reset one to four criteria with unchanged client ordering, tie-breaks and session behavior. |
| R8 | Redesign all three details. | Data, IDs, relationship links, artwork or ticket layout, back links and authorized actions remain usable through refresh, missing records and remote deletion. |
| R9 | Restyle Admin verification and all six editors. | Guarded actions, labeled fields, searchable relationship choices, selection summaries, cardinality, price validation, linked errors, draft retention, submission and cancellation preserve existing behavior. |
| R10 | Unify feedback and deletion. | Skeletons, progress, empty states, safe errors, retries, dismissible notices and focused confirmation dialogs preserve cancellation, pending, conflict, uncertain write and session semantics. |
| R11 | Preserve access and data boundaries. | Regression checks verify guards, CRUD, stale response protection and listener cleanup without duplicate listeners, polling, repeated lookups or cross-account data. |
| R12 | Target WCAG 2.2 AA practices. | Verify keyboard flows, names, focus, contrast, status announcements, touch targets and reduced motion, recording manual coverage limits. |
| R13 | Inspect real browser renders in both themes. | At 320, 375, 390, 768, 1024, 1440 and 1920 px, inspect screenshots and fix overflow, overlap, clipping, distortion and inaccessible controls across representative routes and states. |
| R14 | Deliver reviewed, tested increments. | Independent critique and review approve their respective artifacts, both regression suites, new tests, disposable emulator checks and production build pass, and the report separates evidence, limitations and manual verification steps. |
| R15 | Extend ticket responses using validated event data. | Contract documentation and regression tests cover full and paginated lists, detail, POST and PATCH retaining id, eventId and price plus a response-only event object with name, venue, date and type, with zero extra Firestore reads per request. |
| R16 | Lead ticket cards and details with event names. | Direct visits show the name, venue, date, type and price without relying on cached events or using document IDs as primary labels. |
| R17 | Refresh only active ticket lists and details on event changes. | Two authenticated emulator sessions verify automatic updates after event edits, with simultaneous event and ticket changes coalesced into one refresh and no new reads for inactive views, Dashboard ticket totals or editors. |
| R18 | Bound and document refresh costs. | Tests verify Task 13 listener and event counter reuse, stale-response rejection, cursor reset, infinite scroll and draft retention without new listeners, polling, background requests or relationship queries, and documentation explains extra reads from active refreshes. |

## Out of scope

- Cloud changes, Storage, uploads, credentials, rules, indexes, schema changes, backend changes beyond R15, server sorting, new search or filters, commerce, ownership, invented data, audit, deployment and unrelated corrections.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Vue components, CSS tokens, local SVG and selected Lucide icons | Fits existing views and keeps assets local | Requires interaction testing | Chosen |
| Full UI kit | Ready-made widgets | Adds styling and dependency overhead | Rejected |
| Per-ticket event requests | Names on cold visits | Repeats relationship reads as lists grow | Rejected |
| Reuse validated events in ticket responses | Consistent names without extra lookups | Event edits can trigger an active ticket refetch | Approved |

Sources: [Vue accessibility](https://vuejs.org/guide/best-practices/accessibility.html), [Lucide Vue](https://v0.lucide.dev/guide/packages/lucide-vue-next), [WAI navigation](https://www.w3.org/WAI/ARIA/apg/patterns/disclosure/examples/disclosure-navigation-hybrid/), [WAI dialogs](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/).

## Constraints and assumptions

- Retain pinned Vue 3.5.48, Router 5.7.6, Pinia 4.1.1 and Firebase 12.6.0. Prefer licensed local Space Grotesk and Inter with system fallbacks. Use disposable demo-gigtrack only for integration.
- Student performs all Git writes. Use fresh phase sessions, one branch and eventual PR. Stop after successful testing for visual approval before GitOps.

## Impact

- High presentation impact across web entry, shell, stores, shared components, views, assets and tests. Limit API work to the additive ticket projection, regression tests and contract documentation. Existing readRecords batches event lookups and checkParents retrieves the event in the write transaction. Never persist the projection or change accepted write fields, authorization, DELETE behavior or version semantics.

## Split and placeholders

Keep the application working after each increment by migrating consumers progressively. Split further around 300 production lines, at most ten production files and one new runtime dependency per increment.

A tokens and persistence → B branding and navigation → C artwork and shared states → D1 public pages → D2 authentication → E Dashboard and live status → F Artists → G1 Events → G2 sorting → H1 ticket response and contract → H2 active ticket refresh → H3 ticket cards → I details → J1 Admin and editors → J2 relationship controls → K notices and dialogs → L accessibility and responsive refinements. Record actual sizes, files, tests and screenshots.

## Follow-ups

- During post-GitOps documentation, keep Tasks 0–13 intact and order Task 14 UI/UX, 15 optional Firebase Storage, 16 Assignment Compliance Audit, 17 Complete Deployment.

## Open questions

- None. The student confirmed Option B and explicitly approved the limited event-triggered refresh in R17–R18.
