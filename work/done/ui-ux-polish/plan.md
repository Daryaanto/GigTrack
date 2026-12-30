---
task: ui-ux-polish
artifact: plan
version: 1
scope_version: 2
answers_critique_round: 0
---

# Plan: Electric Night

## Summary

Build a dark-first, responsive Vue shell and migrate each route to shared controls, original local artwork and explicit interaction states.
Keep existing guards, authenticated Express reads, transactional writes and Task 13 subscription ownership.
Use the approved R15–R18 exception to include event information in ticket responses and refresh active ticket displays after event changes.
Keep one branch and one eventual PR. The student performs every Git write (GIT-1).

## Context

- `docs/ARCHITECTURE.md`, `web/src/router.js`, `App.vue` and `useMutation.js` define guarded returns, editor identity across claim refresh, cancellation and destination-owned notices. Preserve those owners.
- `docs/TECH_DEBT.md` and `work/done/infinite-scroll/tech-debt.md` distinguish complete reads from cursor pages. Dashboard and selectors already have their own reads. Keep client sorting and independent Dashboard calculations.
- `work/done/realtime-updates/test-report.md` documents the startup deadline, coalescing, disposable integration runs and costs. `docs/KNOWN_ISSUES.md` records Chromium coverage limits, engine warnings and the fixed emulator banner.
- Follow JS-1 for Vue modules, SEC-1 for token and role boundaries, API-1 and DATA-1 for validation and relationships, TEST-1 for separate evidence. Scope v2 takes precedence over the original API freeze.

## Files

Each row is one independently runnable increment. Paths default to `web/src/`. V = `views/`, C = `components/`, + creates a file, other entries modify existing files. Estimates include production additions and removals. Test paths and actions follow below.

| Step | Files | Purpose | Lines / files |
| --- | --- | --- | --- |
| A1 | +`styles/tokens.css`, `main.js`, `stores/theme.js`, `App.vue`, `web/index.html` | First paint, persistence, palette and typography | 210 / 5 |
| A2 | +`styles/base.css`, `main.js`, +`web/public/fonts/{inter.woff2,space-grotesk.woff2,inter-OFL.txt,space-grotesk-OFL.txt}` | Local licensed Latin fonts, controls, focus and layout | 230 / 6 plus binaries |
| B1 | +`web/public/gigtrack.svg`, +C/`BrandMark.vue`, `web/index.html`, `App.vue`, V/`{NotFound,AccessDenied}View.vue`, `web/package.json`, `web/package-lock.json` | Brand, footer, titles, errors and icons | 180 / 8 |
| B2 | +C/`AppNavbar.vue`, `App.vue` | Responsive navigation and account disclosure | 275 / 2 |
| C | +C/`{EntityImage,ReadState}.vue`, +`styles/artwork.css` | Reusable art, skeletons and feedback | 270 / 3 |
| D1 | V/`{Home,About}View.vue` | Cinematic landing and editorial sections | 220 / 2 |
| D2 | V/`AuthView.vue` | Split layout, visibility and validation | 195 / 1 |
| E1 | `firebase-catalog.js`, `catalog-realtime.js`, `stores/catalog.js`, `App.vue`, +C/`LiveStatus.vue` | Accurate live feedback | 150 / 5 |
| E2 | V/`DashboardView.vue`, +C/`EventCard.vue` | Banner, metrics and preview | 290 / 2 |
| F | V/`ReadView.vue`, +C/`ArtistCard.vue`, +`styles/catalog.css` | Shared list states, controls and artist grid | 245 / 3 |
| G1 | V/`ReadView.vue`, C/`EventCard.vue`, `styles/catalog.css` | Dated event grid | 110 / 3 |
| G2 | C/`EventSortControls.vue` | Responsive priority editor | 190 / 1 |
| H1 | `api/src/{read-records,write-records}.js`, `README.md` | Project event summary and update HTTP contract | 85 / 3 |
| H2 | `useRead.js`, `useCatalogRead.js`, `stores/catalog.js`, `README.md` | Active reader dependency and costs | 100 / 4 |
| H3 | `catalogRecords.js`, V/`ReadView.vue`, +C/`TicketCard.vue` | Validate response, present digital ticket | 165 / 3 |
| I | V/`ReadView.vue`, +C/`RecordDetail.vue`, C/`TicketCard.vue` | All three details and links | 250 / 3 |
| J1 | V/`{AdminVerification,CatalogForm}View.vue` | Verification and shared create/edit layout | 230 / 2 |
| J2 | C/`{EventFields,TicketFields,RelationshipPicker}.vue` | Parent choices and field summaries | 190 / 3 |
| K | C/`DeleteRecord.vue`, V/`{Read,CatalogForm}View.vue`, `styles/base.css` | Modal, notices and recovery | 245 / 4 |
| L | `styles/{tokens,base,catalog,artwork}.css`, C/`{AppNavbar,EventSortControls,RelationshipPicker,DeleteRecord}.vue`, V/`{Auth,Dashboard}View.vue` as indicated by inspection | Responsive and accessibility fixes | ≤275 / ≤10 |

## Steps

### A–C. Foundation

1. A1. Copy both brief §5 palettes exactly into semantic CSS variables. Add contrast-safe text on primary, interactive borders, focus, danger and disabled pairs. Set dark on html and synchronously read only `gigtrack-theme` (light or dark) in the head before paint. Initialize Pinia from that attribute. Toggle html, wrapper and color-scheme immediately, then attempt storage. Catch blocked reads and writes independently. Remove conflicting shell colors.
2. A2. Verify font provenance and retain each license locally. Use swap with system fallbacks. If redistribution cannot be verified use the fallback and record it. Use fluid headings, 4px spacing scale, 1440px content cap, 16–32px gutters, flexible grids, wrap long strings, scoped button variants, input labels and visible focus. Use 150–250ms transitions, suppress motion on preference. Keep existing pages functional during migration.
3. B1–B2. Draw an equalizer mark with cyan and indigo, use it for favicon and wordmark. Add skip link, focusable main, footer, recovery links and route titles including unnamed routes. Replace shell nav with one responsive link set, horizontal on desktop, collapsed when space runs out. Indicate the current section on child routes. Use named disclosure buttons with expanded/controls semantics, identity, resolving/regular/admin state, theme, logout and conditional Admin. Close on selection, navigation, Escape and account change. Restore trigger on dismissal and focus main after navigation. Keep logout errors and live warnings outside collapsed content. Preserve App's auth watchers, form key and RouterView lifetime.
4. C. EntityImage accepts entity, stable id, variant, optional src, alt and loading. Derive a repeatable unsigned character hash modulo local CSS variants for layered record grooves, equalizer graphics or stage beams. Reserve 1:1, 16:10, 16:9, panoramic and 3:4 boxes. Key images by source and identity, reset pending/error on change, ignore stale events, cover crop and reveal local fallback on failure. Provide one accessible alternative or empty alt for decoration. Lazy-load below fold. ReadState provides hidden skeleton shapes, one status or alert, empty explanation and optional retry/action slot.

### D–G. Public and protected routes

5. D1–D2. Use branded panoramic hero, honest discovery copy, guest or member CTAs and three illustrated feature introductions. About describes actual tracking and synchronization. Neither page initiates catalog reads. Pair auth art with a full-width mobile form, Welcome back or Register heading, independent named non-submit password toggles, autocomplete and pending feedback. Reset visibility on mode change, preserve mismatch focus, redirect query and regular registration.
6. E1. Track connecting, confirmed and unavailable in the existing subscription. Signal confirmed only after a current, validated server snapshot. On cached metadata clear confirmation without ingesting counters or releasing the gate. Preserve terminal failure, explicit retry, cleanup and guard callbacks by subscription/session. Clear confirmation on retry, stop and logout. Retain the existing unavailable interface.
7. E2. Reuse three collection readers, localDay and summarizeEvents. Render artist, event and ticket totals, concert/festival counts and upcoming/past cards with independent collection states and retries. Add a short banner linking to Events. Use EventCard for at most five preview rows including today, ascending ISO date then ID.
8. F–G1. Keep one useCatalogRead instance and existing manage conditions. Migrate list branches progressively with labeled links, stable keys, skeleton/error/session/empty states, loaded count, retry and sentinel button. Use square artist art and wrapping names. EventCard shows venue, ISO time/date badge and text type with concert indigo or festival cyan. Keep sortEvents on the complete list.
9. G2. Display active priority and direction in numbered fieldsets that stack on narrow screens. Keep unique available fields, 1–4 bounds, direction labels, move buttons, reset and focus after changes. Preserve store scope, comparator and ID tie rule.

### H. Ticket contract and active refresh

10. H1. Keep project() restricted to persisted fields. After validating all referenced artists, index the existing unique projected events by ID and enrich only visible ticket rows before detail/list/page serialization. Fail closed if a parent is absent. In checkParents return the projected event after artist checks. Use the same response helper on the transaction result inside each attempt, after unchanged create/update calls. Preserve strict body fields, counters, authorization, error mapping and DELETE.

```js
export function ticketResponse(ticket, { name, venue, date, type }) {
  return { ...ticket, event: { name, venue, date, type } }
}
```

11. H2. Add an optional revision getter to watchRead, defaulting to the current resource revision. Use the same getter for its watch source, refresh comparison and stale predicate. Only useCatalogRead supplies the following getter. Keep Vue's batched watch so both increments in one Task 13 flush cause one replacement.

```js
const displayRevision = () => props.resource === 'tickets'
  ? `${catalog.revision.tickets}/${catalog.revision.events}`
  : catalog.revision[props.resource]
```

12. Pass an explicit event dependency only for ticket page/detail loads from useCatalogRead. In store load/loadPage capture both revisions for those calls, check both after session.ready and after HTTP, and register session.reading('events') alongside reading('tickets') before HTTP. This covers a late first snapshot after the 250ms deadline. Keep the existing 100ms grouping, acknowledgement deduplication, abort, one delayed refresh retry, cursor/ID reset and observer cleanup. No global ticket invalidation on event change. Retain numeric revisions for generic useRead, including editor baseline comparisons.
13. H3. Validate event string fields and supported type on ticket responses in validRecord, including apiWrite success. Keep editable() allowlists. Render event name first (neutral unnamed fallback), venue, date, type, raw price, secondary ticket ID and dashed divider. Use a single ticket detail link per card. No cache dependency or additional lookup.

### I–L. Details, management and refinement

14. I. Keep operation ownership in ReadView. Use one primary heading per route, square artist portrait, widescreen event art and compact linked artist IDs in original order including duplicates. Expand TicketCard in detail mode with event link and ID. Show all existing fields and back links. Maintain refresh, missing/deleted, authorization and recovery branches.
15. J1–J2. Keep server verification and its abort path. Group labeled required controls with linked errors and summary focus. Preserve disabled fieldset, mouse-down safeguards, dirty and invalid draft retention, changed-only PATCH, no changes, Cancel and uncertain write checks. Style native searchable selectors with wrapping selection summaries, duplicate disambiguation, unavailable choices and retry. Preserve concert single, festival multiple, explicit mode resets and positive finite price.
16. K. Style destination-owned dismissible success and persistent errors. Use a labeled native modal via showModal with entity context, irreversible warning, Cancel initial focus, focus containment, Escape and trigger restoration. Prevent repeated submit and dismissal while pending. Keep pending, conflict guidance, uncertain inspection and errors accessible inside the modal. On remote removal or lost authorization close safely and focus surviving page feedback. Retain 409 detail and no automatic write replay.
17. L. Inspect actual renders, correct issues at their source, rerun affected tests and recapture. Account for the emulator warning and keyboard focus at viewport edges.

## Interfaces and data

- Routes, accepted writes, Firestore documents, rules, configuration and SDK pins stay unchanged. B1 adds only named decorative imports from `lucide-vue-next@0.468.0` pinned exactly. Preserve license notices. Theme preference is the only new persisted browser value.
- GET `/api/tickets` array, paginated items, GET/PATCH `/api/tickets/:id` and POST `/api/tickets` each return ticket records with id, eventId, price and response-only event as above. Update README examples and scalar wording. Retain pagination, status codes and Catalog-Version.
- Document that projection adds zero reads per request. Any event change can repeat one mounted ticket detail or first-page GET per coalesced batch, including existing event and artist validation reads. Further scroll, distinct batches, late baseline and retry can incur more. Dashboard Events and editor option refreshes continue independently.

## Tests

Files default to `web/test/<name>.test.js`. Extend existing files alongside each affected increment. Change presentation selectors and valid response fixtures while preserving functional assertions.

| ID | Files | Checks | Requirements | Kind |
| --- | --- | --- | --- | --- |
| T1 | App, AuthNavigation, AuthStore | Dark default, stored/invalid/blocked preference, nav states, Escape/focus, guest reads, guards, returns, password controls, role and logout | R1–3,11–12 | Extend |
| T2 | EntityImage, ReadState | Stable variants, alt, source changes, load/error fallback, states, retries and announcements | R4,10,12 | New |
| T3 | DashboardView, Dashboard, FirebaseCatalog, CatalogRealtime | Seven metrics, local dates/ties, independent failures, cache/server, failed retry, obsolete callbacks and cleanup | R5,11 | Extend/rerun |
| T4 | ReadView, EventSort, CatalogStore, ReadIntegration | Card links/fields, long labels, full sort controls and focus, unchanged ordering, continuation/retry/reset, details and remote deletes | R6–8,12,16 | Extend/rerun |
| T5 | CatalogForms, CatalogValidation, Relationships, AuthNavigation, ReadView | Six editors, pending/claims, parent refresh, draft and validation, 409, uncertain write, notices, modal focus/cancel and removal | R8–12 | Extend |
| T6 | +`api/test/ticket-response.test.js`, `api/integration/{read-api,pagination,write-api,write-records,seed}.js` | Exact shapes across all five paths, repeated parents and lookahead, reassignment, unchanged storage, reject event input, bad parents, auth, versions, race and DELETE. Count db/transaction calls with doubles against pre-change paths | R11,15,18 | New/extend |
| T7 | Api, CatalogStore, CatalogRealtime, ReadView, DashboardView, CatalogForms | Cold ticket and malformed responses, early event-only baseline, combined counters, stale pages/details, abort/retry, single listener, no extra ticket GET outside display, dirty draft | R11,15–18 | Extend |
| T8 | Browser and disposable integration evidence below | Two sessions, both themes, visual, keyboard and request traces | R1–14,16–18 | New |

Run affected files per increment and the complete gates after independent review. Use Node 22.18+ within 22.x and clean emulator-only example settings in an isolated QA copy. No lint script exists. Review manually.

- Root: `npm.cmd --prefix api ci`, `npm.cmd --prefix web ci`, `npm.cmd --prefix api test`, `npm.cmd --prefix web test`, `npm.cmd --prefix web run build`. Expect passing suites and bundle. Record warnings, sizes and skips. With emulators stopped set GIGTRACK_SEED_OFFLINE=1 for `node --test --test-name-pattern=T12 api/test/seed.test.js` then clear it.
- Run each entry separately with `firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node --env-file=api/.env.example api/<entry>"`. Entries are `scripts/check-firestore.js`, `integration/{auth,firestore-rules,write-records,write-api,read-api,pagination,read-ui}.js` and `integration/seed.js` with each argument full, recovery and browse. Require zero failures including mounted UI.
- Start `firebase.cmd emulators:start --only 'auth,firestore' --project demo-gigtrack`, `npm.cmd --prefix api start` and `npm.cmd --prefix web run dev -- --host 127.0.0.1` separately using verified local settings. Seed disposable data exceeding 20 artists and tickets. In isolated regular/admin contexts exercise registration, login, CRUD and guards. Edit a linked event in B while A displays a cold ticket detail then a scrolled list. Verify new fields, page-one reset and continuation. Record redacted GET counts for combined changes within one flush, separate changes, other routes, Dashboard and dirty editor. Correlate with fake-timer tests for exact coalescing. Check logout, deletion, session switch and listener disposal.
- Capture and inspect both themes at 320, 375, 390, 768, 1024, 1440 and 1920 CSS px across Home, auth, Dashboard, each catalog, details, editor and navigation. Include About, errors, Admin, sorting, empty/loading/retry, modal and validation states at narrow and wide sizes. Check clipping, art, spacing, overlap, long text and overflow. Exercise keyboard, touch, focus return, reduced motion, labels, live regions, contrast (4.5:1 normal, 3:1 large text and controls) and 24px minimum targets. Record engine, widths, state, findings, fixes, screenshot paths and untested assistive technology.
- Require fresh independent plan approval before development, independent code approval before Task Testing and renewed review for fixes. In `work/ui-ux-polish/test-report.md` separate mocked, emulator, browser and manual evidence, versions, actual files and increment sizes, design inventory, limitations, cloud isolation and reproduction steps. Stop after passing testing for student visual approval before GitOps.

## Placeholders and tech debt

No deferred requirement or temporary stub. Local artwork is final for this scope. Record any newly agreed deferral with TODO(TD-ui-ux-polish-N), task tech-debt.md and removal task. Post-GitOps doc-updates preserves Tasks 0–13 and orders 14 polish, 15 optional Storage, 16 audit and 17 deployment.

## Size

Each row fits approximately 300 production lines, ≤10 production files and ≤1 runtime dependency. Count actual changes including generated manifests and asset sizes after each increment. Split before exceeding limits and keep each intermediate application runnable.

## Risks

- Existing tests use exact text, selectors and record equality. Retain role, value, order, navigation and request-count assertions when adapting them. Verify real native dialog behavior in-browser.
- Release API projection before requiring it in the client. Verify stale callback suppression, existing listener ownership and costs independently of screenshots. Never use live credentials or cloud data for tests.
