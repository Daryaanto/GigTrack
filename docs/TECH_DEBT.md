# Technical debt

## Open

- `TD-read-functionality-1` (review ID `TD-read-functionality-F1`, minor) — In `web/src/views/ReadView.vue`, whitespace-only IDs can leave relationship links and blank-name list entries without readable labels. Provide a visible fallback such as the percent-encoded ID. Preserve the raw route parameter and test both link text and destination for each case.

- TODO(TD-authentication-1) — Task 7 must verify authentication and administrator privileges on every catalog mutation, including changes to seeded records. Cover guest, regular and administrator requests.
- TODO(TD-authentication-2) — Task 8 must restrict Vue write controls and editing routes to administrators. Test access after role changes.
