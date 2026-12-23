---
task: firestore-setup
artifact: review
round: 1
plan_version: 1
reviewed_commit: 31c321e
verdict: approved
---

# Code review: firestore-setup, round 1

## Reviewed

- `git diff main...31c321e` covered 15 files, +6336 / -553 lines. The branch was clean at review start and the development log was complete.
- On Node 22.24.0, `npm --prefix api test` passed 13 offline and 2 HTTP tests. Vitest passed all 6 web tests from the web directory. No tests failed. The web production build passed. Neither package defines a lint command.
- The coordinating agent reran both commands together against the local demo emulator at this commit. The Admin read succeeded and all 20 client denials passed, with 0 skipped and exit 0. The development log separately records bounded failures with the emulator stopped. These checks do not establish cloud IAM permissions.
- Whitespace and ignore checks passed. The demo example is trackable. Local settings, documented credential samples and emulator logs are ignored. The API startup path, public health response and web package remain independent of Firebase.

## Increments

| Increment | Commit | Plan step or finding | Notes |
| --- | --- | --- | --- |
| 1 | `729bed5` | 1. Firestore connection | R1–R4 conform. The exact demo and loopback guard precedes initialization. The check performs one missing-document read, uses fixed diagnostics and awaits cleanup under the watchdog. 81 production additions across 8 files, one new runtime dependency and one separate test file. |
| 2 | `5cea6d8` | 2. Firestore rules | R4–R6 conform. Both files moved unchanged. The CLI loads the adjacent recursive deny rule. Server reads and writes require the exact denial code across two identities and two depths. Only fixture setup and cleanup bypass rules. Cleanup covers both IDs and the test environment. 6 production additions and 1 deletion across 4 files, no new runtime dependencies and one separate integration file. |

Both increments fit the budget, counting lockfiles as files and excluding generated lines. The installation cutoff preserved Node 22 compatibility. The locked Admin SDK resolves Firestore 7.11.6 and the rules tooling shares Firebase 12.6.0 with the development client. No plan steps remain unaccounted for.

## Findings

| ID | Severity | Location | Finding | Rule | Required change |
| --- | --- | --- | --- | --- | --- |
| — | — | — | None | — | None |

## Previous findings

This is the first review round.

## Tech debt

- No placeholders remain. The empty debt register matches the implementation.
- No findings were accepted as debt.

## Decision

Approved. Next: task-testing
