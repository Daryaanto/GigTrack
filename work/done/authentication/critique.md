---
task: authentication
artifact: critique
round: 2
plan_version: 2
verdict: approved
---

# Plan critique for authentication, round 2

Reviewed plan v2 at `d32d9e4` on `authentication` against confirmed scope v1, round 1 at `88a0f2d`, the repository instructions, architecture, standards, source, tests and installed Admin SDK. This review establishes feasibility. No application, emulator, browser or cloud tests ran.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Scope coverage | Pass | T1-T3 cover configuration and API policy, T4-T5 browser behavior, T6-T8 integrated roles, persistence and data boundaries, and T9 the R12-R13 handoff. The Stage 6 mapping and confirmed scope retain all R1-R13 obligations. |
| Logical increments and existing behavior | Pass | Browser sign-in precedes the coordinated switch to protected reads. The existing public health route, emulator seed guard, relationships, timeouts and proxies remain in place. |
| Increment budget | Pass with approved exception | Only 4a exceeds the ordinary line target. See the estimates and decision below. |
| Essential tests and commands | Pass | Existing scripts, routes, harnesses and named regression tests exist. New tests distinguish mocked behavior, real emulator sessions, browser persistence and offline verification. |
| Concision | Pass | 136 lines including PowerShell setup and handoff. |
| Standards | Pass | API-1 and SEC-1 cover controlled failures and verified identity. DATA-1 preserves relationship validation. JS-1, TEST-1 and GIT-1 are reflected in module design, evidence and manual review gates. |
| Architecture | Pass | Confirmed shared reads supersede the earlier owner-scoped proposal. Express remains the application boundary for Firestore. |
| Over-engineering | Pass | The operator CLI, separate authorization check and small verification view each demonstrate a required capability. |
| Placeholders | Pass | No provisional write paths. Task 7 owns write authorization and Task 8 owns UI restrictions. |
| Snippets and security | Pass | The example uses disposable loopback settings. The PowerShell split produces the expected suite paths and optional seed scenario. The offline child isolates the real verifier. |
| Risks | Pass | Token lifetime, replacement of custom claims, session races, credential isolation and emulator cleanup have explicit controls. |

## Independent estimates

Ranges count added plus removed production lines, excluding tests and task records.

| Increment | Lines | Files | New runtime dependencies |
| --- | ---: | ---: | ---: |
| 1. Environment and lifecycle | 145-220 | 5 | 0 |
| 2. Authentication | 70-115 | 1 | 0 |
| 3. Authorization and CLI | 130-215 | 3 | 0 |
| 4a. Dependency | About 1,130 generated plus manifest | 2 | 1 |
| 4b. Initialization | 75-120 | 2 | 0 |
| 5. Session store | 145-230 | 1 | 0 |
| 6a. Forms | 140-225 | 2 | 0 |
| 6b. Navigation | 165-255 | 4 | 0 |
| 6c. Request helper | 55-105 | 1 | 0 |
| 7a. Catalog cutover | 115-200 | 4 | 0 |
| 7b. Admin demonstration | 75-145 | 3 | 0 |

## Previous required changes

- **C1 resolved.** Traversing the API lockfile from Firebase 12.6.0 independently yielded 87 records absent from the web lockfile and 1,126 serialized lines. This supports the estimate. The actual npm diff remains to be measured. Keeping the exact manifest pin and generated lockfile together preserves reproducibility.
- **C2 resolved.** Increment 1 migrates the PORT-only example test and supplies explicit emulator configuration to both fixture entry points and their children. The independent seed and smoke guards remain intact. Both mounted runs sign in from 6b. In 7a the three cold requests in read-fixtures.js, read-api.js calls, seed browse requests and Vue reads acquire credentials as the six routes become protected and storage switches to shared Admin. The existing router factory and centralized useRead make this feasible in four production files.
- **C3 resolved.** In installed firebase-admin 13.6.0, lib/auth/token-verifier.js checks missing kid outside emulator mode before audience and signature verification. The corresponding invalid argument maps to auth/argument-error. Requiring both code and diagnostic on a real emulator token rules out a pass from project mismatch alone. Mixed configuration and wrong audience remain separate cases.
- **C4 resolved.** The required dev and preview checks cover same-tab reload of the exact protected detail URL, restored identity and API data, then logout, reload and Back. T9 keeps acceptance open until recorded, including student verification if automation is unavailable.

## Required changes

None.

## Suggestions

- When adapting ReadIntegration.test.js, scope the current fetch assertion to catalog traffic so Firebase Auth can reach its configured loopback origin. Keep the application Bearer header confined to approved relative API paths.
- Carry the confirmed scope's HTTPS deployment requirement and complete cloud setup checklist into T9, even if no live cloud checks are authorized.

## Decision

Approved for development. The student authorized the 4a overage to keep the exact firebase@12.6.0 dependency and its generated lockfile reproducible together. I independently approve that exception only for web/package.json and web/package-lock.json, about 1,130 generated lines plus the manifest edit. Include no application logic, unrelated changes or formatting churn. Preserve unrelated resolutions, inspect the full diff, report actual additions and deletions by file and total, and verify clean npm ci before committing. A materially larger diff or unrelated changes require stopping before commit for renewed student approval and independent review. Exclude unrelated churn. All other increments retain the original budget of about 300 changed production lines, at most 10 production files and one new runtime dependency each.

Next: `task-development`.
