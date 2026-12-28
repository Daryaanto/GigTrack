---
task: realtime-updates
artifact: scope
version: 1
status: confirmed
branch: realtime-updates
roadmap_item: realtime-updates
---

# Task 13 — Real-Time Updates

## Goal

An administrator's changes to Artists, Events, and Tickets appear in another signed-in session without a page reload. Firestore delivers the change notification and the authenticated Express API serves the catalog. This targets the assignment's five-point Firestore listener bonus.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Publish committed changes | Each successful Express POST, PATCH, or DELETE advances only its collection's counter in the same Firestore transaction, including the first write to an empty metadata path. Rejections publish nothing, and concurrent commits lose no increments. |
| R2 | Limit direct Firestore access | Signed-in Users and Admins can listen to `catalog_metadata/versions`. Guests cannot read it, browsers cannot list metadata or write it, and all direct catalog reads and writes remain denied. Existing Express and Admin SDK authorization, validation, and relationship checks pass. |
| R3 | Refresh affected views | Both roles see updated lists, details, dashboard statistics and upcoming events, and relevant relationship choices. A remotely deleted detail shows the existing missing-record state. An unrelated change does not reload the active data. |
| R4 | Preserve list behavior | A relevant change restarts the Artist or Ticket cursor traversal from page one, ignores stale page responses, and keeps subsequent infinite scroll duplicate-free. Events retain complete-list sorting and existing list preferences during refresh. |
| R5 | Preserve edit and save behavior | Remote updates retain unsaved form inputs and refresh relevant choices. The current user's successful CRUD keeps existing feedback and navigation, with a matching snapshot causing no duplicate refresh and an intervening remote change still observed. |
| R6 | Own the listener per session | Authentication starts at most one listener, navigation and same-account token refresh keep it singular, identity change or logout detaches it, and obsolete callbacks and API results cannot affect the new session. |
| R7 | Reconcile startup, bursts, and reconnects | Initial loading avoids a duplicate GET in the normal case and cannot miss a concurrent committed change. Missing metadata is safe, rapid changes coalesce, reconnect reconciles missed versions, and listener failure leaves ordinary browsing usable with a bounded or event-driven recovery path. |
| R8 | Verify and hand off | Mocked tests, disposable emulator tests, and an isolated two-session browser run cover the end-to-end notification and refresh path. The report records all regression and build results, resource impact, limitations, and manual rule publication and verification steps. |

## Options considered

| Option | Benefit | Trade-off and decision |
| --- | --- | --- |
| One metadata document with three counters | One subscription, exact-path authenticated read, and one extra write inside the existing CRUD transaction | **Choose.** A shared document receives every API mutation, so the client must identify the affected counter and concurrent commits need coverage. |
| One metadata document per collection | Independent write locations and independent change notifications | Requires multiple document subscriptions or a metadata collection query. The shared document gives this application a narrower rules surface and one subscription. |
| Listeners on catalog documents or queries | Firestore supplies changed records directly | Requires browser access to the catalog and creates another read path alongside Express. Outside the requested access model. |

Sources include the [assignment bonus criteria](https://mihai-gheorghe.gitbook.io/tic/evaluation/individual-assignment), [Firestore snapshot lifecycle](https://firebase.google.com/docs/firestore/query-data/listen), [atomic transactions](https://firebase.google.com/docs/firestore/manage-data/transactions), [document get and query list rules](https://firebase.google.com/docs/firestore/security/rules-query), and [read and write pricing](https://firebase.google.com/docs/firestore/pricing).

## Constraints and impact

- Use the installed Firebase Web 12.6.0 and Admin 13.6.0 SDKs. Store three numeric counters only and initialize them as needed through Express writes. Console edits, seeding, and other writes outside the API do not publish notifications.
- Keep one branch, artifact set, and eventual PR. Plan separately testable increments for transaction and rules, listener and session invalidation, and consumer behavior. Budget approximately 300 production lines and at most ten production files per increment, with zero new runtime dependencies planned.
- Changes touch Express CRUD transactions, Firebase configuration and rules, Pinia session and catalog lifecycle, and existing list, detail, dashboard, and form read paths. The shared read paths make identity and pagination regressions the main risks.
- Use disposable Auth and Firestore emulators and synthetic data for automated persistence checks. The student controls Git writes and any cloud rule publication. Complete independent plan critique, independent code review, and Task Testing, then pause for student browser verification before GitOps.
- Use the requested Task 13 title. The current repository roadmap lists this feature under Task 15. `realtime-updates` identifies the same feature for this workflow.

## Out of scope

Cloud deployment, billing or IAM changes, data migration, storage and uploads, new indexes or services, polling, alternate runtime modes, new sorting or pagination features, UI redesign, assignment auditing, personal catalog features, and unrelated refactoring.

## Open questions

None. The student confirmed scope version 1 on 2026-12-28.
