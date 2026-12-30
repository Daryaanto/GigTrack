---
task: ui-ux-polish
artifact: tech-debt
plan_version: 1
---

# Tech debt for Electric Night

| ID | Location | Description | Kind | Removed by | Status |
| --- | --- | --- | --- | --- | --- |
| TODO(TD-ui-ux-polish-F1) | `web/src/components/TicketCard.vue:28–33,45` | Show encoded fallback text for whitespace-only ticket and event IDs. Preserve raw route parameters and test both two-space IDs, including the link name and `/events/%20%20` destination. | [Review F1](review.md#findings), minor | Ticket label accessibility fix (unscheduled) | Open |
