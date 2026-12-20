# GigTrack

GigTrack is a web application in development for tracking concerts, festivals, favorite artists and purchased tickets. The current API provides a public health check.

## Run the API locally

Use Node.js LTS and npm. No credentials, environment file or Firebase setup are required. From the repository root, install the locked dependencies, run the integration test and start the server.

```sh
npm --prefix api ci
npm --prefix api test
npm --prefix api start
```

The test starts and closes its own listener on an available port. The local server uses the fixed address `127.0.0.1:3000`. Keep port 3000 free before starting it. For automatic restarts during development, use `npm --prefix api run dev`.

In another terminal, check the running server.

```sh
curl -i http://127.0.0.1:3000/api/health
```

An anonymous `GET /api/health` returns HTTP 200 with the media type `application/json` and the body `{"ok":true}`. This confirms that the API process responds. It does not check Firebase connectivity. Unknown paths receive Express's default HTTP 404 response.

## Planned Features

- User registration and authentication
- Artist management
- Concert and festival management
- Ticket management
- Event filtering and sorting
- Dashboard and spending statistics

## Technology Stack

The API uses Node.js and Express 5. The planned frontend uses Vue 3, Vite, Vue Router and Pinia. Firebase Authentication and Cloud Firestore are planned for identity and storage.

## Development Workflow

The project follows an incremental, agent-assisted development workflow.
Each development task is implemented on a separate branch, reviewed, tested and merged through a pull request.

See the [roadmap](docs/ROADMAP.md) for implementation status.
