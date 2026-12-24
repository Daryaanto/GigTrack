---
task: authentication
artifact: scope
version: 1
status: confirmed
branch: authentication
roadmap_item: authentication
---

# Scope — Task 6, Authentication and role-based access control

## Goal

Users can register, sign in, browse the shared GigTrack catalog and sign out. A trusted operator can grant or revoke administrator privileges for an existing Firebase UID. Task 6 demonstrates the administrator boundary before catalog writes arrive in Task 7.

## Requirements and acceptance evidence

| ID | Requirement | Acceptance criterion and evidence |
| --- | --- | --- |
| R1 | Explicit Firebase environments | Configuration tests verify that emulator mode uses demo-gigtrack and loopback Auth (9099) and Firestore (8080), cloud mode uses an explicitly identified project and backend ADC, missing or mixed settings fail safely, cloud rejects emulator tokens, and Auth and Firestore reuse the server Admin app. |
| R2 | Express authentication | node:test exercises Bearer parsing, missing, empty, malformed, invalid, expired and wrong-project credentials, controlled infrastructure errors, minimal verified identity, and credential-free logs and responses. |
| R3 | Shared catalog reads | Both verified roles can read all six artist, event and ticket list/detail endpoints with existing response and missing-record contracts, while guests get 401 and health stays public and independent of Firestore availability. |
| R4 | Separate administrator authorization | A minimal GET /api/auth/admin endpoint verifies the boolean admin claim after authentication, returns 401 to guests, 403 to regular users, and succeeds for verified admins even though request-supplied roles have no effect. |
| R5 | Trusted role assignment | A standalone operator-run Admin SDK command grants or removes the admin claim for an existing UID while preserving unrelated claims, validates mode and target, and permits cloud execution only after explicit student authorization and target validation. |
| R6 | Firebase email/password UX | Mocked Vitest tests and real emulator evidence cover registration as a regular user, login, logout, accessible validation and errors, password confirmation, loading and duplicate submission prevention, with no role selector or public role assignment endpoint. |
| R7 | Pinia session and role state | Tests show initialization waits for Firebase, one token-state observer updates identity and strict boolean admin status, Firebase-managed browser session persistence survives refresh, and sign-out or identity changes invalidate protected and in-flight state. |
| R8 | Navigation policy | Tests cover public Home and About, guest-only Login and Register, protected catalog routes, a small admin verification page with role-aware navigation and access-denied behavior, safe internal return destinations, direct access, refresh, claim changes, logout and the catch-all route. |
| R9 | Centralized API requests | Tests verify that current SDK tokens travel as Bearer headers on fixed relative protected API paths, stay off external URLs and query strings, and missing or expired auth is handled without an infinite retry while existing proxy, PORT and view behavior survive. |
| R10 | Firestore boundary and seed compatibility | Disposable emulator runs prove direct client reads and writes are denied for guests and both roles, Admin reads succeed, and the unchanged emulator-only Faker workflow produces 100 artists, 300 events and 600 tickets with a duplicate-free rerun and existing recovery protections. |
| R11 | Real integration and revocation evidence | Isolated emulator accounts exercise registration, login, authenticated reads and relationships, session restoration and logout, then demonstrate grant and removal with newly issued tokens, unchanged claims on previously issued unexpired tokens, and backend rejection of client role spoofing. |
| R12 | Credential and cloud safeguards | Review verifies private backend credentials stay outside source and browser bundles, HTTPS is required in deployment, cloud setup is documented for student execution, and any authorized cloud smoke checks are reported separately from emulator results. |
| R13 | Assignment and handoff evidence | Plan and test report trace these IDs to the official Stage 6 requirements, distinguish mocked, emulator, cloud and unexecuted checks, and capture decision rationale, workflow reviews, manual demonstration and exact PowerShell setup and shutdown commands. |

## Decisions and alternatives

| Decision | Alternatives and trade-offs |
| --- | --- |
| Shared catalog and admin-only modifications | Owner-scoped reads would hide shared and seeded records. Unrestricted shared access omits a privilege boundary for writes. Ownership-based modifications require owner metadata and a policy for seeded records. RBAC preserves shared browsing and makes admins responsible for catalog integrity, with an explicit operator workflow and claim propagation delay. |
| Firebase Authentication and Admin SDK verification | Custom JWT issuance introduces responsibility for credentials, signing and token lifecycle. Express sessions introduce session storage and cookie security. Firebase handles credentials and token lifecycle while Express independently enforces the application policy. |
| Firebase-managed session persistence | Browser session persistence supports refresh within the session. Application-managed token storage would duplicate SDK behavior and expose credentials to more code. |
| Token refresh and revocation | Use SDK-driven refresh, with documented forced refresh or re-login after a claim change, and standard verification without a per-request revocation lookup. Sign-out clears local access. Removing the claim takes effect on newly issued tokens, and a previously issued valid admin token can remain usable until expiry. A per-request revocation check would add a service lookup and require a separate session-revocation policy. |
| Explicit mode, shared Admin initialization and API-only Firestore | Required mode and target checks prevent silent fallback. One Admin app serves Auth and Firestore. Browser Firebase use is limited to Auth. Express validates access before invoking Firestore because Admin bypasses deny-all client rules. |
| Authorization and role state | Express derives admin access from a verified token with admin === true. All other authenticated accounts are regular users. Pinia derives UI permissions from Firebase-issued token claims, and guards wait for session and role resolution. An unresolved role grants no admin UI access. |
| Operator claim updates | The script reads current claims and changes only admin before writing the merged claim map. Firebase replaces the full map, so operators must coordinate claim changes for the same UID. Explicit mode, project, operation and UID identify the target. No credentials or privileged controls appear in the registration UI. |

## Request flow

Vue signs in through Firebase Auth. Pinia observes the session and token claims. The API client obtains the current token from the SDK and sends it to the same-origin Express API. Express verifies the token and checks the administrator claim on admin routes. Catalog reads use the Admin SDK to query Firestore and return the existing API responses.

## Constraints, exclusions and follow-ups

- One authentication roadmap item, branch, artifact set and PR. Preserve roadmap numbering, existing archived artifacts, responsive navigation and themes, resource relationships, Vite proxies, and seed safeguards.
- Task 7 must apply authentication and administrator authorization to every new catalog create, update and delete endpoint and test both boundaries, including administrator changes to existing seeded records. Task 8 must restrict write controls and routes to admins. Task 6 has no domain writes or CRUD forms.
- Personal favorites, saved events and My Tickets may eventually use verified UID ownership. They and their data models are deferred. Shared catalog documents need no ownership fields or schema changes.
- Full admin dashboard, role-management UI, profiles, password reset, email verification, social login, MFA, deployment, Firebase Storage, real-time updates and later roadmap features are outside this task. Email ownership is therefore unverified in Task 6.
- Cloud setup instructions must cover project selection, Email/Password, public web configuration, authorized domains, production-mode Firestore, student-selected location, deny-all rules, matching project IDs and backend ADC. Prefer Spark where supported. Console changes, IAM changes, billing, cloud role assignment and smoke operations require applicable explicit student authorization. Cloud seeding is outside scope.
- Record architecture evidence here and in later task artifacts. Formal architecture updates follow only in Documentation Updates. Observe fresh-session planning, independent critique, development, independent review and testing gates. Git writes remain manual. Stop after Task Testing for student manual verification and final approval before GitOps.

## Proposed increments

| Increment | Independently verifiable result |
| --- | --- |
| 1 | Firebase mode validation, shared Admin initialization and emulator configuration, including seed isolation checks. |
| 2 | Express authentication, protected catalog reads and public health. |
| 3 | Administrator authorization, verification endpoint and trusted operator CLI. Split endpoint and CLI if needed. |
| 4 | Official browser Firebase dependency and initialization, with package manifest and lockfile counted in planning. |
| 5 | Pinia session and claim observation, token retrieval and invalidation. |
| 6 | Login, registration and logout UI with route guards. Split forms and navigation if needed. |
| 7 | Admin verification page and role-aware navigation, centralized authenticated API integration and catalog state invalidation. Split admin UI and API integration if needed. |

The plan must estimate production files and changed lines, including manifests and generated lockfiles, for each increment before development. Target approximately 300 production lines, at most 10 production files and one new runtime dependency per increment. If the generated Firebase lockfile alone exceeds the line target, isolate dependency installation and resolve the budget with the student and independent reviewer before implementation.

## Sources

- [Official individual assignment and Stage 6](https://mihai-gheorghe.gitbook.io/tic/evaluation/individual-assignment)
- [Firebase email/password authentication](https://firebase.google.com/docs/auth/web/password-auth)
- [Firebase ID token verification](https://firebase.google.com/docs/auth/admin/verify-id-tokens)
- [Firebase custom claims](https://firebase.google.com/docs/auth/admin/custom-claims)
- [Firebase session management](https://firebase.google.com/docs/auth/admin/manage-sessions)
- [Authentication Emulator](https://firebase.google.com/docs/emulator-suite/connect_auth)
- [Firebase Admin setup](https://firebase.google.com/docs/admin/setup)
- [Firestore security rules](https://firebase.google.com/docs/firestore/security/get-started)

## Open questions

- None.

## Student confirmation

The student approved Scope v1, including the RBAC policy, Firebase-managed browser session persistence and the token refresh and revocation policy. The administrator verification page will stay minimal. The proposed increments are approved subject to detailed budget verification and independent plan critique, with further splits permitted within the same task.
