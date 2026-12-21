# GigTrack

GigTrack is a web application in development for tracking concerts, festivals, favorite artists and purchased tickets. The standalone web client offers Home and About pages with a light or dark theme. The API provides a public health check.

## Run the web client locally

Use npm and Node.js 22.12.0 or later in the 22.x series. From the repository root, install the web dependencies, run the Vitest integration tests and start Vite.

```sh
npm --prefix web ci
npm --prefix web test
npm --prefix web run dev -- --host 127.0.0.1
```

Open the URL Vite prints. The web client needs no API server, credentials or environment file.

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

Use npm and a Node.js LTS release that supports `--env-file-if-exists` (22.9.0 or later on Node 22). No credentials, environment file or Firebase setup are required. From the repository root, install dependencies, run the tests and start the server.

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

## Read request logs

After the health check, look in the server terminal for a line like this one.

```json
{"method":"GET","path":"/api/health","status":200,"durationMs":6.78}
```

The API writes one JSON line to standard output each time Express finishes a response, including a 404. The `status` is the final HTTP status code. The `durationMs` value measures elapsed milliseconds until the server finishes writing the response. It varies by request and does not confirm client receipt.

Logs omit query strings, headers and bodies. **Keep secrets out of URL paths.** Path segments remain visible even for unknown routes.

## Configure the API port

Both startup commands listen only on `127.0.0.1`. They use the process environment's `PORT` first, then `PORT` from `api/.env`, and default to 3000 only when both are absent.

To save a local setting, copy `api/.env.example` to `api/.env` if you do not already have one. Edit the ignored local file to choose an available port, for example `PORT=4101`. Restart the API after changing settings.

Use only ASCII digits representing a value from 1 through 65535. An empty or invalid value stops startup before the server or watcher starts. If you see `PORT must be an integer from 1 to 65535`, check the shell setting first, then the local file.

## Planned Features

- User registration and authentication
- Artist management
- Concert and festival management
- Ticket management
- Event filtering and sorting
- Dashboard and spending statistics

## Technology Stack

The API uses Node.js and Express 5. The web client uses Vue 3, Vite, Vue Router for navigation and Pinia for shared theme state. Firebase Authentication and Cloud Firestore are planned for identity and storage.

## Development Workflow

The project follows an incremental, agent-assisted development workflow.
Each development task is implemented on a separate branch, reviewed, tested and merged through a pull request.

See the [roadmap](docs/ROADMAP.md) for implementation status.
