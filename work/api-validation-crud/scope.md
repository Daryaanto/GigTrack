---
task: api-validation-crud
artifact: scope
version: 1
status: confirmed
branch: api-validation-crud
roadmap_item: [api-validation, api-crud]
---

# Scope — API Validation & CRUD

## Goal

Task 7.a — API Validation (`api-validation`) precedes Task 7.b — API CRUD (`api-crud`). Administrators can maintain the shared catalog through Express while both signed-in roles can browse it.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Validate JSON and identifiers on the server. | Malformed JSON, invalid route IDs, non-object payloads, incomplete creates, empty patches, unsupported fields and supplied IDs fail with 400 without writes. |
| R2 | Validate the resulting record on creation and partial update. | Reject incorrect types, blank names or venues, impossible or misformatted YYYY-MM-DD dates, unsupported event types and nonfinite or nonpositive numeric prices with 400. |
| R3 | Enforce event and ticket references. | Return 400 for invalid, blank or missing references, duplicate artists, concerts without exactly one artist or festivals with fewer than two distinct artists, and accept four or more valid festival artists. |
| R4 | Gate all nine mutations before parsing input (TD-authentication-1). | Missing, invalid and expired tokens yield 401, regular users get 403 despite spoofed claims, and only verified boolean admin true permits writes regardless of record origin. |
| R5 | Support POST /api/{collection} and PATCH /api/{collection}/:id for artists, events and tickets. | POST returns 201 with a Firestore-generated ID and PATCH returns 200 with the same ID and omitted fields preserved, with both bodies matching subsequent detail GETs. |
| R6 | Support DELETE /api/{collection}/:id without cascades. | Referenced artists and events return explanatory 409 errors, while independent tickets and unreferenced parents return empty 204 responses and subsequent GETs return 404. |
| R7 | Preserve consistency across concurrent API writes. | Emulator races between dependent creation or reassignment and parent deletion leave no dangling links, and unrelated documents remain unchanged. |
| R8 | Preserve safe HTTP errors. | Missing update or delete targets return 404 and unexpected storage failures return 500 using the existing single error string envelope without internal details. |
| R9 | Preserve current clients and security controls. | Both roles can read seed and new records on all six GET routes, health remains public, and authentication, admin verification, frontend, rules and emulator seed regressions pass. |
| R10 | Integrate the student's cloud seed CLI separately. | Isolated tests verify deterministic validated Faker data, cloud-only Admin access, read-only dry run, explicit matching project confirmation, preflight, create-only batches, safe reruns, conflict refusal, unrelated data preservation, sanitized failures and cleanup. |
| R11 | Isolate verification. | Automated persistence checks use disposable demo-gigtrack emulators with credential and target guards, and cloud CLI tests use doubles with no real Firebase operations. |

## Out of scope

No ownership, migrations, UI changes, future roadmap work, role changes, configuration fixes, cloud execution, deployment, GitOps or final documentation updates.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| PATCH with reusable field checks | Preserves omitted values and reuses ID/date checks | Requires validating merged state | Chosen over PUT replacement and a new schema dependency |
| Transactional parent reads and indexed dependency queries limited to one match | Protects links without extra fields or scans | Contention can cause retries or failure | Chosen over separate checks and blind batches |
| Restrictive deletion | Protects existing dependent records | Requires explicit reassignment or child removal | Chosen over cascade or orphaning |

Sources: [Express JSON parsing](https://expressjs.com/en/5x/api.html#express.json), [PATCH](https://www.rfc-editor.org/rfc/rfc5789), [transactions and batches](https://firebase.google.com/docs/firestore/manage-data/transactions), [isolation](https://firebase.google.com/docs/firestore/transaction-data-contention), [single-field indexes](https://firebase.google.com/docs/firestore/query-data/index-overview).

## Constraints and assumptions

Keep Express 5 and firebase-admin 13.6.0. Preserve path IDs and existing fields only. The generator's three-artist ceiling is seed-specific. Use default array-contains indexing on artistIds and equality indexing on eventId. Direct administrative edits and concurrent seed runs are outside API transaction guarantees.

## Impact

High impact because the API gains persistent mutations. Changes cover api/src, api/scripts/seed-cloud.js and backend tests. No new dependencies planned.

## Split and placeholders

One branch and one eventual PR. Separate tested commits for shared validation, transactional catalog operations, protected HTTP routes and cloud seed integration. Keep routes unmounted until consistency and authorization checks are in place. Each increment targets 300 production lines or fewer, at most ten production files and at most one runtime dependency.

## Follow-ups

Record TODO(TD-api-validation-crud-1) in the Development debt log. The cloud validator rejects inherited FIREBASE_EMULATORS_PATH even though it does not redirect connections. Clear it only in the launching shell as a workaround. Keep the validator unchanged.

## Open questions

None.

## Student confirmation

The student approved version 1 on 2026-12-26. Next step after the scope commit is task-planning.
