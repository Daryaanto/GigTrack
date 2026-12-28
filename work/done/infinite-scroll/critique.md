---
task: infinite-scroll
artifact: critique
round: 6
plan_version: 7
verdict: approved
---

# Independent plan critique for Task 12, round 6

Reviewed plan v7 at `5848dccabb51a3b62f5c201c4982d2fa6b813fa2` on `infinite-scroll` against confirmed scope v3 at `671e9fc`, Task 11 merge `eb14405`, round 5 at `0353bd2` and the earlier code review. Only the plan changed between the two critique checkpoints. The pending development log remains separate. This was a source review without implementation, test execution, provisioning or cloud access.

## Findings and resolution

- **C6, major, resolved by sequencing.** The student approved G1, G4, G2, G3, G5, G6. I traced the import from `api/test/firestore-indexes.test.js:4` through `api/scripts/generate-firestore-indexes.js:3` to `partitionOrder`. G4 removes both consumers together while `event-page.js` still exists. G2 removes the remaining read path and event page test together with that module. G2 also revises the pagination integration harness before G3 removes the migration it currently imports. Run the API suite at both G4 and G2 as planned.
- C1-C5 had no outstanding changes in round 5. Scope v3 supersedes server-side Events ordering and cloud readiness. G6 incorporates the previous suggestion about `TD-advanced-sorting-1`.
- Earlier major code findings F1 and F2 concerned paths scheduled for removal. The fixes at `ea9ec82` and `de5009c` do not establish correctness of the revised implementation. Repeat independent code review for full-read relationship failures and local multi-criteria sorting.

## Section 40 assessment

| Check | Result | Evidence |
| --- | --- | --- |
| Firestore pagination | Pass | The retained branch in `read-records.js` orders by document ID and limits before fetching. At size 20 it fetches up to 21 primary documents. Only visible tickets trigger event and artist validation. |
| Task 11 sorting | Pass | G1 applies unchanged `eventSort.js` to the complete Events array without refetching. One to four unique criteria retain priority and independent directions, ISO dates, concert before festival ascending, English case-insensitive accent-sensitive name and venue comparisons, ascending raw ID ties and earliest-date default. Navigation preserves preferences and account changes reset them. |
| Global order | Pass | Exclusive `startAfter` on the last visible unique ID leaves the lookahead for the next page even if the anchor is deleted. Static data traverses without gaps. Concurrent edits have no snapshot guarantee. |
| Index fit | Pass | Document ID order needs no new custom indexes. G4 removes generated definitions and overrides and restores baseline rules configuration and ports. No deployment is needed. |
| Dashboard | Pass | Task 11 uses three independent full reads and per-collection retry. The unchanged summary counts by type and date, includes today locally and previews five by date then ID. Reads can finish at different times. |
| Selectors | Pass | `CatalogFormView.vue` uses `useRead` for full parent options and separate edited records. G1 keeps that loader and checks selections beyond page one. |
| API compatibility | Pass | G1 switches consumers before G2 removes temporary endpoints. Bare arrays, details, writes and both retained envelopes remain compatible. Preserve the trailing slash in the v1 collection binding. Events pagination returns 400 after authentication. |
| Cost | Pass | No migration, cloud seed, billing or rules change. Related reads add cost beyond the primary page limit. Dashboard, Events and selectors retain collection-sized reads. |

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Requirements and increment safety | Pass | G1 and G2 cover R1-R7, G4 through dependency and documentation cleanup cover R8, and repeated suites, review and Task Testing address R9. C6 is closed. |
| Budget | Pass with approved exception | From the baseline diff and retained logic I estimate G1 at 160-240 changed production lines in six files, G4 at 133 in three, G2 at 190-250 in five and G3 at 204 in six. G6 concerns guidance and evidence. No new dependency. |
| Tests and commands | Pass | Named unit suites, build, disposable integration scripts and Chromium scenarios cover roles, invalid input, boundaries, failures, retries, stale responses, CRUD and restored consumers. Record separate results under TEST-1. No lint script exists. |
| Standards and architecture | Pass | API-1 and SEC-1 retain authentication first, bounded cursor validation and safe errors. DATA-1 preserves both reference levels and transactions. JS-1 keeps existing modules. GIT-1 preserves history and student control. |
| Concision, complexity and snippets | Pass | 65 lines. Query and comparator descriptions match existing code. No new abstraction, fallback or implementation dump. |
| Risks and placeholders | Pass | G3 removes the runtime switch, G5 requires ownership and content checks before local cleanup and G6 separates historical evidence from active guidance. No new placeholder. |

## Required changes

None.

## Decision

Approved for development. The student authorized the G5 exception only for the dedicated reversal of `api/package.json` and `api/package-lock.json`. The inverse diff is +2/-503 including generated lockfile churn. Restoring both together keeps the clean install consistent. All other increments retain the normal budget. No finding was waived. Git writes remain with the student.

Next: task-development
