# Technical debt

## Open

- `TD-read-functionality-1` (review ID `TD-read-functionality-F1`, minor) — In `web/src/views/ReadView.vue`, whitespace-only IDs can leave relationship links and blank-name list entries without readable labels. Provide a visible fallback such as the percent-encoded ID. Preserve the raw route parameter and test both link text and destination for each case.
