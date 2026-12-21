---
task: frontend-routing-state
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan: Vue routing and shared theme preference

## Summary

Task 2.b moves the existing home content into a routed view and adds About and a missing-page view.
Task 2.c adds a Pinia theme preference that survives navigation until reload.
Verify each increment and have the student commit it separately on `frontend-routing-state` within one reviewed task (GIT-1).

## Context

- `docs/ARCHITECTURE.md` assigns navigation to Vue Router and shared state to Pinia. Keep the web client independent of Express.
- `web/index.html` already provides the GigTrack title and mount point. Keep both unchanged.
- `web/vite.config.js` already supports Vue in Vite and Vitest. Reuse jsdom and Vue's mounting API without additional test packages.
- `docs/KNOWN_ISSUES.md` records a transitive development dependency warning. Avoid unrelated upgrades.

## Files

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | `web/package.json` | modify both | Pin one additional runtime dependency per step. |
| 2 | `web/package-lock.json` | modify both | Regenerate with npm for each install. |
| 3 | `web/src/main.js` | modify both | Install router, then add Pinia in 2.c, before mounting. |
| 4 | `web/src/App.vue` | modify both | Provide persistent navigation and routed content, then theme control and styles. |
| 5 | `web/src/router.js` | create 2.b | Export a router factory with injectable history. |
| 6 | `web/src/views/HomeView.vue` | create 2.b | Preserve the home heading and paragraph. |
| 7 | `web/src/views/AboutView.vue` | create 2.b | Render the About heading. |
| 8 | `web/src/views/NotFoundView.vue` | create 2.b | Render the missing-page heading under the shared navigation. |
| 9 | `web/src/stores/theme.js` | create 2.c | Define the display preference and toggle action. |
| 10 | `web/test/App.test.js` | modify both | Extend the existing component test with real router and later real store integration. |

## Steps

Use Node 22.12.0 or later within 22.x for all commands. Check `node --version` first and switch from 22.11.0 before installation. Use ES modules, const by default and await navigation (JS-1).

### Step 1. Task 2.b — Vue Routing

1. Run `npm --prefix web install --save-exact vue-router@5.7.6`. Retain Vue 3.5.48 and existing development dependencies.
2. Move the current h1 and paragraph unchanged into HomeView. Give each other view exactly one h1 as specified below. Import all three views in the router module.
3. Use HTML5 history in production and a fresh memory history in each test. Match unknown paths without redirecting.

```js
export function createAppRouter(history = createWebHistory()) {
  return createRouter({
    history,
    routes: [
      { path: '/', component: HomeView },
      { path: '/about', component: AboutView },
      { path: '/:pathMatch(.*)*', component: NotFoundView },
    ],
  })
}
```

4. Install `createAppRouter()` with `app.use` before mounting on `#app`. In App render a nav with Home and About RouterLinks and one main containing RouterView. Visibly emphasize the exact current link using `[aria-current="page"]`, for example with bold text. Keep Home accessible on unknown paths.
5. In the jsdom test helper create a new app, host and router per case. Await `router.push(initialPath)` before installing the router to avoid automatic navigation to the jsdom URL. Await readiness, mount and always unmount in cleanup. For clicks, await a one-time router afterEach completion and Vue's nextTick before assertions.
6. Run T1–T3 and all verification commands and routing browser checks below. Record results and stop for the student's 2.b commit before adding Pinia.

### Step 2. Task 2.c — Pinia Setup

1. Run `npm --prefix web install --save-exact pinia@4.1.1`. Retain the verified router version.
2. Export `useThemeStore` using `defineStore('theme', ...)` with state factory `() => ({ theme: 'light' })`. Define a regular action method `toggleTheme()` that switches `this.theme` between light and dark.
3. Install a fresh `createPinia()` per app before the router in startup and the test helper. Read the store in App's script setup. Keep the reactive store object intact.
4. Bind the outer shell's `data-theme` to `store.theme`. Add a native button outside RouterView calling `store.toggleTheme()` on click. Derive its label from the current theme. Apply contrasting foreground and background colors across the shell, with readable links, button and visible keyboard focus in both themes.
5. Add T4–T5. Repeat all automated and browser checks, including routing regressions, before the student's separate 2.c commit.

## Interfaces and data

- `/` shows **GigTrack** and “Track concerts, festivals, artists and tickets.” The document title stays GigTrack.
- `/about` shows **About GigTrack**. Any unmatched path shows **Page not found** at its original URL, with neither navigation link current.
- Light shows **Switch to dark** and dark shows **Switch to light**. Store state belongs to the mounted app. No browser storage, API calls, environment settings or data model changes.
- New direct dependencies are `vue-router@5.7.6` in 2.b and `pinia@4.1.1` in 2.c, per confirmed scope.

## Tests

| ID | File | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | `web/test/App.test.js` | Mount at / and preserve sole h1 and exact paragraph assertions. | R1 | existing, adapt |
| T2 | `web/test/App.test.js` | Click About then Home. Check hrefs, current route, sole h1 and exactly one correct aria-current link after each move. | R2 | new 2.b |
| T3 | `web/test/App.test.js` | Start at /about and /missing separately. Verify heading and path, no current link on missing, then click Home and verify recovery. | R3 | new 2.b |
| T4 | `web/test/App.test.js` | Spy on the real store action with call-through. Click on Home, navigate to About and back, revisit About and toggle there. Assert action calls, store, data-theme and labels throughout. | R4, R5 | new 2.c |
| T5 | `web/test/App.test.js` | Unmount while dark, mount a fresh app and assert light and the initial label. | R5 | new 2.c |
| T6 | `api/test/{config,health,request-logging}.test.js` | Run unchanged API configuration, HTTP and logging regressions. | R6 | existing |

From the repository root after **each** step, stop Vite before clean installation and run the following. Record web integration, API regression, build and manual results separately (TEST-1). No lint script exists. Review the diff for style and secrets (SEC-1).

```sh
npm --prefix web ci
npm --prefix web ls --omit=dev --depth=0
npm --prefix web test
npm --prefix web run build
npm --prefix api ci
npm --prefix api test
```

Require successful exits and verify the manifest and lockfile root list only Vue and Vue Router in 2.b, plus Pinia in 2.c (R6). The web test script runs `vitest run`.

With the API stopped, run `npm --prefix web run dev -- --host 127.0.0.1` and then `npm --prefix web run preview -- --host 127.0.0.1` separately. Use each printed origin for these checks.

- R1–R3 after both steps. Open and refresh /, /about and /missing. Check the title, exact content, sole heading and URL. Follow Home from /missing. Click About, use Back and Forward, then click Home. Verify URL, heading and active styling at each move. Inspect preserved Network and Console logs for no document reload during navigation, no API requests and no errors.
- R4–R5 after 2.c. Toggle dark on Home, visit About and return. Confirm dark colors and label persist. Toggle light on About, switch back to dark and reload. Confirm light colors and initial label return.

## Placeholders and tech debt

None. All confirmed requirements are covered within the two increments.

## Size

| Increment | Production lines | Production files | New runtime dependency | Budget |
| --- | --- | --- | --- | --- |
| 2.b | ~120 | 8 | vue-router | fits |
| 2.c | ~80 | 5 | pinia | fits |

Each estimate counts both package files, excluding generated lockfile lines and test code. Each stays within approximately 300 lines, 10 files and one new runtime dependency.

## Risks

- HTML5 deep links depend on SPA fallback. Check both Vite modes directly. Deployment remains outside scope.
- Memory history cannot verify browser history or document reloads. Keep real browser checks in both increments.
- Shared test state could hide a reload bug. Create separate router and Pinia instances per mount.
