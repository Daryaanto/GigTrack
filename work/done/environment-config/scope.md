---
task: environment-config
artifact: scope
version: 1
status: confirmed
branch: environment-config
roadmap_item: environment-config
---

# Scope: Task 1.b — Environment configuration

## Goal

Developers can change the local API port without editing source code and can still start GigTrack without a configuration file.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Preserve local defaults. | With no PORT and no api/.env, both npm start and npm run dev in api/ listen on 127.0.0.1:3000. |
| R2 | Allow an optional local port override. | Both commands bind only to 127.0.0.1 on the available port specified by PORT in api/.env, with a process environment value taking precedence. |
| R3 | Reject invalid effective PORT values. | For any supplied value other than ASCII decimal digits representing 1 through 65535, including empty input, server startup exits nonzero before listening and reports PORT and the range on stderr without printing the input. |
| R4 | Provide a safe configuration example. | A trackable api/.env.example contains only PORT=3000, works when copied to api/.env, and the local copy remains ignored by Git. |
| R5 | Automate configuration and regression checks. | npm --prefix api test covers defaults, file loading, precedence, both valid boundaries and invalid inputs without changing local settings, and the existing public health integration test passes. |

## Out of scope

- Configurable host, additional application settings, automatic port fallback and live configuration reload.
- Request logging, route changes, Firebase, credentials, authentication and frontend work.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Node.js --env-file-if-exists | Optional file and environment precedence without dependencies | Requires Node.js 22.9.0 or later on the 22.x line | Proposed |
| dotenv 17.x | Supports older runtimes | Adds a runtime dependency | Rejected |
| Shell variables alone | Minimal setup in code | Developers must configure their shell for persistent overrides | Rejected |

Sources include the [Node.js CLI reference](https://nodejs.org/api/cli.html#--env-file-if-existsconfig), [Node.js release schedule](https://nodejs.org/en/about/previous-releases) and [dotenv changelog](https://github.com/motdotla/dotenv/blob/master/CHANGELOG.md).

## Constraints and assumptions

- Use a supported Node.js LTS with the proposed flag, npm and JavaScript ES modules (JS-1). The local runtime is v22.11.0.
- Validate the effective string after Node.js parses the file. Only a missing PORT selects the default. Restart after edits.
- Keep secrets out of version control (SEC-1). Separate unit and HTTP integration results (TEST-1).
- The user authorized work within Task 1.b in advance. The user explicitly confirmed scope version 1 after the proposal was presented.

## Impact

- Affected areas include API startup scripts, server configuration, the example file and API tests.
- Risk is low because only the listener configuration changes. Importing the Express app must still open no socket.
- Estimated under 60 production lines, at most four production files and no new dependencies. No split or placeholders needed.

## Follow-ups

- request-logging remains a separate Task 1.c increment.

## Open questions

- None.
