---
task: firestore-setup
artifact: scope
version: 1
status: confirmed
branch: firestore-setup
roadmap_item: [firestore-connection, firestore-rules]
---

# Scope: Firestore setup

## Goal

Developers can verify an Express-side Firestore connection locally and prove that direct client access is denied, without cloud credentials or live resources.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | 3.a — Configure the server-only Admin SDK through the environment. | With a disposable demo project and loopback emulator configured, a standalone check uses the reusable API connection to read a missing document successfully without writing data. |
| R2 | 3.a — Prevent accidental cloud access. | Missing or unsafe check settings or an unavailable emulator cause a bounded, nonzero failure with a safe diagnostic and no cloud fallback. |
| R3 | 3.a — Protect credentials. | A developer can run the check from a secret-free example, Git ignores local settings and credential files for the documented setup, and no secret enters client code or logs. |
| R4 | Both — Preserve existing behavior. | Without Firebase settings, the API still serves its constant public health response, backend and frontend regression suites pass and the web build succeeds. |
| R5 | 3.b — Block all direct client access. | With the checked-in rules loaded, anonymous and simulated signed-in clients receive permission-denied for get, list, create, update and delete, covering top-level and nested paths. |
| R6 | 3.b — Verify the access boundary. | The Admin check still succeeds under the same rules, and the rules suite fails if the emulator is unavailable or access is allowed. |

## Out of scope

- Cloud provisioning, deployment, live data, authentication, seed data, read APIs, CRUD and UI changes. Temporary emulator test fixtures only.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Admin SDK and separate client rules tests | Matches the Express boundary and tests both access paths | Requires emulator tooling | Chosen |
| Direct browser SDK access | Client can query storage directly | Conflicts with blocked browser access | Rejected |
| Admin-only tests | Fewer test dependencies | Cannot prove client denials | Rejected |

Sources: [Emulator](https://firebase.google.com/docs/emulator-suite/connect_firestore), [IAM and rules](https://firebase.google.com/docs/firestore/security/get-started), [rules tests](https://firebase.google.com/docs/rules/unit-tests), [Admin SDK releases](https://github.com/firebase/firebase-admin-node/releases), [CLI releases](https://github.com/firebase/firebase-tools/releases).

## Constraints and assumptions

- Use a disposable demo project and loopback only for verification. Cloud Admin access relies on Application Default Credentials and IAM. Server libraries bypass rules, so future API operations must enforce authorization (SEC-1).
- Use compatible Node and Java versions. Report emulator checks separately from unit tests (TEST-1). Local checks cannot establish cloud IAM permissions.

## Impact

- API configuration, connection check, ignore patterns, emulator configuration, rules and tests. Medium risk because incorrect targeting could contact live storage.

## Split and placeholders

One branch, artifact set and planned PR (GIT-1). Each increment has its own tests and implementation commit. Preliminary production estimates include configuration and exclude generated lockfile lines. Planning and independent critique must check each against approximately 300 lines, at most 10 files and one new runtime dependency.

1. Task 3.a: `firestore-connection` — Firestore Connection. Estimate 120 lines, 6 files, one runtime dependency (firebase-admin). Verify the Admin check independently.
2. Task 3.b: `firestore-rules` — Firestore Rules. Estimate 40 lines, 3 files, no new runtime dependency. Use development-only client test tooling and repeat the Admin check.

No placeholders planned. Keep the health endpoint independent of storage.

## Follow-ups

- Existing roadmap tasks 4.a, 5, 6 and 7.b retain read APIs, seeding, authentication and CRUD respectively.

## Open questions

- None
