---
task: ui-ux-polish
artifact: pr
branch: ui-ux-polish
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/18
---

# feat(ui-ux-polish): introduce Electric Night and refresh ticket event details

## Summary

Give GigTrack a responsive, dark-first interface with a persistent theme choice and keyboard-accessible navigation.
Show event information on tickets from the first load and refresh visible tickets when the linked event changes.

## Changes

- Add theme tokens, local fonts, artwork and shared feedback in the web styles, `AppNavbar.vue`, `EntityImage.vue` and `ReadState.vue`.
- Redesign public pages, authentication and `DashboardView.vue` with upcoming events and a live connection indicator.
- Update `ReadView.vue`, `EventSortControls.vue`, catalog cards and `RecordDetail.vue` for responsive browsing and sorting.
- Include validated event summaries in ticket responses in `read-records` and `write-records`. Reuse existing reads and keep stored documents, write inputs and authorization unchanged.
- Update `useCatalogRead.js`, the catalog store and `TicketCard.vue` to refresh active ticket displays without extra event lookups or lost editor drafts.
- Improve Admin verification, form feedback, relationship selection and keyboard focus in `CatalogFormView.vue`, `RelationshipPicker.vue` and `DeleteRecord.vue`.

## How to test

```bash
npm --prefix api ci
npm --prefix web ci --include=optional
npm --prefix api test
npm --prefix web test
npm --prefix web run build
```

At `233cdb7`, 93 API tests and 322 web tests passed. Each suite skipped one opt-in check. The offline seed check passed separately, as did all 11 isolated emulator runs and the production build. See [the test report](https://github.com/Daryaanto/GigTrack/blob/edea26c9955f0039d9b265cf9aa5385feb92d2d8/work/ui-ux-polish/test-report.md) for reproduction steps and request counts.

1. Use the disposable `demo-gigtrack` Auth and Firestore emulators. Switch themes, reload, navigate with Tab and Escape, and check narrow and wide layouts against the [screenshots](https://github.com/Daryaanto/GigTrack/tree/edea26c9955f0039d9b265cf9aa5385feb92d2d8/work/ui-ux-polish/screenshots).
2. Register a regular user, verify Admin access is denied, browse past 20 records and reorder event sorting priorities. As Admin, check form validation and cancel and confirm deletion.
3. Open a ticket directly. Rename its event in a second Admin session. Verify one ticket detail GET, no separate event lookup and an updated label. Repeat with an unsaved ticket draft and verify the draft survives.

Browser coverage used Chromium at seven widths from 320 to 1920 CSS pixels in both themes. Physical devices, screen readers, other browser engines and cloud deployments remain unverified. No lint script is configured.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1, plan v1 | approved |
| Code review | `review.md`, round 1, commit `db9935c` | approved |
| Tests | `test-report.md`, round 1, commit `233cdb7` | pass |

The student approved the visual inspection.

## Tech debt

- F1 (minor, accepted in review) — Whitespace-only legacy IDs can appear blank in `TicketCard.vue` and leave the event link unnamed. Display the encoded ID as a fallback, preserve the route parameter and test both IDs.

## Follow-ups

- During `task-doc-updates`, record F1 in the debt log. Preserve Tasks 0–13 and list UI/UX as Task 14, optional Firebase Storage as Task 15, Assignment Compliance Audit as Task 16 and Complete Deployment as Task 17.
