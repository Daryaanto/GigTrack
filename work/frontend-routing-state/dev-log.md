---
task: frontend-routing-state
artifact: dev-log
plan_version: 1
round: 1
status: done
---

# Development log: frontend-routing-state

## Increment 1: Task 2.b - Vue Routing

- Commit `1d2fc77` Add Vue Router navigation and missing-page recovery
- Production budget from Git numstat was +45/-4 across 8 files, including the lockfile in the file count and excluding generated lockfile lines and tests. Vue Router was the only new direct runtime dependency.
- Changes
  - `web/package.json` pins Vue Router 5.7.6 alongside Vue 3.5.48.
  - `web/package-lock.json` records the generated dependency graph.
  - `web/src/main.js` installs the router before mounting.
  - `web/src/App.vue` keeps navigation above the routed main content and highlights the current link.
  - `web/src/router.js` creates the router with browser history by default and accepts memory history in tests.
  - `web/src/views/HomeView.vue` preserves the original heading and description.
  - `web/src/views/AboutView.vue` renders About GigTrack.
  - `web/src/views/NotFoundView.vue` renders Page not found without reflecting user input.
  - `web/test/App.test.js` mounts an isolated app per case and waits for navigation and rendering.
- Decisions made during implementation include a small gap between links for readability and Vitest cleanup hooks for reliable unmounting.
- T1 checks the original heading and description. T2 checks link destinations, navigation and active states. T3 covers direct About and missing-page entry and recovery to Home.
- Review focus includes the catch-all retaining the requested URL, the absence of an active link on missing pages and registration of the one-time navigation hook before each click.
- No scope deviation. The student performs all Git writes.

### Commands

| Command | Result |
| --- | --- |
| `npm --prefix web install --save-exact vue-router@5.7.6` | Passed |
| `npm --prefix web ci` | Passed, zero reported vulnerabilities. Existing whatwg-encoding deprecation warning. |
| `npm --prefix web ls --omit=dev --depth=0` | Only Vue 3.5.48 and Vue Router 5.7.6, matching manifest and lockfile root. |
| `npm --prefix web test` | T1-T3 web integration, 4 passed, 0 failed. |
| `npm --prefix web run build` | Passed, 30 modules transformed. |
| `npm --prefix api ci` | Passed, zero reported vulnerabilities. |
| `npm --prefix api test` | T6 configuration, HTTP and logging regressions, 12 passed, 0 failed. |
| `npm --prefix web run dev -- --host 127.0.0.1` | R1-R3 passed on port 5173. |
| `npm --prefix web run preview -- --host 127.0.0.1` | R1-R3 passed on port 4173. |
| Lint | No script configured. Checked changes for style and secrets. `git diff --check` passed. |

### Notes for testing

- Used temporary Node 22.24.0 and invoked npm via npm-cli.js. Initial script launches failed until the session used `$env:ComSpec="$env:SystemRoot\System32\cmd.exe"`.
- With the API stopped, a temporary Playwright script drove headless Edge 159.0.4402.72 separately in each Vite mode. Opening and refreshing /, /about and /missing preserved the expected URL, title, single heading, home copy and current-link styling. Home recovery, About, Back, Forward and Home kept the document count at six per mode. No API requests, console errors or page exceptions occurred. Both servers were stopped.

## Increment 2: Task 2.c - Pinia Setup

- Commit `ea4f1a0` Share the light and dark theme preference with Pinia
- Production budget from Git numstat was +67/-8 across 5 files, including the lockfile in the file count and excluding generated lockfile lines and tests. Pinia was the only new direct runtime dependency.
- Changes
  - `web/package.json` pins Pinia 4.1.1.
  - `web/package-lock.json` records the generated dependency graph.
  - `web/src/main.js` installs Pinia before the router.
  - `web/src/stores/theme.js` defines the initial light preference and the toggle action.
  - `web/src/App.vue` binds the shell and button to the store and styles both themes and keyboard focus.
  - `web/test/App.test.js` creates Pinia per mount, spies on the real action and verifies state isolation.
- Decisions include inherited foreground colors for navigation and the button and a full-height shell to cover the viewport.
- T4 checks action calls, labels, store values and the rendered theme through a Home and About round trip and a second toggle on About. T5 unmounts a dark app before mounting a fresh light app.
- Review focus includes per-app state, the action call through the button and the lack of persistence on reload.
- No deviation from the plan.

### Commands

| Command | Result |
| --- | --- |
| `npm --prefix web install --save-exact pinia@4.1.1` | Passed |
| `npm --prefix web ci` | Passed, zero reported vulnerabilities. Existing whatwg-encoding warning. |
| `npm --prefix web ls --omit=dev --depth=0` | Pinia 4.1.1, Vue 3.5.48 and Vue Router 5.7.6 only, matching manifest and lockfile root. |
| `npm --prefix web test` | T1-T5 web integration, 6 passed, 0 failed. |
| `npm --prefix web run build` | Passed, 32 modules transformed. |
| `npm --prefix api ci` | Passed, zero reported vulnerabilities. |
| `npm --prefix api test` | T6 configuration, HTTP and logging regressions, 12 passed, 0 failed. |
| `npm --prefix web run dev -- --host 127.0.0.1` | R1-R5 passed on port 5173. |
| `npm --prefix web run preview -- --host 127.0.0.1` | R1-R5 passed on port 4173. |
| Lint | No script configured. Checked changes for style and secrets. `git diff --check` passed. |

### Notes for testing

- Reused Node 22.24.0 and headless Edge 159.0.4402.72 with the API stopped. Both Vite modes passed the routing checks from increment 1. Dark colors and the button label persisted from Home to About, back to Home and again to About. Toggling light then dark on About and refreshing restored light colors and the initial label.
- Each run produced seven expected document requests including the final reload, no extra navigation loads, no API requests and no console or page errors. Both servers were stopped.
