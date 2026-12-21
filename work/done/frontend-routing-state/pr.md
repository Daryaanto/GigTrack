---
task: frontend-routing-state
artifact: pr
branch: frontend-routing-state
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/5
---

# Add Vue Router navigation and a shared Pinia theme preference

## Summary

GigTrack now supports direct links and client-side navigation between Home and About, with a way back home from unknown URLs.
The light or dark theme follows the user between pages and resets to light on reload.

## Changes

- Task 2.b adds Vue Router in `web/src/main.js` and defines routes in `web/src/router.js`. Three views in `web/src/views/` preserve the home content, introduce About and show a missing-page message at the requested URL.
- Task 2.c registers Pinia in `web/src/main.js`. The store in `web/src/stores/theme.js` holds the theme in memory. The shared shell in `web/src/App.vue` highlights the current link and provides a theme button on every page.
- Each increment updates `web/package.json` and its lockfile with one runtime dependency. Integration tests in `web/test/App.test.js` cover navigation, recovery, theme changes and isolation between app instances.

## How to test

Use Node 22.12 or later in the 22.x series. From the repository root, run

```bash
npm --prefix web ci
npm --prefix web ls --omit=dev --depth=0
npm --prefix web test
npm --prefix web run build
npm --prefix api ci
npm --prefix api test
```

With the API stopped, run `npm --prefix web run dev -- --host 127.0.0.1`. Repeat the checks below with `npm --prefix web run preview -- --host 127.0.0.1` after stopping the development server.

1. Open and refresh `/`, `/about` and `/missing`. Check the GigTrack title and one heading per page, respectively **GigTrack**, **About GigTrack** and **Page not found**. Verify the original home description and that the missing URL stays in place with neither link highlighted.
2. Select Home from the missing page, then About, Back, Forward and Home. Verify the URL, heading and highlighted link follow each move without reloading the document.
3. Switch to dark on Home, visit About and return. Check the colors and **Switch to light** label persist. On About, toggle twice and reload. Expect light colors and **Switch to dark**.
4. Check the browser console and network log for errors, unexpected document loads or API requests.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1 | approved |
| Code review | `review.md`, round 1 | approved |
| Tests | `test-report.md`, round 1 | pass |

All 6 web tests and 12 API tests passed at `638a591`. The production build and browser checks in both Vite modes passed. The student also confirmed that manual checks passed. No lint script is configured.

## Tech debt

- None introduced. The existing `whatwg-encoding` deprecation warning remains tracked as `KI-vue-foundation-1`.

## Follow-ups

- None.
