# GigTrack

GigTrack lets you browse artists, concerts, festivals and tickets in a local Firestore emulator. Follow a ticket to its event and an event to its artists. **Use synthetic data only.** Reads are unauthenticated. The API has no write endpoints, and Firestore rules deny direct client access.

## Run the web client locally

Use npm and preferably Node.js 22.18.0 or later in the 22.x series. The web install, tests and build also passed on 22.12.0, with engine warnings from transitive dependencies. From the repository root, install the web dependencies, run the default Vitest suite and start Vite.

```sh
npm --prefix web ci
npm --prefix web test
npm --prefix web run dev -- --host 127.0.0.1
```

Open the URL Vite prints. Home, About, theme switching and missing-page recovery work independently. For Artists, Events and Tickets, follow the [local browsing setup](#browse-local-records).

- **Home** (`/`) shows “GigTrack” and “Track concerts, festivals, artists and tickets.”
- **About** (`/about`) shows “About GigTrack”. The links and browser Back and Forward buttons change pages without reloading. The current link appears in bold.
- Open `/missing` to see “Page not found” at the requested URL. Select **Home** to return to `/`.
- Select **Switch to dark** and navigate between pages. The theme stays dark until you select **Switch to light** or reload the page.

Stop Vite with Ctrl+C. To build the production files in `web/dist/` and preview them locally, run the following commands and open the printed preview URL.

```sh
npm --prefix web run build
npm --prefix web run preview -- --host 127.0.0.1
```

## Run the API locally

For the health check and offline tests, no Firebase setup or credentials are required. From the repository root, install dependencies, run the tests and start the server.

```sh
npm --prefix api ci
npm --prefix api test
npm --prefix api start
```

The configuration tests use isolated processes and temporary files. The HTTP tests start their own listeners on available loopback ports. To check request logging alone, run `node --test api/test/request-logging.test.js`. For automatic restarts after source changes, use `npm --prefix api run dev`.

In another terminal, check the running server. Replace 3000 if you configured a different port.

```sh
curl -i http://127.0.0.1:3000/api/health
```

An anonymous `GET /api/health` returns HTTP 200 with the media type `application/json` and the body `{"ok":true}`. This confirms that the API process responds. It does not check Firebase connectivity. Unknown paths receive Express's default HTTP 404 response.

## Browse local records

Install both packages as above. Use Java 21+ and Firebase CLI 14.14.0. Stop any previous API and Vite sessions. From the repository root, run each command in its own terminal, waiting for Firestore to start first.

```sh
firebase emulators:start --config firebase.json --only firestore --project demo-gigtrack
node --env-file=api/.env.firestore.example api/src/server.js
npm --prefix web run dev -- --host 127.0.0.1
```

The example supplies `GCLOUD_PROJECT=demo-gigtrack` and `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`. Clear conflicting shell settings first. The Node command bypasses `api/.env`. The npm start and dev scripts load only `api/.env` and the process environment, so they need both emulator settings there for reads.

Vite forwards `/api` requests to Express on `127.0.0.1:3000` in development and preview. To change the target, set the same free `PORT` in **both** the Express and Vite terminals before startup (in PowerShell, `$env:PORT = '4101'`). Vite does not read `api/.env`.

Open the Vite URL and select **Artists**, **Events** or **Tickets**. A fresh emulator shows empty lists until you [seed sample records](#seed-sample-records). Try `/artists/missing` for “Record not found.” With data present, select a ticket, follow its event link and then select an artist in the lineup. Each page shows a loading message while waiting and a safe error if the request fails. Stop each process with Ctrl+C.

| List page | GET endpoint | Public fields |
| --- | --- | --- |
| `/artists` | `/api/artists` | `id`, `name` |
| `/events` | `/api/events` | `id`, `name`, `venue`, `type` (concert or festival), `date` (YYYY-MM-DD), `artistIds` (array of strings) |
| `/tickets` | `/api/tickets` | `id`, `eventId`, `price` (finite number, no assumed currency) |

Append `/:id` to either path for details, encoding the document ID once as a URL segment. All scalar fields except price are strings. Successful GETs return HTTP 200 with a JSON array (possibly `[]`) or one object for details. The API takes `id` from the document path.

Read errors have a single JSON field, for example `{"error":"Invalid ID"}` (400). A missing requested record returns 404 (`Record not found`). Invalid data, broken references, configuration or storage failures and the 10-second deadline return 500 (`Read failed`). Health remains available.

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

On a fresh emulator, the defaults create 1,000 records in four batches of 100, 300, 500 and 100. The CLI writes one JSON summary with requested, generated, created and skipped counts, event type totals and confirmed writes and batches. Identical options reproduce the same IDs and data. A successful repeat skips all 1,000 records. Changing any count, the seed or the reference date creates a separate dataset, so the lists can grow across runs.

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

## Verify Firestore locally

These checks run separately from offline tests. The default web suite skips the live UI test. Use a disposable emulator with no cloud credentials and keep real credentials outside the repository.

1. Install both packages as above, including development and optional dependencies. Use Java 21+ and Firebase CLI 14.14.0. Stop the manual emulator to free port 8080.
2. For the Admin and rules scripts, copy `api/.env.firestore.example` to `api/.env.firestore` only if the local file is absent. The HTTP and UI scripts inherit the emulator settings from the Firebase CLI. Clear conflicting shell variables first. Use only `GCLOUD_PROJECT=demo-gigtrack` and `FIRESTORE_EMULATOR_HOST=127.0.0.1:8080`.
3. From the repository root, run the following command. The CLI loads `firestore.rules` through `firebase.json` and stops the emulator after the checks. Treat any warning about missing rules as a failure.

```sh
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "npm --prefix api run check:firestore && npm --prefix api run test:rules && node --test api/integration/read-api.js && node api/integration/read-ui.js"
```

Expect `Local Firestore read succeeded` after the Admin SDK reads one missing document without writing. The rules suite creates temporary fixtures and checks that anonymous and simulated signed-in clients receive `permission-denied` for get, list, create, update and delete at both top-level and nested paths. All 20 denials must pass.

The HTTP and mounted Vue suites run serially against real Express listeners. They require empty `artists`, `events` and `tickets` collections. Each creates temporary records and verifies deletion of only its own records, tickets first, then events and artists, even after a test callback fails. Confirm the opt-in UI test passes without a skip.

With the emulator stopped, running `npm --prefix api run check:firestore` and `npm --prefix api run test:rules` separately should produce nonzero exits. The Admin check has a 10-second timeout and the rules suite has a 60-second timeout, plus process startup time. Neither falls back to cloud storage.

To verify seeding, run these scenarios separately so each starts with an empty disposable emulator. They check the default dataset, duplicate-free reruns and conflicts, recovery after an interrupted write, and browsing through Express and mounted Vue.

```sh
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "node api/integration/seed.js full"
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "node api/integration/seed.js recovery"
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "node api/integration/seed.js browse"
```

The Admin SDK bypasses Firestore Security Rules. Future API operations must verify identity and ownership. Cloud access would require Application Default Credentials and IAM permissions, which the emulator cannot verify.

## Planned Features

- User registration and authentication
- Artist management
- Concert and festival management
- Ticket management
- Event filtering and sorting
- Dashboard and spending statistics

## Technology Stack

The API uses Node.js, Express 5 and the Firebase Admin SDK for local Firestore access. The web client uses Vue 3, Vite, Vue Router for navigation and Pinia for shared theme state. Firebase Authentication is planned.

Task 2.a started with a manual Vite setup. After Task 4, GigTrack migrated to an official `create-vue@3.20261210.1` JavaScript scaffold with Vue Router, Pinia and Vitest. The [migration record](work/done/vue-scaffold-compliance/scaffold.md) documents the generator command, file comparisons and verification. The generator requires Node.js `^22.18.0` or `>=24.12.0`. You can run the checked-in client without generating a project.

## Development Workflow

The project follows an incremental, agent-assisted development workflow.
Each development task is implemented on a separate branch, reviewed, tested and merged through a pull request.

See the [roadmap](docs/ROADMAP.md) for implementation status.
