---
task: authentication
artifact: critique
round: 1
plan_version: 1
verdict: changes-requested
---

# Plan critique for authentication, round 1

Reviewed plan v1 at `5eff90c` against confirmed scope v1 at `8e5ca83` on `authentication`. This was a plan review and read-only repository inspection. No application tests were executed.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Scope coverage | Fail | R1, R7 and R11 need stronger acceptance evidence. The Stage 6 mapping matches the assignment. |
| Logical increments and existing behavior | Fail | The planned API cutover breaks catalog browsing in Vue for several commits. Existing emulator fixtures also need explicit configuration at the first mode change. |
| Increment budget | Fail pending exception | Ordinary increments fit the independent estimates. The isolated dependency increment exceeds the line target and needs an explicit student decision before development. |
| Essential tests and commands | Fail | The existing tests and harnesses exist. The production-mode verification and browser reload checks need the changes below. |
| Concision | Pass | 93 lines. |
| Coding standards | Fail | The gaps below affect SEC-1 and TEST-1. The plan otherwise preserves controlled API errors, relationship contracts, ES modules and manual reviewed history. |
| Architecture | Pass | Confirmed scope chooses shared authenticated reads over the earlier owner-scoped proposal. The plan preserves API-only access to Firestore and defers the formal architecture update. |
| Over-engineering | Pass | The separate authorization middleware, minimal verification page and operator CLI each serve a scoped requirement. |
| Follow-ups and placeholders | Pass | Task 7 write authorization and Task 8 UI restrictions are recorded with their intended removal points. |
| Correctness and security | Fail | T1 allows a test that can pass solely because the presented credential names another project. |
| Risks | Pass | The plan identifies old token lifetime, full-map claim replacement, test resource isolation and cloud authorization. |

## Independent budget estimate

Ranges count added plus removed production lines. File counts include each production path at its respective checkpoint.

| Increment | Lines | Files | New runtime dependencies |
| --- | ---: | ---: | ---: |
| 1. Firebase environment | 145–215 | 6 | 0 |
| 2. API authentication | 80–140 | 3 | 0 |
| 3. Administrator authorization and CLI | 120–200 | 3 | 0 |
| 4a. Web SDK dependency | About 1,130 lines plus npm resolution and manifest differences | 2 | 1 |
| 4b. Browser initialization | 75–120 | 2 | 0 |
| 5. Pinia session and role | 145–220 | 1 | 0 |
| 6a. Forms | 140–220 | 2 | 0 |
| 6b. Navigation | 165–245 | 4 | 0 |
| 7a. Catalog API integration | 100–175 | 2 | 0 |
| 7b. Administrator demonstration | 75–145 | 3 | 0 |

I independently traversed the existing API lockfile from `firebase` and found 87 top-level records absent from the web lockfile, representing 1,126 serialized lines. This estimates the closure in the web project. The installed diff still needs measurement. Splitting the browser dependency's manifest from its complete generated lockfile would leave an unreproducible checkpoint. The two-file exception is justified for this specific dependency and its generated entries alone, with an explicit student waiver and independent review of the revised plan. Keep existing resolutions stable, record added plus removed lines, and confirm clean `npm ci` before the dependency commit. Reopen review before committing if npm rewrites unrelated resolutions or the resulting diff materially exceeds the reviewed estimate. The current `.gitignore` already allows `web/.env.example`.

## Required changes

| ID | Plan section | Problem | Required change |
| --- | --- | --- | --- |
| C1 | Production budget and decision | `AGENTS.md` and the confirmed scope require review of the generated-lockfile overage. Scope approval explicitly left this decision open. | Keep 4a as the manifest and lockfile only. Record the student’s explicit waiver of the generated-line overage and its boundaries before any development. A revised plan needs independent approval. The estimated overage and the reviewer’s technical assessment do not themselves authorize it. |
| C2 | Implementation 1–2 and 6–7, T1/T6 | Existing read and seed integrations import and exercise the real app. `api/integration/read-fixtures.js` issues cold unauthenticated GETs before the fixture callback, and `api/integration/seed.js` also uses unauthenticated HTTP. The existing config test asserts that `api/.env.example` contains only `PORT`. The draft leaves these migrations ambiguously timed and knowingly leaves the normal Vue catalog unusable across commits. | Assign the existing config and emulator harness migration to increment 1 and spell out the environment each affected entry point receives while keeping the seed CLI’s independent guard intact. Reorder the dependent browser work so mandatory backend protection and authenticated catalog fetching are enabled at one working checkpoint, with earlier building blocks inert until needed. Recount the revised cutover and assign the real fixture credentials at that same checkpoint. Preserve response and navigation contracts and avoid a production bypass. [TEST-1](../../docs/standards/testing.md) |
| C3 | T1 | Wrong-project rejection alone does not distinguish an SDK configured to accept unsigned emulator credentials from a cloud-mode verifier. The Firebase SDK changes verification behavior when `FIREBASE_AUTH_EMULATOR_HOST` is present. | Require a test of the actual cloud-mode verification path with emulator configuration absent, asserting the relevant verification failure independently of wrong-project rejection. Use an offline deterministic check, such as exercising the verifier with the authentic disposable emulator-issued credential and asserting its missing signing-key rejection before an audience mismatch. Preserve a separate mixed-configuration rejection test and label the result as offline configuration and verification evidence. [Firebase Authentication emulator documentation](https://firebase.google.com/docs/emulator-suite/connect_auth) |
| C4 | T8–T9 | A fresh jsdom mount can show SDK initialization but does not demonstrate a real browser reload with Firebase session persistence. T8 currently permits leaving real reload unexercised, although R7 and R11 require it. | Make real same-tab browser reload on a protected URL against disposable emulators explicit acceptance evidence. Include restored authentication and route/access behavior after reload and after logout. Use a recorded student manual verification if browser automation is unavailable and keep the acceptance item open until that result is recorded. Identify the setup and shutdown commands and the exact checks in the handoff. [Firebase Auth session persistence](https://firebase.google.com/docs/auth/web/auth-state-persistence) |

## Suggestions

- Record the project, UID and operation authorized by the student separately from the CLI’s target confirmation argument. Keep ordinary integration work on `demo-gigtrack`.

## Decision

Changes requested. The generated-lockfile exception is technically justified under the limits above and remains pending explicit student authorization. Development is gated on an independently approved revision and the recorded waiver.

Next: `task-planning`.
