---
task: catalog-sorting-scroll
artifact: docs-update
pr: https://github.com/Daryaanto/GigTrack/pull/19
---

# Documentation update: catalog-sorting-scroll

| Document | Change | Source |
| --- | --- | --- |
| `README.md` | Documented newest-first browsing, sort controls, live refresh, cursor compatibility, migration and seed behavior. Linked current browser evidence and updated rules coverage. | `dev-log.md`, `test-report.md` |
| `docs/ARCHITECTURE.md` | Recorded immutable timestamps, shared seed handling, backfill safeguards, ordered pagination, range replacement and local Events rendering. | `plan.md`, `dev-log.md` |
| `docs/ROADMAP.md` | Added the completed unnumbered follow-up with PR #19. No further tasks were planned. | `scope.md`, `plan.md`, `pr.md` |
| `docs/TECH_DEBT.md` | Clarified repeated reads under TD-infinite-scroll-2. No debt was added or resolved. | `tech-debt.md`, `review.md`, `dev-log.md` |
| `docs/KNOWN_ISSUES.md` | Recorded the intermittent transaction race and cloud verification limits. Clarified when inserts can escape live refresh. | `test-report.md`, `dev-log.md` |

## Proposed standards changes

- None

The task files move to `work/done/catalog-sorting-scroll/` in the same commit.
