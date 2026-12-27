---
task: infinite-scroll
artifact: critique
round: 4
plan_version: 5
verdict: approved
---

# Independent plan critique for Task 12, round 4

Reviewed the clean infinite-scroll branch at plan v5 commit `1e4231bf11c26f7b48594aabba19b463955c77ea`, confirmed scope v2 at `c37d2b5`, previous critique at `3565bbd`, and implementation evidence through `e6499bb`. This was a source and plan review. I did not run tests, provision ICU, inspect cloud resources or change application code.

## Section 40 assessment

| Check | Result | Evidence and limits |
| --- | --- | --- |
| Firestore pagination | Pass | In read-records.js, Artists and Tickets use document ID order, a value cursor and a query limit. In event-page.js each active type query takes at most limit + 1 before merging. At size 20 the primary caps are 21 and 42 respectively. Only visible rows need relationship checks. |
| Task 11 semantics | Pass | All 632 priority and direction combinations retain ISO dates, concert before festival in ascending order, English case-insensitive and accent-sensitive name and venue keys, and ascending UTF-16 ID ties. The approved Chromium 140 reference, pinned ICU 74.2 profile and 1,024-byte per-key bound apply. Incompatible existing values block rollout. |
| Global order | Pass | An omitted candidate already has at least limit + 1 predecessors in its partition. The merge compares type at its original priority. For a different type, the later partition includes equal prefixes and the earlier one excludes them. The anchor partition resumes strictly after both ID parts. This guarantees traversal for stable data. Concurrent edits can move rows across pages. |
| Free-plan index fit | Pass for design | The generator produces 1 + 6 + 24 + 48 partition indexes and one preview index, plus five single-field exemptions. Against the scoped 200-composite cap this leaves room for 120 unrelated definitions. G must verify the union, overrides, storage and build states on the intended database. Actual fit is unknown. |
| Dashboard accuracy | Pass | Aggregates cover the collection independently of loaded pages. Event totals, concert and upcoming counts, date/ID preview and its artist checks share a read-only transaction. Derived counts use that snapshot. Artist and ticket totals are independent. The browser supplies the local day and invalidates on mutations and session changes. |
| Complete selectors | Pass | CatalogFormView.vue uses useRead for the full artist or event choices and separately loads the edited record. Retaining those reads preserves search and selected parents beyond page one. Their cost grows with the parent collection. |
| API consumers | Pass | Bare authenticated GETs retain arrays, detail and CRUD projections exclude derived fields, and page=1 selects the envelope. H preserves the contracts consumed by the current UI. I removes the special 503 handling, array retries and local sorting while retaining manual retry and Load More. |
| Cost restrictions | Pass for design | G requires separate authorization for inspection, index changes and document writes. Budget for repeated partition candidates, distinct related records, aggregate scans, full selector reads and repeated migration scans. Apply writes only pending documents. Stop on quota conflicts and leave billing and rules unchanged. |

## Checklist

| Check | Result | Notes |
| --- | --- | --- |
| Scope R1–R13 | Pass | The existing bounded paths cover R1–R7. G and the verification matrix cover R8–R9 and R12. H–J cover R10–R11 and R13, including mandatory keys on merged PATCH, POST and both seed paths. |
| Increment safety and size | Pass | G is operational. I estimate H at 25–70 changed production lines in 3–7 files, I at 100–180 in 7 files including watcher simplification, and J at 80–150 in 3 files counting docs. Each is independently checkable and adds no dependency. |
| Testing and standards | Pass | API-1 and SEC-1 retain authentication before validation, bounded cursor decoding and safe failures. DATA-1 retains transaction and reference checks. JS-1 keeps existing modules. TEST-1 separates deterministic tests, emulator traversal, Chromium and cloud evidence. GIT-1 retains student commits and independent review. |
| Architecture and complexity | Pass | One server ordering path and one Dashboard path reuse the current readers. The guarded migration CLI remains an administrative tool. No permanent mode, extra cache or replacement failure switch is proposed. |
| Concision and snippets | Pass | 140 lines. The commands match the current migration actions and confirmation arguments. Verify the effective Firebase environment against the authorized project before opening storage, including read-only runs. |
| Temporary paths and risks | Pass | G requires a fresh process loading durable matching libraries, verified coverage, ready indexes and signed-in cloud queries before H. J documents future provisioning, profile upgrades and rollback. Linux still needs target-image verification. |

## Findings and resolutions

No blocking plan findings or waivers. No required plan changes.

- C1–C5 remain resolved for planning. The pinned Chromium reference, shared event snapshot, guarded writer transition, generated index accounting and layered tests remain covered. G replaces the earlier permanent mode design with a one-time handoff.
- F1 and F2 were major code findings in `871324d`. The source at `ea9ec82` checks distinct preview artists in the transaction. The test at `de5009c` traverses four mixed criteria using explicit Chromium expectations and reversed ID groups. The development log reports emulator passes. Both findings still require independent code re-review after development.
- Minor implementation reminder for I. Move the import in `api/integration/pagination.js:9` together with the one in `web/test/EventSort.test.js` when extracting sortEvents to test code. Keep browser-derived expectations for divergent Unicode cases. This is covered by the planned test migration.

## Decision

Approved for task-development starting with G. Approval grants no cloud access or migration authority. Keep all current safeguards and stop before H unless the authorized target, index readiness, zero pending and invalid events, and successful cloud queries are recorded. Repeat independent code review and Task Testing before GitOps.
