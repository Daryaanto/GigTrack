---
task: infinite-scroll
artifact: tech-debt
---

# Task 12 technical debt

| ID | Location | Description | Kind | Removed by | Status |
| --- | --- | --- | --- | --- | --- |
| TD-infinite-scroll-1 | api/src/read-router.js | G2 removed the temporary Events readiness check and restored full Events reads. | Temporary gate | c67bb85 | Resolved |

## Operational limits

- Events, Dashboard and relationship selectors load complete collections to preserve global sorting, accurate totals and complete parent choices. Their read cost grows with the catalog.
- Artist and Ticket pages are separate queries. A document inserted before the last visible ID can be missed until the list is reopened. Deleting the anchor does not invalidate its ID cursor. The mounted list suppresses duplicate IDs and retains loaded rows in memory.
- A ticket page can require extra reads for related events and artists. The page size limits the primary query, not the total number of related documents.
