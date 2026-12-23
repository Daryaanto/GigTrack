---
task: read-functionality
artifact: critique
round: 1
plan_version: 1
verdict: approved
---

# Plan critique: read-functionality, round 1

Reviewed confirmed scope v1 and plan v1 at `811b14d` on `read-functionality`. This is a design review. No implementation tests were run.

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Every requirement in `scope.md` is covered | pass | T1–T4 cover R1–R4, T5–T7 cover R5–R6, T2/T4/T5/T8 cover R7 and T3/T7 cover R8. |
| One logical increment; existing behavior keeps working | pass | The shared contract justifies one branch and PR. Commit and verify 4.a independently before 4.b. Logging precedes health and routing. The Vue shell retains history, Pinia and the catch-all. |
| Within the increment budget (files, lines, dependencies) | pass | Both increments fit independently. See estimates below. |
| Testable: essential tests mapped to requirements, commands given | pass | Existing npm scripts and regression files exist. The real HTTP and mounted Vue suites complement offline failures and races. T8 separately exercises both proxies. |
| Concise: under about 200 lines, snippets only for critical parts | pass | 164 lines. Examples focus on deadlines and stale responses. |
| Follows `docs/standards/` (rule IDs) | pass | API-1 and DATA-1 cover validation and reference checks. JS-1, GIT-1 and TEST-1 fit the workflow. SEC-1 ownership checks remain Task 6 under the confirmed synthetic-only scope. No credentials or cloud access. |
| Consistent with `docs/ARCHITECTURE.md` | pass | Existing `openFirestore()` enforces `demo-gigtrack` at `127.0.0.1:8080`. Express stays on loopback. Browser reads use Express and direct client rules remain closed. |
| No over-engineering | pass | One reader, router, view and composable serve three related resources. The test wrapper keeps Admin access in the API package. |
| Placeholders recorded, with what removes them | pass | None. Persistent data and authentication remain separate roadmap work. |
| Snippets correct and secure | pass | The timer is cleared on exit. Only the handler responds. Watcher cleanup guards both success and failure. Explicit projection and escaped rendering limit disclosure. |
| Risks identified | pass | SDK work can outlive the response. Full scans assume small data. Fixtures require empty collections, create only unique records, track successful writes and verify targeted cleanup even after callback failure. |

### Independent production estimates

| Increment | Changed lines by area | Total | Files | New runtime dependencies |
| --- | --- | ---: | ---: | ---: |
| 4.a | App mount 5, HTTP handling 70, connection, projection and reference validation 150 | 225 | 3 | 0 |
| 4.b | Shell 10, routing 30, view 105, fetch state 70, Vite 10 | 225 | 5 | 0 |

Tests and fixture helpers are excluded. The combined estimate exceeds a single increment. Keep the two planned implementation commits and check actual counts separately.

## Required changes

None.

## Suggestions

- For T8, use a segment boundary such as `^/api(?:/|$)` for both proxy keys and check direct entry at `/apiary`. Installed Vite treats a plain `/api` key as a prefix, which would send that unknown page to Express.
- For T3, issue concurrent first HTTP reads before the fixture helper opens the shared client. Otherwise the empty-collection preflight may warm the connection and hide initialization races.

## Decision

Approved for development as two independently verified increments. Next: task-development.
