---
task: firestore-setup
artifact: critique
round: 1
plan_version: 1
verdict: approved
---

# Plan critique: firestore-setup, round 1

Reviewed confirmed scope v1 and plan v1 on clean branch `firestore-setup` at `d84ab39`. The plan meets the `task-planning` requirements for files, sequence, critical snippets, tests, estimates and risks. This first `task-plan-critique` review applies the AGENTS.md budget independently to each implementation commit.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every requirement in `scope.md` is covered | pass | T1–T3 cover R1–R3, T4–T5 preserve R4 in both commits, and T6–T7 cover R5–R6. |
| One logical increment at a time, existing behavior preserved | pass | 3.a can run with its own restrictive fixtures. 3.b moves both files together and repeats the Admin read alongside client checks. Each has a separate commit and verification point on one branch (GIT-1). |
| Within the increment budget | pass | Independent estimates below. Both fit even counting tests toward file limits. |
| Testable, essential tests mapped to requirements, commands given | pass | Verified API and web scripts, config subprocess helper pattern, health and logging assertions, and routing and theme tests. The explicit integration filename stays outside default Node discovery. T6 checks 2 identities × 2 depths × 5 operations and rejects false positives (TEST-1). |
| Concise, critical snippets only | pass | 160 lines. Three short snippets cover the policy, target guard and exact denial assertion. |
| Follows `docs/standards/` | pass | ES modules and awaited cleanup (JS-1), fixed diagnostics (API-1), credential exclusions and server boundary (SEC-1). Disposable fixtures introduce no domain relationships (DATA-1). |
| Consistent with `docs/ARCHITECTURE.md` | pass | Neither startup nor the constant health route imports the connection. Client SDK use stays in API integration tests. Future API authorization remains necessary because Admin bypasses rules. |
| No over-engineering | pass | One reusable connection, one check and one client suite. No live mode, new routes or service layers. |
| Placeholders recorded, with removal task | pass | No deferred requirement. The temporary config and rules move to the root in 3.b. |
| Snippets correct and secure | pass | Exact demo project and loopback endpoint precede SDK use. The recursive deny covers nested paths. Server reads and exact permission codes distinguish rejection from offline failures. Only fixture setup and cleanup bypass client rules. |
| Risks identified | pass | Explicit config, disposable project, watchdogs, stopped-emulator checks and separate integration reporting address targeting, hangs and unavailable prerequisites. |

## Independent estimates and verification

- **3.a** — About 110–160 production lines across eight files including the lockfile, plus one offline test file. The guard, connection, CLI and cleanup account for most of the code. Only `firebase-admin` adds a runtime dependency.
- **3.b** — About 20–45 production lines across four files including two moves and the lockfile, plus one suite. Counting old and new paths separately gives seven files total. Both client packages are development dependencies. Neither estimate counts generated lockfile lines.
- The installed CLI 14.14.0 source resolves an explicit config from its containing directory and runs the supplied command through a shell. This supports the adjacent rules file and chained checks. The [rules testing changelog](https://github.com/firebase/firebase-js-sdk/blob/main/packages/rules-unit-testing/CHANGELOG.md) pairs 5.0.0 with Firebase 12. Verify exact peer resolution and optional Firestore installation during development as planned.
- This was a static review. No installation, implementation, test execution or Firebase connection took place. Approval does not establish emulator results or cloud IAM permissions.

## Required changes

| ID | Plan section | Problem | Required change |
| --- | --- | --- | --- |
| — | — | None | None |

## Suggestions

- In T6, track both generated IDs for cleanup so an unexpectedly allowed create can also be removed before the emulator stops.

## Decision

Approved. Development can start with 3.a. Verify and commit it separately before implementing 3.b.

Next: task-development
