---
task: frontend-crud
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan: Entity Forms & Frontend CRUD

## Summary

Add reusable local Vue drafts for Task 8.a and connect them to the shared catalog for Task 8.b.
Keep one Pinia per application, one authenticated HTTP boundary and the current read pages.
Ship only complete, guarded flows in six independently tested implementation commits on `frontend-crud`.
Scope v1 was confirmed in `109ffb7`. Independent critique precedes development.

## Context

- Task 4's `useRead` validates projections and discards late reads. Its permissive fixtures include zero prices and repeated IDs. Preserve read compatibility while enforcing stricter writes.
- Task 6's `auth.initialize()` waits for claims. `generation` changes on UID transitions, while same-UID refresh temporarily clears admin and unmounts protected admin views. Address TD-authentication-2 without another observer.
- Task 7's `catalog-validation.js`, `write-router.js` and `write-records.js` enforce field allowlists, merged PATCH validation, parent existence and transactional deletion restrictions. Express remains authoritative (SEC-1, DATA-1).
- Follow docs/ARCHITECTURE.md, ES modules and async actions (JS-1). Keep Task 9 feedback and Task 10 features separate. Use student-only Git writes and separate artifact commits (GIT-1).

## Files

Production paths relative to `web/src/`. Test files and harness changes are enumerated under Tests. No deletions.

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | `api.js` | modify | Share secure transport and classify mutations |
| 1 | `catalogRecords.js` | create | Shared ID and projection checks extracted from useRead |
| 1,2 | `useRead.js` | modify | Use shared checks, then delegate loads and watch revision and retry |
| 2 | `stores/catalog.js` | create | Coordinate loads, writes, invalidation, pending state and feedback |
| 3 | `App.vue` | modify | Preserve authorized form instance across same-session claim refresh |
| 3,4,5 | `router.js` | modify | Register guarded create/edit pairs only for enabled resources |
| 3,4,5,6 | `views/ReadView.vue` | modify | Add enabled links, success status and confirmed delete |
| 3,4,5 | `views/CatalogFormView.vue` | create then extend | Local draft, loading, artist input, field components and submission |
| 3,4,5 | `catalogForm.js` | create then extend | Editable fields, defaults, validation and diff |
| 3,6 | `useMutation.js` | create then extend | Share active-view checks, safe messages and navigation |
| 4,5 | `components/RelationshipPicker.vue` | create then extend | Filtered native choices, selected values and lookup states |
| 4 | `components/EventFields.vue` | create | Event inputs and lineup changes |
| 5 | `components/TicketFields.vue` | create | Event choice and decimal price |
| 6 | `components/DeleteRecord.vue` | create | Inline confirmation and conflict handling |

## Steps

### Step 1. Authenticated transport

Keep apiGet's signature, GET options and admin verification path. Add apiWrite(auth, resource, {method,id,body,signal}). Validate catalog membership, method, ID presence and body shape before token retrieval. Reject blank write IDs, unsafe segments, arbitrary destinations and admin writes. Encode raw IDs once. Use fixed headers, same-origin mode and redirect error. No caller-supplied fetch overrides.

```js
// Write path only. Capture generation before waiting. Recheck after each await.
const stale = () => signal?.aborted || generation !== auth.generation
if (stale()) return { kind: 'cancelled' }
if (!auth.signedIn || !auth.admin || auth.rolePending) return { kind: 'forbidden' }
const token = await auth.token()
await auth.initialize()
if (stale()) return { kind: 'cancelled' }
if (!auth.signedIn || !token) return { kind: 'session' }
if (!auth.admin || auth.rolePending) return { kind: 'forbidden' }
```

Classify signed-out entry as session before the role guard. Catch token, fetch and parse failures. Accept only expected status and valid projection (matching target for PATCH), skip JSON for 204. Recheck generation and settled claims before releasing results. Never log tokens, display raw exceptions or retry writes automatically (API-1).

### Step 2. Catalog state and read synchronization

Move fetchState logic to a Pinia load(resource,id,signal) action for reads, edit targets and lookups. Keep per-consumer state and AbortController cleanup in useRead. Watch resource, ID, auth generation, catalog revision and an optional retry counter. Check captured revision, generation and abort before publishing. Preserve read states and independent simultaneous loads.

Expose create/update/remove over one guarded write action. Take a synchronous single-write lock per app before awaiting, release in finally only for the owning operation. Reset pending, notices and operation identity on generation change or settled admin loss. Observe settled claims with batched Vue watch so transient admin=false before rolePending=true is harmless. Abort obsolete requests, discard late results and invalidate visible reads on access changes.

Increment revision after confirmed writes even if the submitting component has gone away. Refetch mounted consumers and always load on entry. This costs reads but avoids maintaining optimistic copies of related data. Keep requests already dispatched alive across navigation to observe completion. Cancel before dispatch if the originating view has left. Never apply an obsolete result to a new route. Scope one-shot success feedback to generation and destination, consume on arrival and clear on diversion.

### Step 3. Shared form and artist flow

Add named guarded routes and links per enabled collection. Use a shared enabled-resource list exported from catalogForm.js. Keep RouterView keyed by generation and additionally by form resource and ID for form routes. Preserve the existing admin verification gate. For a previously authorized form only, retain its component during pending claims for the same generation and route. Gate its entire rendered form subtree with resolved admin v-if, retaining draft values in the parent setup. On confirmed loss unmount and use existing accessRedirect. Never mount a new form on unresolved claims.

Create local defaults or initialize once from a successful detail load, cloning arrays into separate baseline and draft values. Do not fetch a list for create. Show loading, retryable read errors and missing target with return link. Avoid overwriting dirty drafts during refetch. Use labeled required name, nonblank checks, native submit and explicit Cancel returning to list or original detail. Disable fields and actions while saving, guard handler reentry, and show unchanged feedback without a request.

```js
// values contains normalized editable fields only. Compare arrays by ordered contents.
const body = Object.fromEntries(fields[resource].filter(key =>
  !baseline || JSON.stringify(values[key]) !== JSON.stringify(baseline[key])
).map(key => [key, values[key]]))
```

Capture a per-mount operation identity and route before submit. Invalidate on route change or unmount including away-and-back. After settlement check operation, generation, current route and resolved admin before errors, notices or router.replace to saved detail. Separate navigation failure from write failure. Preserve draft on recoverable errors. Use role=status/alert, visible focus, inherited colors, wrapping actions, bounded fluid inputs and scoped styles for both themes.

### Step 4. Events and artist picker

Enable events atomically with required name, venue, type (concert/festival), native date plus four-digit ISO calendar round-trip, and artistIds. Picker uses useRead for artists, a labeled case-insensitive search and native selector with explicit add/remove buttons for festival, single selection for concert. Keep selected labels visible across filters. Distinguish duplicate names with minimal unique context. Exclude selected IDs from additions and reject duplicates in validation. No lineup maximum.

Retain the concert artist when switching to festival. When switching back with multiple artists require explicit single reselection and explain the reset. Allow correction of legacy invalid lineups. Block Save until choices load and every selected ID exists and cardinality is valid. Distinguish loading, empty, no matches, failure with retry and vanished choices with removal/replacement. On relationship 400 refresh options without clearing other fields or silently substituting records.

### Step 5. Tickets

Enable tickets with single event selection using name, date and venue in filter and labels. Keep raw eventId internal. Require number input with step=any, reject blanks, nonfinite and nonpositive values, convert with Number before diffing. Retain preselected event, decimal price and unavailable-choice recovery. Reuse shared validation and failure handling.

### Step 6. Confirm deletion and prove persistence

Mount DeleteRecord only on a loaded authorized detail, keyed by resource and ID. Show inline named confirmation with event context or ticket price and identifying ID where needed. Focus Cancel, restore trigger focus on cancel, disable repeat actions while pending. Recheck target before confirmation. Use shared mutation logic to replace with list on 204. Keep record visible on 409, explain linked events or tickets and require explicit dependency changes. On missing target invalidate detail and offer list navigation. No cascades.

Extend the mounted read integration inside its existing emulator-only admin window. Preserve original assertions and run CRUD only when explicitly enabled by read-ui, never implicitly during seed browse. Create uniquely named linked temporary records, verify independent authenticated GETs after each UI write and 404s after deletion. Use child-first cleanup of only created IDs in finally and retain fixture cleanup. Bound runner and child timeouts.

## Interfaces and data

- For each of artists, events and tickets use `/<resource>/actions/new` and `/<resource>/:id/edit`, named resource-new and resource-edit, both requiresAuth and requiresAdmin. Dedicated routes reuse safe login returns, refresh and history without dialog focus management. Single IDs including new and actions still resolve to detail.
- POST /api/{resource} sends the full editable object (201). PATCH /api/{resource}/{id} sends only changed keys (200). DELETE uses the detail path without body or content type (204). No ID field, schema, auth provider, configuration or package changes.
- Map 400 to input/relationship guidance, 401 to sign-out/sign-in advice, 403 to denied access, 404 to missing, 409 to dependency guidance. For 500/503, malformed replies and network loss show safe failure guidance including checking the catalog before retrying uncertain writes.

## Tests

Paths relative to repository root. Add focused tests with each increment (TEST-1).

| ID | File | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | web/test/Api.test.js | All verbs, status/body, encoded IDs, rejected paths, current token, role refresh, stale token/fetch/JSON, 204, malformed and sanitized failures | R9,R12,R13 | extend |
| T2 | web/test/CatalogStore.test.js | Concurrent detail/options, invalidation, late reads, lock ownership, reset, logout, role loss and late commits | R10,R13 | new |
| T3 | web/test/AuthNavigation.test.js | All form routes, guest returns, user denial, pending claims, same-UID refresh during save, loss/switch, refresh/history and literal IDs | R7,R8,R13 | extend |
| T4 | web/test/CatalogForms.test.js | Mounted create/edit per resource, seeded shapes, labels/types, prefill, blank/unchanged, cancel, double submit, payloads, detail/list updates, missing, stale navigation, failed draft retention | R1,R2,R6,R8–R10,R12,R13 | new |
| T5 | web/test/Relationships.test.js | Search 100/300, duplicate labels, dates, switches both ways, four artists, duplicates, decimal conversion, unavailable references, empty/error/retry and 400 recovery | R3–R6,R12 | new |
| T6 | web/test/ReadView.test.js | Resolved-only controls, each delete/cancel/confirm, 409s, 404, 401/403, network/server failures, stale target and refreshed list | R7,R10–R13 | extend |
| T7 | api/integration/read-ui.js, web/test/ReadIntegration.test.js | Opt-in mounted linked CRUD, restricted deletes, user read-only before grant and after revoke, persisted reads/removals | R1–R5,R7,R9–R14 | extend |
| T8 | api/test, api/integration, web/test | All existing regression suites and build | R14 | existing |

Run in a disposable copy of tracked inputs plus current planned changes, excluding real environment files, private keys, credentials and local overrides. Use isolated CLI configuration and the exact demo exports and Confirm-FreePorts from work/done/authentication/test-report.md (Reproduction). Preserve tracked public examples required by tests. Require demo-gigtrack, loopback Auth 9099 and Firestore 8080, repository rules and empty fresh emulators. Never import or reset existing state.

```powershell
npm --prefix api ci
npm --prefix web ci
npm --prefix api test
Push-Location web
npx vitest run
Pop-Location
npm --prefix web run build
Confirm-FreePorts
$env:GIGTRACK_SEED_OFFLINE='1'
node --test --test-name-pattern=T12 api/test/seed.test.js
Remove-Item Env:GIGTRACK_SEED_OFFLINE
foreach ($suite in 'auth','firestore-rules','read-api','read-ui','write-api','write-records','seed full','seed recovery','seed browse','smoke') {
  Confirm-FreePorts
  $file,$scenario = $suite.Split(' ')
  $command = "node api/integration/$file.js $scenario"
  if ($suite -eq 'smoke') { $command = 'node api/scripts/check-firestore.js' }
  firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack $command
  if ($LASTEXITCODE -ne 0) { throw $suite }
  Confirm-FreePorts
}
```

Check each exit code. Run focused Vitest files per step and full regressions after independent review. No lint script. Inspect keyboard navigation, narrow/wide layouts and themes on disposable local services where available. Record counts, skips, reruns and Windows child timeouts (KI-api-validation-crud-1). Separate mocks, mounted jsdom, emulator persistence, browser evidence and unexecuted student cloud verification.

## Placeholders and tech debt

No deferred scope or stubs. Record any newly agreed deferral in work/frontend-crud/tech-debt.md with matching TODO(TD-frontend-crud-N) and removal task. Leave the existing cloud startup workaround and unrelated read-label debt unchanged.

## Size

Estimated changed production lines/files by step: 1 ~125/3, 2 ~150/2, 3 ~285/6, 4 ~270/6, 5 ~125/6, 6 ~145/3. Zero new dependencies. Count actual additions and deletions before each student commit. Split before exceeding roughly 300 lines or 10 files, keeping incomplete flows inaccessible.

## Risks

- Navigation or logout cannot undo a dispatched write. Discard stale UI effects and refetch on return. A lost response may require manual verification.
- Existing tokens can retain old claims until refresh. Use the existing observer and server checks. No new claim management.
- Stop after Task Testing for student GUI verification. Keep roadmap, docs, archive and GitOps untouched.
