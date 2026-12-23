---
task: read-functionality
artifact: scope
version: 1
status: confirmed
branch: read-functionality
roadmap_item: [read-api, read-views]
---

# Scope: Read functionality

## Goal

Browse artists, events and tickets stored in the local Firestore Emulator and follow their relationships through GigTrack.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Task 4.a — Read API (`read-api`): list each collection. | GET /api/{artists,events,tickets} returns 200 JSON arrays with document IDs and approved fields, including [] for an empty collection. |
| R2 | Read one resource by document ID. | GET on each collection path plus /:id returns 200 with one matching object, 404 for absence or 400 for an invalid path segment, with JSON errors. |
| R3 | Preserve valid relationships (DATA-1). | Events retain artistIds and tickets retain eventId, while an invalid or dangling relationship causes the affected read to return a generic JSON 500. |
| R4 | Keep reads local and fail safely (API-1). | Missing configuration, an unavailable emulator or a failed read returns a bounded JSON 500 without internal details, while health remains available. |
| R5 | Task 4.b — Read Views (`read-views`): expose list and detail routes. | Users can navigate to /artists, /events and /tickets, open /:id details under each, and follow event-to-artist and ticket-to-event links. |
| R6 | Fetch through Express only. | Each view shows loading followed by populated content, an empty list, a missing record message or a safe error as applicable, and late responses cannot replace newer results. |
| R7 | Preserve existing behavior. | Home, About, unknown URLs, history, theme toggling and reset, port validation, request logging, health and all direct client denials still pass regression checks. |
| R8 | Verify real reads with isolated fixtures. | Tests exercise Express and the UI against temporary emulator records and remove only their own records afterward. |

## Out of scope

- Persistent seed data, authentication, writes, forms, dashboard, sorting, filtering, cloud access and changes to security rules.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Existing Admin connection, Express GET and Vue fetch after navigation | Reuses the emulator guard and supports immediate loading feedback | Requires proxy configuration locally | Chosen |
| Browser Firestore SDK | Direct queries | Denied by rules and bypasses Express | Rejected |
| Fetch before navigation | Data ready on arrival | Delays navigation and complicates loading feedback | Rejected |

Sources: [Firestore reads](https://firebase.google.com/docs/firestore/query-data/get-data), [Vue Router data fetching](https://router.vuejs.org/guide/advanced/data-fetching.html), [Vite proxy](https://vite.dev/config/server-options.html#server-proxy).

## Constraints and assumptions

- The roadmap names the tasks without specifying fields. Proposed top-level collections use document IDs as strings. Artists have name, events have name, type (concert or festival), date (YYYY-MM-DD), venue and artistIds (string array), and tickets have eventId and price (number). Only these fields and the actual document ID are public. No assumed currency.
- Node 22.12+ on 22.x, Express 5, Firebase Admin 13.6.0, Vue 3, Vue Router 5, Pinia 4 and Vite 8. Keep the existing theme store and use relative /api requests.
- Only synthetic local data on demo-gigtrack at 127.0.0.1:8080. Admin bypasses rules. Reads are unauthenticated until Task 6 and unsuitable for private or cloud data.

## Impact

- Code areas touched: Express routing and storage reads, Vue navigation, router, views, Vite proxy and tests.
- Blast radius: medium because the API and UI share a new data contract.
- Increment budget: estimated separately below, subject to planning and independent critique.

## Split and placeholders

One branch and artifact set, with one implementation commit per independently tested increment. Task development explicitly records multiple increments. Each must fit near 300 production lines, at most 10 production files and one new runtime dependency.

1. Task 4.a — Read API: approximately 160 production lines in 3 files, no new runtime dependencies. Verify independently with HTTP and emulator tests.
2. Task 4.b — Read Views: approximately 220 production lines in 6 files, no new runtime dependencies. Verify with controlled responses and the running API.

No placeholders planned. Reassess any overrun before implementation.

## Follow-ups

- Task 5 — `seed-data` and Task 6 — `authentication` remain separate roadmap items.

## Open questions

- None. No prior field specification exists. The model above is the initial contract for Tasks 4.a and 4.b.
