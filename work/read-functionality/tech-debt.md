---
task: read-functionality
artifact: tech-debt
plan_version: 1
---

# Tech debt for read-functionality

| ID | Location | Description | Kind | Removed by | Status |
| --- | --- | --- | --- | --- | --- |
| TD-read-functionality-1 | `web/src/views/ReadView.vue` | Review F1. Whitespace-only IDs can leave relationship links or blank-name list entries without readable labels. | limitation | Add a visible fallback for whitespace-only labels and test that links retain the raw ID. | open |
