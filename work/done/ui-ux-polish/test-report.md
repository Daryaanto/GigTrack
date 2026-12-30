---
task: ui-ux-polish
artifact: test-report
round: 1
tested_commit: 233cdb7
verdict: pass
---

# Test report for Electric Night, round 1

## Environment

- Windows NT 10.0.26300, Node 22.18.0, npm 10.9.0, OpenJDK 24, Firebase CLI 14.14.0, Firestore emulator 1.19.8. The isolated archive contained only `api`, `web`, `firebase.json` and `firestore.rules` from HEAD. Used the example settings and disposable `demo-gigtrack` on loopback. No cloud data, credentials or deployments.
- Confirmed scope v2, approved critique for plan v1 and approved review of `db9935c`. The diff from review to HEAD excluding work was empty. No product edits or Git writes by the tester.
- Clean npm installs used the pinned Node executable with npm-cli.js and optional dependencies, audit and funding output disabled. Local cache supplied API dependencies. The web install needed the pinned Lucide tarball from npm. Windows initially blocked npm cleanup and the JDK security file. Retried with access, a defined ComSpec and isolated CLI config. No test failures from those setup attempts.

## Automated tests

| Run from repository root | Result |
| --- | --- |
| `npm --prefix api ci`, `npm --prefix web ci --include=optional` | 306 and 221 packages. Deprecation warnings for uuid 8/9, whatwg-encoding and lucide-vue-next 0.468.0. |
| `npm --prefix api test` | 93 passed, 0 failed, 1 opt-in offline test skipped |
| With emulators stopped, `GIGTRACK_SEED_OFFLINE=1` for `node --test --test-name-pattern=T12 api/test/seed.test.js` | 1 passed, 0 failed. Cleared flag afterward. |
| `npm --prefix web test` | 322 passed in 17 files, 0 failed, 1 emulator test skipped. Vitest suggested jsdom pooling. |
| `npm --prefix web run build` | Passed. HTML 0.91 kB, CSS 35.03 kB, JS 490.99 kB. Gzip 0.51, 7.42 and 160.61 kB. No lint script. |

Run each emulator entry separately on a fresh pair with `firebase emulators:exec --only "auth,firestore" --project demo-gigtrack "node --env-file=api/.env.example api/<entry>"`. The first entry is `scripts/check-firestore.js`. Remaining entries use `integration/<name>.js`, with the seed mode as a separate argument.

All 11 isolated entries exited zero. Firestore smoke read and Auth role/token script succeeded. Rules passed 129, write-records 11, write-api 6, read-api 1, pagination 1 and read-ui 1. Seed full, recovery and browse passed one scenario each. Browse included a second mounted Vue run against four artists, eight events and sixteen tickets. No failures or skips in these entries. The API doubles additionally checked that detail still uses three reads and POST only one transactional event check.

### Planned coverage

Web names below refer to `web/test/<name>.test.js`. The offline suites use doubles and jsdom. Counts above exclude the emulator runs.

| Plan test | Exists and checked | Result |
| --- | --- | --- |
| T1 | App, AuthNavigation, AuthStore for persistence, shell, guards, returns and credentials | pass |
| T2 | EntityImage, ReadState for image identity, fallback, announcements and retries | pass |
| T3 | DashboardView, Dashboard, FirebaseCatalog, CatalogRealtime for metrics, dates, retry and listener lifecycle | pass |
| T4 | ReadView, EventSort, CatalogStore and mounted ReadIntegration for lists, ordering, focus, continuation and details | pass |
| T5 | CatalogForms, CatalogValidation, Relationships, AuthNavigation, ReadView for editors, feedback, claims and dialog behavior | pass |
| T6 | `api/test/ticket-response.test.js` and read-api, pagination, write-api, write-records, seed for five projections, rejection, permissions, races and persistence. Doubles count existing parent reads and transaction calls. | pass |
| T7 | Api, CatalogStore, CatalogRealtime, ReadView, DashboardView, CatalogForms for validation, baseline timing, stale results and active displays. Fake timers isolate the 100 ms flush. | pass |
| T8 | Browser and disposable integration checks below | pass |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Theme and first paint | T1, E1 | pass |
| R2 Shell and navigation | T1, E1, E6 | pass |
| R3 Public pages and account flows | T1, E1–E2 | pass |
| R4 Artwork and fallback | T2, E6 | pass |
| R5 Dashboard and live status | T3, E4 | pass |
| R6 Artist and ticket lists | T4, E3–E4 | pass |
| R7 Event sorting | T4, E3 | pass |
| R8 Details and links | T4–T5, E4, E6 | pass |
| R9 Admin and six editors | T5, E2, E5 | pass |
| R10 Feedback and deletion | T2, T5, E5 | pass |
| R11 Session and access boundaries | T1, T3–T7, E2, E4 | pass |
| R12 Accessibility practices | T1–T5, E1, E3, E5–E6 | pass |
| R13 Responsive visual matrix | E1, E6 | pass |
| R14 Reviews, increments and testing | Automated tests and inventory | pass |
| R15 Response contract and cost | T6, README ticket contract | pass |
| R16 Cold ticket display | T7, E4 | pass |
| R17 Active refresh | T7, E4 | pass |
| R18 Bounded requests and reset | T6–T7, E4, README live updates | pass |

## Exploratory checks

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Coordinating session ran the guest production build in Chromium 140.0.7339.16 with external requests blocked. Open Home, About, missing, denied, Login and Register. Exercise menu, password controls, mismatch and blocked storage. | No catalog requests, usable theme and keyboard controls | Zero API requests. Escape restored the menu trigger. Password reset, mismatch focus and return query passed. Blocked storage allowed light through About and reset to dark on reload. | pass |
| E2 | Request Artists as guest, register a regular account, open Add Artist, log in with wrong and correct Admin credentials, then change identities. | Safe return, denied form, error, authorized Admin | Registration returned to empty Artists. Form redirected to access denied. Wrong password showed an error. New identity received server confirmation. Emulator auth also verified 401, 403 and 200. | pass |
| E3 | Scroll beyond 20 artists and tickets, set name descending, add up to four criteria with Enter and touch, move, remove and reset. | Continued lists and bounded controls | Both lists reached 26. Fifth criterion disabled. Move and remove worked and reset left one criterion. | pass |
| E4 | Use separate regular, Admin writer and Admin draft contexts. Edit the linked event, combine changes, space changes, revisit inactive routes, delete and sign out. | Only affected active reads and no lost draft | See GET observations below. Remote deletion showed Record not found. The draft price stayed 135. | pass |
| E5 | Hold an Artists request, inject one 503 and retry. Submit an empty Artist, create and edit it, cancel deletion then confirm. | Skeleton, safe recovery, validation and modal keyboard behavior | Retry restored cards. Invalid name linked to feedback. Cancel focused on open, five Tabs stayed inside, Escape returned to Delete. Confirm showed Artist deleted. The mounted integration covered all three linked CRUD flows. | pass |
| E6 | Capture the authenticated matrix with touch and reduced motion enabled, inspect rendered views and compare viewport and document widths. | Readable forms, controls, art, data and status | No horizontal overflow or broken images detected. Contact sheets showed wrapping long names and usable controls across breakpoints. | pass |

### Browser reproduction and request evidence

With empty emulators, use the example environment files, start Express and Vite on loopback and open separate browser contexts. This run used the same Express app on a temporary port, Vite's local server on 5173 and Playwright Chromium 140.0.7339.16. Register a regular account. Grant two disposable Admin identities via the local Admin SDK. Create 26 artists including a long unbroken label, six future concerts and 26 tickets linked to the first concert. Observe GETs in the receiving context only, excluding initial navigation unless stated. Send authenticated PATCH and DELETE requests through Express from the writer context. No token capture is needed.

| Receiving screen and action | GETs observed |
| --- | --- |
| Direct ticket detail, then rename parent | One initial ticket detail, then one ticket detail. No event lookup. Event name, venue, date and numeric price were present. |
| Pause receiver Firestore networking, edit event and ticket, then reconnect with both counters advanced | One detail GET and both values updated. This creates one combined notification. T7 controls exact same-window timing independently. |
| Event and ticket edits 600 ms apart | Two detail GETs |
| Load 26 tickets, return to top and edit parent | One ticket page GET without cursor, back to 20, then scroll to 26 again |
| Parent edit while on Dashboard, Artists or a dirty ticket editor | Dashboard and editor each reloaded Events once. Artists made zero GETs. No ticket GET in any of these cases. |
| Remote ticket deletion, then sign out and change parent | One ticket detail GET on deletion. Zero GETs after logout. |

### Visual evidence

Both themes at 320, 375, 390, 768, 1024, 1440 and 1920 CSS px. Guest coverage included all six public views in E1. Authenticated coverage included Dashboard, the Account disclosure, Artists, Events, Tickets, each detail and the Event editor. Also checked empty, loading, retry, missing, validation, Admin, sorting and modal states at 320 dark and 1440 light. The fixed emulator warning remained enabled.

- [Screenshots](screenshots/) use `<view>-<theme>-<width>` names. The coordinating session inspected nine guest production PNGs and checked dimensions and image loads across the public matrix. The authenticated matrix was inspected as temporary contact sheets. The 19 selected local JPEGs cover all seven widths.
- Sampled guest Login text and controls had minimum measured contrast of 5.68:1 dark and 5.86:1 light. Navigation and form controls were 44 px tall. The isolated 21.69 px footer link had space for the 24 px target spacing exception. Authenticated samples at 320 and 1440 flagged the 20 px Dashboard metric links inside separately padded cards and 23 px event titles with a full-card hit area. No undersized buttons or fields surfaced. With reduced motion enabled, the theme button computed a 0s transition.
- For student review, inspect the Dashboard, narrow ticket details, long Artist name, sort panel and dialog. Try Tab, Escape, theme switching and mobile navigation. Repeat the two-session edits with DevTools open to check request scope.

### Design and change inventory

The [development log](dev-log.md) lists changed files per increment and [review](review.md) identifies their commits. The reviewed diff spans 73 files (+4206/−612). Production file counts and additions/removals below use the development log conventions, including the two README changes in H1/H2.

| Increment | Files and lines | Inventory |
| --- | --- | --- |
| A1, A2 | 5 +111/−9, 6 +282/−0 | Theme bootstrap, tokens, base controls, Inter and Space Grotesk with licenses and 74,008 font bytes |
| B1, B2, C | 9 +148/−13, 2 +164/−64, 3 +217/−0 | Favicon, BrandMark, AppNavbar, recovery views, EntityImage, artwork styles, ReadState and licensed Lucide icons, the sole added runtime dependency |
| D1, D2, E1, E2 | 2 +184/−3, 1 +132/−69, 5 +67/−15, 2 +170/−81 | Home, About, AuthView, LiveStatus, DashboardView and previews |
| F, G1, G2 | 4 +137/−21, 3 +32/−10, 1 +86/−53 | ArtistCard, EventCard, catalog styles, ReadView and EventSortControls |
| H1, H2, H3, I | 2 modules + README +36/−10, 3 modules + README +45/−21, 4 +93/−9, 3 +163/−80 | API read-records and write-records, catalog-realtime, read guards, catalogRecords, TicketCard and RecordDetail |
| J1, J2, K, L | 2 +116/−41, 3 +92/−36, 4 +117/−59, 2 +47/−14 | AdminVerificationView, CatalogFormView, EventFields, TicketFields, RelationshipPicker, DeleteRecord, notice handling, keyboard order and warning clearance |

## Failures

No product failures. The first browser script stopped after a successful Artist PATCH when its text locator matched the hidden delete dialog before the visible heading. A focused rerun targeted the heading and verified the remaining steps. One transient Firestore transport warning occurred during navigation. Subsequent server-confirmed updates and request checks passed.

## Known issues to record

- Minor review F1 remains accepted debt. Whitespace-only legacy ticket or event IDs can appear blank and leave the event link unnamed. Ordinary IDs were used in the browser fixtures.
- Chromium only. No physical touch device, screen reader, Firefox, WebKit or exhaustive contrast audit. No cloud verification. The local Auth warning is emulator-specific.

## Decision

Pass. Stop for student visual approval before task-gitops. The student owns staging and commits.

