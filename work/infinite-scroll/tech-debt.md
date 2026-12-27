---
task: infinite-scroll
artifact: tech-debt
---

# Task 12 technical debt

| ID | Location | Description | Kind | Removed by | Status |
| --- | --- | --- | --- | --- | --- |
| TD-infinite-scroll-1 | api/src/read-router.js | The unconditional 503 was replaced by the ready-mode check and bounded queries. | Temporary gate | Increments C and D | Resolved in code |

## Operational limits for verification

- Form selectors still load all parent records when opened to preserve search and edit selections. Legacy Events and Dashboard also use array reads until the operator enables keyed readers after migration and index verification.
- Concurrent edits can move a record across a page boundary. Duplicate IDs are suppressed in the mounted view. Re-entering the list starts a fresh traversal.
- The pinned Windows collation profile passed local checks. Linux binding, live index inventory and cloud migration remain unverified.
