---
task: validation-feedback
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan: Task 9 — Validation Feedback

## Summary

Extend the existing Vue editors with several simultaneous field errors and predictable correction timing.
Use authenticated status results and refreshed relationship lists to explain rejected writes safely.
Keep progress and success tied to the initiating administrator and destination. Verify all nine operations through the existing mounted emulator suite.

## Context

- Confirmed scope v1 at `3c0b107` on `validation-feedback`. Preserve the roadmap and one branch under GIT-1. Independent critique precedes implementation.
- `docs/ARCHITECTURE.md` and Tasks 6–8 establish generation-keyed App editors, temporary claim resolution, local drafts, partial PATCH, revision-driven useRead and serialized Pinia writes.
- `api/src/catalog-validation.js`, `read-records.js` and `write-router.js` define accepted values and a single error string. Express remains authoritative (DATA-1, API-1, SEC-1).
- Keep ES modules and async/await (JS-1). Preserve the emulator warning clearance and leave cloud startup debt TD-api-validation-crud-1 untouched.

## Files

Paths below are relative to `web/`. Test rows in the Tests section are also part of this inventory.

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | `src/catalogForm.js` | modify | Collect errors and build valid payloads |
| 2 | `src/views/CatalogFormView.vue` | modify | Interaction, focus, draft and recovery state |
| 3 | `src/components/EventFields.vue` | modify | Venue, type, date and lineup feedback |
| 4 | `src/components/TicketFields.vue` | modify | Price and event feedback |
| 5 | `src/components/RelationshipPicker.vue` | modify | Accessible selection, unavailability and retry |
| 6 | `src/api.js` | modify | Distinguish transport and service outcomes for writes |
| 7 | `src/useMutation.js` | modify | Safe messages, recovery and guarded navigation |
| 8 | `src/views/ReadView.vue` | modify | Destination notices, pending and delete failures |
| 9 | `src/components/DeleteRecord.vue` | modify | Confirmation, busy and recovery controls |
| 10 | `src/stores/catalog.js` | modify | Guard ownership of queued notices |

## Steps

### Step 1. Collect validation results (files 1, T1)

1. Extract pure `fieldErrors(resource, draft, options)` keyed by editable field. Return one actionable message per failing field. Reuse relationshipError and validId, nonblank IDs and full-list membership. Separate missing selection, duplicate IDs, unavailable IDs and incorrect count. A failed/loading list cannot establish that an ID vanished. Block writes until usable choices arrive.
2. Check well-formed nonblank names and venue without changing whitespace. Require the exact type and date format and retain UTC round-trip validation including past and leap dates. Require one concert artist or at least two distinct festival artists without a cap.
3. Accept numeric seeded prices and complete decimal strings including fractions and exponents. Reject empty, partial, nondecimal and nonfinite values before constructing a payload. Keep required, numeric and positive messages distinct.

```js
const raw = typeof price === 'string' ? price.trim() : ''
const decimal = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/
const amount = typeof price === 'number' ? price : decimal.test(raw) ? Number(raw) : NaN
```

4. Have submission reuse these checks, retain its existing first-error interface for the current editor and return the map on invalid input. Convert valid prices before the existing diff. Preserve no-change feedback, cloned arrays and changed-fields-only PATCH. Update direct message assertions for more specific guidance.

### Step 2. Integrate accessible fields (files 2–5, T2–T3)

1. Add novalidate and keep native labels and constraints. Preserve numeric step-any input, track native badInput separately on input for incomplete numeric text, and never submit a coerced prefix. Handle incomplete date input similarly. Keep application messages visible without native popups.
2. Compute errors from the draft and full options. Reveal touched fields on blur, single selection, committed Add/Remove and type change (also recheck lineup). Do not treat search or a festival candidate as committed. Retain the explicit concert reset and reselection explanation. Show every error on Save, including missing relationships. Allow invalid attempts to reach validation when choices are usable. Replace obsolete disabled assertions with no-request and visible-guidance assertions.
3. Pass visible errors and touch events through child components. Pair each invalid control with aria-invalid, aria-describedby and stable adjacent text IDs, including the relationship select. Render lookup progress, empty and retry guidance independently of pristine validation. Keep unavailable selections identifiable. Use one live summary for invalid submission and linked inline text for corrections.
4. After invalid Save wait for nextTick and focus the first invalid control in DOM order or a tabindex=-1 summary when unavailable. Never refocus while typing. Use text, borders, inherited contrasting colors, wrapping and visible keyboard outlines in both themes.
5. Clear obsolete local/no-change feedback on edits. Reset interaction state on a new baseline, preserving dirty drafts on background refresh. Reuse App keys for record, mode and identity changes. Keep same-account role refresh behavior.

### Step 3. Recover from failures (files 2, 5–9, T3–T5)

1. Preserve request allowlists, token and active checks, cancellation precedence and GET results. Classify rejected write fetch separately from response decoding, map 500/503 to service guidance and retain a safe fallback for malformed JSON, unexpected statuses and invalid projections. Require existing 201/200 matching projections or 204. Never render response text or exceptions.
2. Use fixed messages in useMutation. Keep 401 sign-in guidance without replay and explain 403 denial without changing claims. On 400 retain the draft and general correction guidance, refresh only relevant options via the existing retry ref and expose relationship feedback when a successful refreshed list proves a selected ID unavailable. Offer Retry on failed lookup and when a selected ID vanishes, even with other choices present. Clear stale validation guidance on correction and allow explicit resubmission.
3. Keep missing edits and deletes out of create mode. Offer a list link immediately on 404 even if the follow-up read fails. Keep 409 detail and confirmation with specific event or ticket dependency instructions. No cascading changes.
4. For uncertain network, service or malformed outcomes explain that completion is unconfirmed. Keep an explicit catalog link opening a separate tab with noopener to preserve the draft, with instructions to check before manual retry. Account for per-tab authentication by explaining sign-in if needed. No automatic replay. Retain critical feedback until correction, cancellation, navigation or explicit retry.

### Step 4. Coordinate feedback across routes (files 2, 7–10, T2–T7)

1. Keep catalog.pending as the write lock and saving as the existing origin/navigation guard. Disable conflicting controls and guard handlers, including repeated confirmation. Announce saving/deleting via status and aria-busy on the affected controls, outside the live message. Show neutral waiting text elsewhere without naming another record. Preserve Cancel/Escape focus behavior and restore usable controls on failure.
2. Retain route object, mounted, generation, admin and role-resolution checks around asynchronous work. Dispatched late successes still invalidate reads. Do not update stale forms or redirect. Clear local delete errors and notices on confirmed role loss even if ReadView remains mounted. Hide them while resolving. Store reset already handles identity changes.
3. Queue one operation-specific notice for the resolved destination. Return an ownership handle from announce so failed navigation can clear only its own pending notice. Keep takeNotice single-use and discard on diversion. On confirmed success with failed navigation show one local confirmation and catalog link only if still active, preventing accidental duplicate creation.
4. Consume at the matching list or detail, retain through read refresh, and add an accessible Dismiss button outside the polite status. Clear on leaving or starting a subsequent mutation. No timed queue. Verify the nine combinations and the full mounted flow.

## Interfaces and data

Add the field map and child interaction bindings above. Keep `submission` body/error compatibility, with optional errors. Extend internal write kinds with network and service. Use existing form-level strings plus a recovery kind for link visibility. No HTTP, schema, auth, configuration or dependency changes. Local validation avoids a form framework. Rechecking choices costs a GET after rejection but avoids parsing prose or extending the API. Single-use notices avoid duplicate queues and require explicit destination consumption.

## Tests

| ID | File | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | `test/CatalogValidation.test.js`, `test/Relationships.test.js` | Multiple errors, malformed Unicode, blank text, date/type boundaries, duplicates, cardinality, unavailable choices, numeric edge cases, decimal diff and seeded values | R1–R5 | create first, modify second |
| T2 | `test/CatalogForms.test.js` | Quiet pristine, blur, focus, corrected errors, labels and descriptions, no invalid writes, reset across modes/IDs, seeded PATCH, pending and failed saves, late replies | R1–R2, R5–R11 | modify |
| T3 | `test/Relationships.test.js` | Picker timing, type reset, four artists, price feedback, inaccessible choices, 400 refresh failure then replacement and successful retry, retained values | R1–R5, R8, R11 | modify |
| T4 | `test/Api.test.js` | 400/401/403/404/409/500/503, malformed bodies, transport, safe projections, no replay or raw details | R5–R8 | modify |
| T5 | `test/ReadView.test.js` | Delete conflict, missing, denied, ambiguous and delayed responses, focus, dismissal, route reuse, role loss and logout | R6–R11 | modify |
| T6 | `test/CatalogStore.test.js` | Lock release, stale owners, diversion, session switches, claim refresh and delayed notice cleanup | R6, R9–R10 | modify |
| T7 | `test/ReadIntegration.test.js` | Mounted real HTTP and emulator sequence below | R1, R5–R7, R9–R12 | modify |

Extend linkedCrud with a write counter to prove blank Save sends nothing. Before saving the first event, delete its selected temporary artist via authenticated apiWrite after the picker loads. Assert real 400, linked correction and intact draft. Create a replacement via apiWrite, refresh options via Retry (offer refresh on stale selection), select it and save. Use the replacement ID for later checks. Keep the existing created map synchronized for finally cleanup. Verify each operation notice once, persisted GETs, both conflicts, reverse-order deletion and regular User restrictions.

Run relevant Vitest files per step and all suites at completion (TEST-1). Use a disposable clean copy without local env files or credentials. Apply the [Task 7 demo exports and serial loop](../done/api-validation-crud/pr.md#how-to-test) before tests. From repo root run:

```powershell
npm.cmd --prefix api test
$env:GIGTRACK_SEED_OFFLINE = '1'
node --test --test-name-pattern=T12 api/test/seed.test.js
Remove-Item Env:GIGTRACK_SEED_OFFLINE
npm.cmd --prefix web test
npm.cmd --prefix web run build
$checks = @('scripts/check-firestore.js','integration/auth.js','integration/firestore-rules.js',
  'integration/write-records.js','integration/write-api.js','integration/read-api.js',
  'integration/read-ui.js','integration/seed.js full','integration/seed.js recovery','integration/seed.js browse')
foreach ($check in $checks) {
  firebase.cmd emulators:exec --only 'auth,firestore' --project demo-gigtrack "node api/$check"
  if ($LASTEXITCODE) { throw "Failed $check" }
}
```

Run offline T12 with port 8080 free. Require successful exit for each command. Report actual counts and conditional skips separately from emulator runs. No lint script. Check keyboard traversal, focus visibility, error readability and wrapping in both themes at phone and desktop widths with the [Task 8 browser checks](../done/frontend-crud/test-report.md#exploratory-checks). Distinguish mounted assertions from executed browser checks and unexecuted student cloud verification.

## Placeholders and tech debt

None planned. Record any newly deferred work with the required TODO and task tech-debt entry. Stop after independent review and Task Testing before GitOps, final docs or archival.

## Size

| Increment | Estimated changed production lines | Production files | New dependencies |
| --- | ---: | ---: | ---: |
| 1 | 95 | 1 | 0 |
| 2 | 225 | 4 | 0 |
| 3 | 155 | 7 | 0 |
| 4 | 150 | 5 | 0 |

Each fits independently. Measure additions plus deletions and split before exceeding the increment budget. Keep tests with their implementation and workflow artifacts in separate student commits.

## Risks

- Refresh races can replace drafts or misidentify stale IDs. Use existing useRead cancellation and only infer absence from a complete successful list.
- A lost response can conceal a committed write. Preserve inspection guidance and test single dispatch.
- DOM emulation cannot establish native bad-input behavior or screen-reader delivery. Record browser evidence and remaining limits separately.
