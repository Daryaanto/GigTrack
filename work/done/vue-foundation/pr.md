---
task: vue-foundation
artifact: pr
branch: vue-foundation
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/4
---

# Set up the standalone Vue 3 frontend with Vite

## Summary

Visitors can open and refresh the GigTrack home page without starting the API.
The new `web/` package supports local development, component testing and production builds.

## Changes

- Define a private ES module package in `web/package.json` and lock dependencies in `web/package-lock.json`. Vue is the only direct runtime dependency.
- Configure Vue single-file components for Vite and Vitest in `web/vite.config.js`.
- Mount `web/src/App.vue` through `web/index.html` and `web/src/main.js` to display the GigTrack heading and description.
- Verify the heading count and exact page copy in `web/test/App.test.js`.

### Inherited Task 1.c archive commit

The branch also includes `5f72cad`, which adds only `work/done/request-logging/docs-update.md`. This commit predates the Vue task and was outside the reviewed implementation diff against local `main`.

## How to test

Run from the repository root. Frontend verification used Node 22.24.0 and API verification used Node 22.11.0.

```bash
npm --prefix web ci
npm --prefix web ls --omit=dev --depth=0
npm --prefix web test
npm --prefix web run build
npm --prefix api ci
npm --prefix api test
```

Confirm that Vue is the only direct runtime dependency and that the build produces `web/dist/index.html`.

With the API stopped, run `npm --prefix web run dev -- --host 127.0.0.1`. Open the printed root URL and refresh it. Stop the server and repeat with `npm --prefix web run preview -- --host 127.0.0.1`.

On both loads in each mode, verify that the title and sole level-one heading are “GigTrack” and the paragraph reads “Track concerts, festivals, artists and tickets.” Check the browser console for errors and the Network panel for API requests. Both should be absent.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1 | approved |
| Code review | `review.md`, round 1 | approved |
| Tests | `test-report.md`, round 1 | pass |

At `011022b`, both clean installs, one component test, the production build, Chromium checks in development and preview, and all 12 API tests passed. The student also approved manual testing. No lint command is configured.

## Tech debt

- None. npm reported a deprecation warning for the transitive development dependency `whatwg-encoding@3.1.1`.

## Follow-ups

- `vue-routing` adds Vue routing in Task 2.b.
- `pinia-setup` introduces shared state with Pinia in Task 2.c.
