# GigTrack

Register with email and password to browse the shared catalog. Follow a ticket to its event and an event to its artists. Regular accounts have read-only access. Administrators can verify their role at `/admin` and [manage the catalog in GigTrack](#manage-the-catalog-in-gigtrack). Express authorizes every write. Signed-in sessions receive [real-time catalog updates](#real-time-catalog-updates). **Use synthetic data only.**

## Run the web client locally

Use npm and preferably Node.js 22.18.0 or later in the 22.x series. The web install, tests and build also passed on 22.12.0, with engine warnings from transitive dependencies. From the repository root, use fresh PowerShell terminals without cloud credentials or conflicting environment overrides. Copy the local examples once. If either file already exists, compare it with its example before starting. Keep local settings private.

```powershell
if (!(Test-Path web/.env.local)) { Copy-Item web/.env.example web/.env.local }
if (!(Test-Path api/.env)) { Copy-Item api/.env.example api/.env }
```

Install the web dependencies, run the default Vitest suite and start Vite. Restart Vite and rebuild preview files after changing web settings.

```sh
npm --prefix web ci --include=optional
npm --prefix web test
npm --prefix web run dev -- --host 127.0.0.1
```

On Windows, if Vite reports a missing Rolldown binding, check which Node executable npm uses. Running `npm-cli.js` explicitly with Node 22.18.0 and installing with `--include=optional` worked in [Task 9 testing](work/done/validation-feedback/test-report.md#known-issues-to-record).

Open the URL Vite prints. Home, About, theme switching and missing-page recovery work independently. For Artists, Events and Tickets, follow the [local browsing setup](#browse-local-records).

- Visit **Home** (`/`) and **About** (`/about`). Press Tab to reach **Skip to content**. On narrow screens, open **Navigation** and press Escape to return focus to its button.
- Electric Night starts in dark mode. Choose **Switch to light** or **Switch to dark**. GigTrack remembers your choice in local storage (`gigtrack-theme`). If storage is blocked, switching still works until reload.
- Open `/missing` to see **Page not found** and select **Return home**.

Stop Vite with Ctrl+C. To build the production files in `web/dist/` and preview them locally, run the following commands and open the printed preview URL.

```sh
npm --prefix web run build
npm --prefix web run preview -- --host 127.0.0.1
```

## Run the API locally

Offline tests need no Firebase services. Server startup validates the Firebase settings in the [local setup](#run-the-web-client-locally) even for health checks. Health needs no running emulators or credentials. From the repository root, install dependencies, run the tests and start the server.

```sh
npm --prefix api ci
npm --prefix api test
npm --prefix api start
```

The configuration tests use isolated processes and temporary files. The HTTP tests start their own listeners on available loopback ports. To check request logging alone, run `node --test api/test/request-logging.test.js`. For automatic restarts after source changes, use `npm --prefix api run dev`.

In another terminal, check the running server. Replace 3000 if you configured a different port.

```sh
curl.exe -i http://127.0.0.1:3000/api/health
```

An anonymous `GET /api/health` returns HTTP 200 with the media type `application/json` and the body `{"ok":true}`. This confirms that the API process responds. It does not check Firebase connectivity. Unknown paths receive Express's default HTTP 404 response.

## Browse local records

Install both packages and prepare the two environment files above. Use Java 21+ and Firebase CLI 14.14.0. Stop previous API and Vite sessions. Run these commands in separate terminals from the repository root. Wait for both emulators before starting the API and web client.

```powershell
firebase.cmd emulators:start --only 'auth,firestore' --project demo-gigtrack
npm.cmd --prefix api start
npm.cmd --prefix web run dev -- --host 127.0.0.1
```

Both examples select `emulator` mode and `demo-gigtrack`. The API requires `GCLOUD_PROJECT`, loopback Auth at `127.0.0.1:9099` and Firestore at `127.0.0.1:8080`. The browser uses `demo-key` and `http://127.0.0.1:9099` for Auth. The Firestore-only example still works for seeding.

Vite forwards `/api` requests to Express on `127.0.0.1:3000` in development and preview. To change the target, set the same free `PORT` in **both** the Express and Vite terminals before startup (in PowerShell, `$env:PORT = '4101'`). Vite does not read `api/.env`.

Open `/register` on the Vite origin and confirm a disposable password. Registration creates a regular account without verifying email ownership. Sign out and open `/tickets` as a guest. Login at `/login` returns you to the protected page. Reloading in the same tab restores your session. After **Sign out**, Back should show no protected data.

While signed in, select **Artists**, **Events** or **Tickets**. A fresh emulator shows empty lists until you [seed sample records](#seed-sample-records). Try `/artists/missing` for “Record not found.” With data present, select a ticket, follow its event link and then select an artist in the lineup. Each page shows a loading message while waiting and a safe error if the request fails. Stop each process with Ctrl+C.

| List page | GET endpoint | Response fields |
| --- | --- | --- |
| `/artists` | `/api/artists` | `id`, `createdAt`, `name` |
| `/events` | `/api/events` | `id`, `createdAt`, `name`, `venue`, `type` (concert or festival), `date` (YYYY-MM-DD), `artistIds` (array of strings) |
| `/tickets` | `/api/tickets` | `id`, `createdAt`, `eventId`, `price` (finite number, no assumed currency), `event` (response only) |

Each top-level record returned by GET, POST or PATCH includes a read-only `createdAt` in UTC with nine fractional digits, for example `2026-12-30T12:34:56.123456000Z`. Missing or invalid legacy timestamps appear as `null`. PATCH preserves the stored value. Supplying `createdAt` on POST or PATCH returns 400.

Send exactly one `Authorization: Bearer <Firebase ID token>` header on all six reads and on `GET /api/auth/admin`. Missing or invalid credentials return 401 (`Unauthorized`) with a Bearer challenge. Verification service failures return 503 (`Authentication unavailable`). Both signed-in roles see the same catalog, including seeded records.

Append `/:id` to a collection path for details, encoding the document ID once as a URL segment. IDs, names, venues, event types and dates are strings. A bare collection GET returns a JSON array (possibly `[]`). A detail GET returns one object. Both return HTTP 200 on success. The API takes `id` from the document path.

Ticket list entries, paginated items, detail responses and successful POST and PATCH responses include an `event` object containing only `name`, `venue`, `date` and `type`. The API reuses the event already read for relationship validation, adding zero Firestore reads per request. This summary is never stored on a ticket. Sending `event` in a write body returns HTTP 400. Deploy the API change before using a client that requires the summary.

### Real-time catalog updates

Dashboard shows whether live updates are connecting, connected or unavailable. If the connection fails, select **Retry live updates** from the warning on any signed-in page.

Changes saved through GigTrack appear in other signed-in sessions. The browser listens to `catalog_metadata/versions` and reloads the affected collection through Express. Artist and Ticket lists keep the visible cards and chosen order while rebuilding the loaded range from page one. Loading more pauses until the entire replacement succeeds. The refresh leaves scrolling alone, though the browser can adjust the position when the list shrinks. Event sort selections and unsaved form edits are preserved. Direct console edits and seed writes bypass live notifications.

An open ticket list or ticket detail also refreshes on **any event change** because the shared counter does not identify individual events. The existing listener groups event and ticket counters in a 100 ms window. One combined notification triggers one detail GET or one list rebuild. A list attempt requests up to one page per loaded group of 20, rounding up and always checking at least one page. For example, 40 visible rows require up to two sequential requests, each with its usual lookahead and relationship reads. The rebuild ends early if the list shrinks.

Pages use separate snapshots. A later notification supersedes the pending rebuild. A failed page, repeated cursor or duplicate record triggers one delayed retry from page one. If it fails again, the old rows remain visible with a warning. Choose **Retry refresh** to rebuild the range before loading more. A new notification or local write acknowledgement can start another rebuild. Losing the session clears protected results.

No background ticket refresh runs on inactive routes. Dashboard totals and ticket editor drafts keep their original ticket dependency. The dashboard event statistics and editor event choices still refresh independently. This uses the existing listener without polling or per-ticket lookups.

The local Firestore emulator loads the repository rules. For cloud verification, publish the tested rules in the matching Firebase project before testing with separate Admin and User sessions. The first successful catalog mutation creates the versions document. See the [verification steps](work/done/realtime-updates/test-report.md#student-verification).

### Browsing Artists and Tickets

Artists and Tickets load 20 records at a time, newest first. Use **Sort artists** to select **Name: A–Z** or **Name: Z–A**, or **Sort tickets** to select **Price: Low to High** or **Price: High to Low**. Both menus include **Newest first**. Each change returns to the top and requests the first 20 results in the new order. The controls remain available while loading and on empty lists.

Scroll near the bottom or activate **Load More** with the keyboard. If a later request fails, the current rows stay visible. Choose **Retry loading more** to retry the same page. Leaving and reopening a list starts a fresh traversal with its own last selection. Reloading, signing out or changing accounts restores both defaults.

Use `GET /api/artists?page=1&limit=20` or `GET /api/tickets?page=1&limit=20` with the same authorization header. The response contains `items` and `pagination`. While `pagination.hasMore` is true, append `&cursor=` and the URL-encoded `pagination.nextCursor` to the original request. Keep `page=1` on every request. The cursor identifies the last displayed document in that collection. The final page has `hasMore: false` and `nextCursor: null`.

The optional `sort` applies to the whole collection. For example, `GET /api/tickets?page=1&sort=price-asc&limit=20` starts with the lowest prices. Document IDs break ties in the same direction as the primary field.

| Resource | Default | Other orders |
| --- | --- | --- |
| Artists | `newest` by descending creation time | `name-asc`, `name-desc` by case-sensitive UTF-8 bytes |
| Tickets | `newest` by descending creation time | `price-asc`, `price-desc` by numeric price |

Keep the collection and order unchanged when continuing. The optional integer `limit` defaults to 20 and can change between requests within 1–100. Invalid, repeated or unsupported parameters and malformed, mismatched or older ID-only cursors return HTTP 400. Start again without a cursor after changing order. Events and detail routes do not accept pagination. The Events view loads the complete list and uses an English collator for text. Dashboard and relationship selectors also use complete lists independently of how far you scrolled.

Check [creation timestamp migration](#creation-timestamp-migration) before relying on newest pages. Firestore [omits documents missing the ordered field](https://firebase.google.com/docs/firestore/query-data/order-limit-data). There is no fallback scan. Records missing `createdAt` remain available through full reads and name or price order. A visible invalid order value produces a safe 500. Name ordering requires names within Firestore's [1,500 indexed UTF-8 bytes](https://firebase.google.com/docs/firestore/quotas). Longer names can be stored, but Firestore truncates indexed values and cannot guarantee correct ordering.

Each page reads up to `limit + 1` documents, plus distinct referenced events and artists for visible tickets. The explicit document ID and field ordering can also incur [index entry read charges](https://firebase.google.com/docs/firestore/pricing). Pages use separate snapshots. Deleting the anchor still allows continuation, while concurrent edits can move records across page boundaries.

Read errors have a single JSON field, for example `{"error":"Invalid ID"}` (400). A missing requested record returns 404 (`Record not found`). Invalid data, broken references, configuration or storage failures and the 10-second deadline return 500 (`Read failed`). Health remains available.

## Verify administrator access locally

A regular user visiting `/admin` reaches `/access-denied`. The read-only API check returns 403 (`Forbidden`) for a regular user and 200 with `{"admin":true}` for an administrator.

For a local demonstration, open the browser Network panel before registering a synthetic account. Note only the `localId` (Firebase UID) from the Auth emulator sign-up response. Never copy or share the full response, which contains tokens. A trusted operator can grant access from the repository root.

```powershell
$uid = Read-Host 'Disposable account localId'
node --env-file=api/.env api/scripts/admin-role.js grant --uid $uid --project demo-gigtrack
```

Sign out and back in, then open **Admin** to check server confirmation. To remove the role, use the same terminal.

```powershell
node --env-file=api/.env api/scripts/admin-role.js revoke --uid $uid --project demo-gigtrack
```

Sign out and back in again to verify denial. The script preserves unrelated claims. Serialize changes for each UID because Firebase replaces the entire claim map. **Previously issued tokens can retain access until expiry**, even after sign-out or role removal.

## Manage the catalog in GigTrack

Sign in as an administrator. Choose **Artists**, **Events** or **Tickets** and select **Add Artist**, **Add Event** or **Add Ticket**. To change a record, open its detail page and select **Edit**. The same controls work for seeded records. Regular users who open a form URL reach the access-denied page.

| Entity | Create | Edit | Required values |
| --- | --- | --- | --- |
| Artist | `/artists/actions/new` | `/artists/:id/edit` | Nonblank name |
| Event | `/events/actions/new` | `/events/:id/edit` | Name, venue, type, calendar date and artists |
| Ticket | `/tickets/actions/new` | `/tickets/:id/edit` | Existing event and positive price, including decimals |

For a quick local check, create an artist, a concert featuring that artist, then a ticket for that concert. Search artists by name and events by name, date or venue. A concert needs one artist. For a festival, select each performer and click **Add artist** until there are at least two distinct artists. Switching a multi-artist festival to a concert clears the lineup so you can choose one performer.

Fields show feedback when you leave them or complete a selection. If the draft is invalid, **Save** shows all current errors and moves focus to the first invalid field without sending a write. Messages update as you correct the draft. For example, try a price of zero, then enter 12.75. **Cancel** leaves without saving.

While a save or deletion is pending, wait for the progress message to clear. A successful save opens the detail page and a successful deletion opens the list. Each shows one confirmation. Select **Dismiss** to clear it.

- If the server rejects event or ticket input (400), GigTrack keeps the draft and refreshes the artist or event choices. Use **Retry** if loading fails. Replace unavailable selections and save again.
- If GigTrack cannot confirm a save, open the catalog link in a new tab and sign in there if needed. Keep the draft open while you check whether the change took effect. Check the list after an uncertain deletion too. GigTrack never automatically repeats an uncertain write.
- If the record is already gone, return to the list. If session verification fails, sign out and back in. Editing requires administrator access.

On a detail page, select **Delete** and check the record shown. **Cancel** or Escape dismisses the confirmation. **Confirm delete** returns to the list on success. A linked record stays visible with an explanation if deletion is blocked. To clean up the example, delete the ticket, then the concert, then the artist. Nothing is deleted automatically from related collections.

## Edit the catalog through Express

Send one `Authorization: Bearer <Firebase ID token>` header. The API verifies the token and checks for the boolean claim `admin: true` before decoding IDs or parsing bodies. The same rules apply to seeded, manually created and API records. Use `artists`, `events` or `tickets` for `{collection}`.

| Request | Input | Success |
| --- | --- | --- |
| `POST /api/{collection}` | All fields below | 201 with the complete record and Firestore-generated ID |
| `PATCH /api/{collection}/:id` | One or more fields below | 200 with the complete updated record, preserving omitted fields |
| `DELETE /api/{collection}/:id` | No body or transfer encoding | 204 with no body |

POST commits the Firestore server timestamp with the record and version increment. It then reads the new document once to resolve that timestamp. A failed read, deleted document or unresolved timestamp can produce a 500 after a successful commit. Refresh the catalog and check for the submitted record before deciding whether to submit again. Retrying blindly can create duplicates.

For POST and PATCH send an `application/json` object up to 1 MiB. Extra fields, including `id`, `ownerId` and `admin`, are rejected. For example, POST these objects in order, substituting the IDs returned by previous requests.

| Collection | Example body |
| --- | --- |
| Artists | `{"name":"Sky Trio"}` |
| Events | `{"name":"Evening set","venue":"Hall A","type":"concert","date":"2028-02-29","artistIds":["<artist-id>"]}` |
| Tickets | `{"eventId":"<event-id>","price":25}` |

Names and venues must be nonblank strings. Use a real calendar date in `YYYY-MM-DD`. A concert needs exactly one artist and a festival at least two. All artist IDs must be distinct and reference existing artists. Tickets require an existing event and a finite positive numeric price. Write IDs must be nonblank, valid Unicode of at most 1,500 UTF-8 bytes, without slashes. The values `.`, `..` and IDs matching `^__.*__$` are reserved. Encode path IDs once.

PATCH validates the resulting record. To convert a concert to a festival, send the new type and complete lineup together. For the concert example above, PATCH the ticket with `{"price":30}` and expect the following response.

```json
{
  "id": "<ticket-id>",
  "createdAt": "2026-12-30T12:34:56.123456000Z",
  "eventId": "<event-id>",
  "price": 30,
  "event": { "name": "Evening set", "venue": "Hall A", "date": "2028-02-29", "type": "concert" }
}
```

To clean up temporary records, delete the ticket, event and artist in that order. Reassign or remove dependents first because deletes never cascade.

Errors use one field, for example `{"error":"An event still references this artist"}`. Expect 400 for invalid input or missing references, 401 for missing, expired or invalid credentials, 403 for regular users, 404 for absent update or delete targets, 409 for referenced parents, 500 for unexpected write failures and 503 if token verification is unavailable.

## Seed sample records

Start the Firestore emulator as described in [Browse local records](#browse-local-records). In another terminal at the repository root, use the example environment file to supply the local project and host. Install the API development dependencies with `npm --prefix api ci` first so Faker is available.

```sh
node --env-file=api/.env.firestore.example api/scripts/seed.js
```

The seed command runs independently of Express and Vite and accepts only `demo-gigtrack` at `127.0.0.1:8080`. It runs only when invoked. If you already exported both emulator settings, you can invoke it through npm, including with custom options.

```sh
npm --prefix api run seed -- --artists 4 --events 8 --tickets 16 --seed 17 --reference-date 2028-02-29
```

| Option | Default | Accepted values |
| --- | --- | --- |
| `--artists` | 100 | Decimal integer from 0 to 10,000 |
| `--events` | 300 | Decimal integer from 0 to 10,000. Events require at least one artist. |
| `--tickets` | 600 | Decimal integer from 0 to 10,000. Tickets require at least one event. |
| `--seed` | 42 | Decimal integer from 0 to 4,294,967,295 |
| `--reference-date` | `2026-12-24` | Valid UTC calendar date in `YYYY-MM-DD` format |

On a fresh emulator, the defaults create 1,000 records in four batches of 100, 300, 500 and 100. The CLI writes one JSON summary with requested, generated, created and skipped counts, event type totals and confirmed writes and batches. Identical options reproduce the same IDs and business data. A successful repeat skips all 1,000 records. Changing any count, the seed or the reference date creates a separate dataset, so the lists can grow across runs.

Both seed commands add a Firestore server timestamp in `createdAt` on creation. Records in a batch can share a timestamp. Matching ignores only the stored top-level `createdAt`. Reruns preserve existing timestamps and leave missing timestamps absent. Any other extra field or business difference is a conflict.

The seed command validates records and checks all intended paths before writing. It skips exact matches and exits with an error on conflicting data, including the conflicting path in the summary. It creates missing records without overwriting existing documents. An interrupted or unconfirmed write can leave some records in the emulator. Rerun with identical options to check existing records and fill any gaps. Avoid concurrent edits to parent records during seeding.

## Read request logs

After the health check, look in the server terminal for a line like this one.

```json
{"method":"GET","path":"/api/health","status":200,"durationMs":6.78}
```

The API writes one JSON line to standard output each time Express finishes a response, including a 404. The `status` is the final HTTP status code. The `durationMs` value measures elapsed milliseconds until the server finishes writing the response. It varies by request and does not confirm client receipt.

Logs omit query strings, headers and bodies. **Keep secrets out of URL paths.** Path segments remain visible even for unknown routes.

## Configure the API port

The npm `start` and `dev` scripts listen only on `127.0.0.1`. They use the process environment's `PORT` first, then `PORT` from `api/.env`, and default to 3000 only when both are absent.

To save a local setting, copy `api/.env.example` to `api/.env` if you do not already have one. Edit the ignored local file to choose an available port, for example `PORT=4101`. Restart the API after changing settings.

Use only ASCII digits representing a value from 1 through 65535. An empty or invalid value stops startup before the server or watcher starts. If you see `PORT must be an integer from 1 to 65535`, check the shell setting first, then the local file.

## Verify Auth and Firestore locally

Stop manual services first. Use a disposable checkout with both packages installed, no local overrides or cloud credentials, and empty emulators. Follow the [PowerShell setup, port checks and serial test loop](work/done/authentication/test-report.md#reproduction-and-manual-demonstration). Run each suite on fresh Auth and Firestore instances. Stop on port reassignment, missing rules or a nonzero exit.

- `read-api` checks protected HTTP reads. `read-ui` mounts Vue against Express and both emulators, checks regular-user access, then creates, edits and deletes linked records as an administrator. It checks that invalid input sends no write, replaces a missing artist after a server rejection and verifies persistence, blocked parent deletions and all nine success notices. Seed browsing runs the mounted read checks separately.
- `seed full`, `seed recovery` and `seed browse` cover duplicate prevention, conflicts, interrupted writes and relationships.
- `auth` checks token verification, spoofed roles, grants, revocation and token renewal.
- `firestore-rules` checks catalog access restrictions and authenticated reads of the versions document. The Admin smoke check reads a missing document independently of client rules.

- `pagination` traverses all six orders over 45 records per resource, including ties, empty and exact pages, changing limits and deleted anchors.

Use the [complete test commands](work/done/infinite-scroll/pr.md#how-to-test) for the emulator suites, including transaction races, HTTP permissions, pagination and the separate offline seed check. Cloud seed tests use doubles only. See the [catalog test report](work/done/catalog-sorting-scroll/test-report.md#exploratory-checks) for two-session Chromium checks, keyboard fallback and the intermittent transaction failure.

## Cloud configuration

Cloud operations require explicit student authorization, including console, IAM, billing, deployment and smoke checks. For an approved project, prefer Spark where supported, enable Email/Password, check authorized domains and use HTTPS. Create production-mode Firestore in the student-selected location and use the repository's `firestore.rules`, which grants only authenticated reads of the versions document.

Remove emulator variables and project aliases. Set `FIREBASE_MODE` and `VITE_FIREBASE_MODE` to `cloud` and both `FIREBASE_PROJECT_ID` and `VITE_FIREBASE_PROJECT_ID` to the same real project ID. Match `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_APP_ID` and `VITE_FIREBASE_AUTH_DOMAIN` (`<project-id>.firebaseapp.com`) to that project's web app. Vite embeds these public values in the bundle. Keep Application Default Credentials on the backend outside source control. Cloud role changes require separate approval of the project, UID and operation and matching `--project` and `--confirm-cloud` values.

### Creation timestamp migration

The student reports completing the cloud migration. This has not been independently verified. **Do not rerun it on that project.** The following syntax documents the cloud-only CLI for separately authorized maintenance. It requires validated cloud settings and accepts exactly one of these forms from the repository root.

```powershell
node --env-file=api/.env api/scripts/backfill-created-at.js --dry-run
node --env-file=api/.env api/scripts/backfill-created-at.js --confirm-cloud '<approved-project-id>'
```

Even a dry run reads every artist, event and ticket and can incur read charges. Check the target and counts before considering writes. The confirmation must match `FIREBASE_PROJECT_ID`. Each update copies the document's Firestore creation time into a missing `createdAt`, preserving IDs and business fields. Any existing value, including null, is skipped.

Pause concurrent edits during maintenance. A change or deletion after the scan fails the update precondition and aborts that batch. Earlier batches of up to 400 can remain committed. Check the exit code even after a success summary because cleanup can fail. On failure, verify the target, inspect partial results and resolve concurrent changes or missing metadata. For an authorized incomplete migration, review a fresh dry run before resuming. Reload clients after maintenance because these writes bypass live notifications.

### Optional cloud seed maintenance

The existing student project is already populated. **Do not rerun seeding there.** For a separately authorized target only, install API development dependencies and use a private cloud-configured `api/.env` from the repository root. Check inherited settings first because they override the file. If only `FIREBASE_EMULATORS_PATH` is blocking startup, clear it in that shell with `Remove-Item Env:FIREBASE_EMULATORS_PATH -ErrorAction SilentlyContinue`.

The dry run performs real Firestore reads and no writes. Check the printed project, generated counts, missing paths by count and conflicts before considering any write.

```powershell
node --env-file=api/.env api/scripts/seed-cloud.js --dry-run
```

Only with separate write approval, pause other catalog writes and replace the placeholder with the independently verified project ID. The CLI requires an exact match.

```powershell
node --env-file=api/.env api/scripts/seed-cloud.js --confirm-cloud '<approved-project-id>'
```

Append the same [generator options](#seed-sample-records) to both commands. The CLI validates deterministic data, skips exact matches and stops before writing on any conflict. It creates missing artists, events and tickets in that order, never overwriting or deleting documents. Batches of up to 500 commit independently. After interruption, repeat the dry run with identical options and review the result before resuming. Do not overwrite conflicting records. The emulator seed command remains local only.

## Dashboard and event sorting

Sign in and open **Dashboard** to see counts for artists, events, concerts, festivals, ticket entries, upcoming events and past events. Today counts as upcoming in your browser's local calendar. The dashboard links to the five nearest upcoming events and to all three catalogs. If a catalog request fails, use its **Retry** button.

On **Events**, both roles start with **Newest first** and no criteria. This order uses creation time, with missing or invalid timestamps last. Ascending document ID breaks ties in every Events order. The summary shows the active order even when **Sort events** is collapsed.

The browser reads all events, sorts them and shows the first 20. Scroll near the bottom or use **Load More** to reveal 20 more at a time. Sorting and revealing cards make no extra requests. Initial reads, refresh reads and browser memory still grow with the full dataset. Live updates preserve your order and visible range where possible, shortening the list when needed.

Choose **Add criterion** to start with Date and **Earliest first**. Choose **Latest first** to reverse it. Name and Venue offer A to Z or Z to A using case-insensitive, accent-sensitive English comparisons. Type offers Concerts first or Festivals first.

Use **Add criterion** to break ties. For example, choose Type (Concerts first), then Date (Earliest first), then Name (A to Z). Concerts appear first, each type is ordered by date, and events sharing a type and date are ordered by name.

Use **Move up** and **Move down** to change priority. Each field can appear once, so you can use up to four rows. Removing the last row returns focus to **Add criterion**. Both final removal and **Reset sorting** restore **Newest first**. Each change or reset returns to the first 20 results. Your choices survive navigation and catalog edits in the current session. Reopening Events starts at the first group. Reloading or changing accounts restores the default. Dashboard keeps its own chronological order.

## Technology Stack

The API uses Node.js, Express 5 and the Firebase Admin SDK for ID token verification and Firestore access. The web client uses Vue 3, Vite, Vue Router for navigation and Pinia for theme, session and catalog state. The Firebase web SDK handles authentication and listens for catalog changes. Electric Night uses local Inter and Space Grotesk fonts, Lucide icons and generated artwork. See the [visual checks](work/done/ui-ux-polish/test-report.md#exploratory-checks).

Task 2.a started with a manual Vite setup. After Task 4, GigTrack migrated to an official `create-vue@3.20261210.1` JavaScript scaffold with Vue Router, Pinia and Vitest. The [migration record](work/done/vue-scaffold-compliance/scaffold.md) documents the generator command, file comparisons and verification. The generator requires Node.js `^22.18.0` or `>=24.12.0`. You can run the checked-in client without generating a project.

## Development Workflow

The project follows an incremental, agent-assisted development workflow.
Each development task is implemented on a separate branch, reviewed, tested and merged through a pull request.

See the [roadmap](docs/ROADMAP.md) for implementation status.
