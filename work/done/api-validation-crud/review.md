---
task: api-validation-crud
artifact: review
round: 1
plan_version: 1
reviewed_commit: 52194d0
verdict: approved
---

# Code review: api-validation-crud, round 1

## Reviewed

- Independent review started on clean branch `api-validation-crud` at `52194d0` with development marked done. Checked scope v1, approved plan v1, critique, development log, debt, architecture and all six standards.
- `git diff main...52194d0` covers 16 files, +1272 / -2 lines. Reviewed history and all four implementation commits. No dependency, client, rules, credential or local configuration changes.
- Verified matching file hashes for all 77 tracked API, web, rules and Firebase configuration files in the isolated copy. Used demo emulator settings and an isolated profile without local environment overrides. No cloud execution.
- Independent npm runs passed. API had 81 passes, zero failures and one skip (offline T12). Web had 59 passes, zero failures and one skip (mounted read integration). Vite production build passed. No configured lint command. `git diff --check main...HEAD` passed.
- The development log reports T2 and T4 emulator runs. This review inspected their assertions. Task Testing must independently run the integration suites and skipped scenarios. T5 uses offline doubles only.

## Increments

| Increment | Commit | Plan step | Notes |
| --- | --- | --- | --- |
| 1 | `7d65dfa` | Validate catalog writes | Conforms. Two production files, +79/-1. Checks reject extra keys, invalid IDs and malformed values, preserve exact text and allow festivals beyond the seed generator limit. |
| 2 | `72ef582` | Protect both relationships in storage | Conforms. Two production files, +76/-1. Exporting the existing projection justifies the extra file. PATCH validates merged fields and updates supplied keys only. Parent reads and limited reverse queries precede transactional writes. T2 checks serial outcomes, persisted links and critique S2. |
| 3 | `7f3d0ec` | Expose authenticated administrator HTTP routes | Conforms. Two production files, +61. Shared authentication and strict admin checks precede parsing and decoding. Controlled errors preserve the envelope. T3 includes critique S1. T4 checks role access and persistence across all three record origins. |
| 4 | `48faac2` | Integrate the existing cloud CLI | Conforms. One production file, +160. Explicit target confirmation precedes writes. Full preflight, parent-first create-only batches, sanitized failures and cleanup support identical reruns after partial completion. |

All increments fit the production budgets. The transaction design covers competing API mutations. Direct external edits and concurrent seed maintenance remain outside that guarantee. Operators must serialize maintenance because batches commit independently.

## Findings

| ID | Severity | Location | Finding | Rule | Required change |
| --- | --- | --- | --- | --- | --- |
| — | — | — | None | — | None |

## Previous findings

First review round. No previous code findings.

## Tech debt

- Every placeholder has a matching debt row. The existing configuration limitation remains open as `TODO(TD-api-validation-crud-1)`. No functional placeholders were introduced.
- Accepted as debt in this review is none.

## Decision

Approved. Next: task-testing.
