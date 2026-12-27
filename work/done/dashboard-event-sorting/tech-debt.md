---
task: dashboard-event-sorting
artifact: tech-debt
plan_version: 1
---

# Tech debt: dashboard-event-sorting

Round 1 introduced no placeholders or deferred requirements. The dashboard reads three complete collections independently. Relationship validation adds reads, and concurrent external writes can produce different snapshots. Reassess aggregation before pagination. A dashboard left open across midnight updates its local reference day on the next event read or re-entry.

| ID | Location | Description | Kind | Removed by | Status |
| --- | --- | --- | --- | --- | --- |
| None | | | | | |
