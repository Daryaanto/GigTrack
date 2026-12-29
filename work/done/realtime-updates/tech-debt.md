---
task: realtime-updates
artifact: tech-debt
---

# Tech debt: realtime-updates

| ID | Location | Description | Kind | Removed by | Status |
| --- | --- | --- | --- | --- | --- |

No implementation placeholders or deferred fixes were recorded in development round 1.

## Operational limits

- Each successful catalog mutation reads and writes the shared versions document. Concurrent transactions can retry. Only writes through the Express catalog routes publish changes.
- A relevant change restarts Artist and Ticket lists at page one. Events, Dashboard sections and relationship choices still use full collection reads.
- A failed background refresh retries once after one second. Persistent read failures and terminal listener errors offer a manual retry.
