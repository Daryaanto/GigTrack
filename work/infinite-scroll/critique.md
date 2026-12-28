---
task: infinite-scroll
artifact: critique
round: 5
plan_version: 6
verdict: changes-requested
---

# Independent plan critique for Task 12, round 5

Reviewed plan v6 at `82d4782938d78a7463069ce45825214a5763fcc5` on `infinite-scroll` against confirmed scope v3 at `671e9fc`, Task 11 merge `eb14405`, round 4 at `81237ed` and the earlier code review. This was a source review. No implementation, tests, local provisioning or cloud operations were performed.

## Required changes

| ID | Severity and status | Plan section | Evidence and correction |
| --- | --- | --- | --- |
| C6 | Major, open | G2 through G4, TEST-1 | G2 deletes `api/src/event-page.js`. Until G4, `api/test/firestore-indexes.test.js:4` imports the generator, whose line 3 imports `partitionOrder` from that deleted module. The API package runs `node --test`, so module loading would fail in G2 and G3. Move G4 intact ahead of G2, after G1, or otherwise remove those consumers before their dependency. Verify the revised order by checking imports and run the suites at each development increment. |

## Section 40 assessment

| Check | Result | Evidence |
| --- | --- | --- |
| Firestore pagination | Pass | The retained branch in `read-records.js` orders by document ID and limits the query before fetching. At default size it reads up to 21 primary documents. Only visible tickets trigger related event and artist lookups. |
| Task 11 sorting | Pass | G1 restores the complete array and unchanged `eventSort.js` comparator. One to four unique criteria retain priority and independent directions, ISO dates, concert before festival ascending, English case-insensitive accent-sensitive name and venue comparisons, ascending raw ID ties and earliest-date default. Pinia resets on account changes. |
| Global order | Pass | A unique document ID and exclusive value cursor on the last visible row preserve the lookahead for the next page, even if the anchor disappears. Static data traverses without gaps. Concurrent edits do not provide snapshot semantics. Events sort locally in full. |
| Index fit | Pass | Document ID order needs no new custom indexes. G4 removes the Task 12 index definitions and overrides and restores the baseline Firebase configuration. No cloud inventory or deployment is needed. |
| Dashboard | Pass | The baseline component has independent full reads and retries. The unchanged summary counts all events by type and date, includes today locally and takes five by date then ID. Counts are independent of loaded pages and collection reads can finish at different times. |
| Selectors | Pass | `CatalogFormView.vue` uses `useRead` for full parent options and separate edited records. G1 keeps the array loader and tests selections beyond page one. |
| API compatibility | Pass | G1 precedes removal of the temporary Dashboard and Events page contracts. Bare GETs, details, writes and both retained page envelopes remain compatible. G2 rejects Events pagination after authentication. Retain the trailing slash in the existing v1 collection binding. |
| Cost | Pass | No migration, cloud seed, billing or rules change. Related reads add cost beyond the primary page limit. Dashboard, Events and selectors intentionally retain collection-sized reads. |

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Requirements | Partial | G1 and G2 cover R1-R7, G3-G6 cover R8. C6 prevents the promised R9 checks between increments. |
| Increment safety | Fail | C6 breaks intermediate API tests. G4 can move as an independent unit. |
| Budget | Conditional | From the baseline diff and retained logic I estimate G1 at 160-240 changed production lines in six files, G2 at 190-250 in five, G3 at 204 in six and G4 at 133 in three. G6 covers documentation. G5 reverses +2/-503 across two package files including generated lockfile churn. A separate student exception remains pending before G5. No new dependency. |
| Tests and commands | Pass for coverage | The named suites, emulator scripts and browser scenarios cover errors, roles, stale reads, navigation, CRUD, retry and restored consumers. Record separate results under TEST-1. No lint script exists. |
| Standards and architecture | Pass for design | API-1 and SEC-1 preserve authentication first, bounded decoding and safe errors. DATA-1 retains both relationship levels and transactional writes. JS-1 keeps existing modules. GIT-1 preserves history and student control. |
| Concision, complexity and snippets | Pass | 61 lines, no implementation dump. The query description matches the retained branch. Existing readers and the comparator suffice. No new layer or permanent fallback. |
| Risks and placeholders | Pass | G3 removes the ordering mode, G5 requires ownership checks before local cleanup and G6 separates historical evidence from active guidance. The dependency exception is a gate, with no waiver inferred. |

## Prior findings and suggestion

- Round 4 had no open plan changes. C1-C5 concerned the superseded design. The cloud gate, native profile, shared aggregate transaction and server ordering checks no longer apply under scope v3.
- Earlier major F1 and F2 addressed preview references and persisted mixed-order traversal. The previous fixes at `ea9ec82` and `de5009c` concerned paths scheduled for deletion. Independent code review must verify full-read relationship failures and Task 11 local sorting on the revised implementation.
- Minor suggestion for G6. Include `docs/TECH_DEBT.md` in the audit. Its open `TD-advanced-sorting-1` still assigns Events cursors and indexes to Task 12. Record the superseding scope while preserving the original historical notes.

## Decision

Changes requested. C6 remains open. Stop for student direction under the post-round-three rule before another planning round. G5 needs its own budget decision. No approval or waiver has been assumed.
