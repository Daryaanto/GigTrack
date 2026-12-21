---
task: vue-foundation
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan: Task 2.a - Vue Foundation

## Summary

Create a private Vue 3 client in `web/` with Vite and a reproducible npm install.
Render GigTrack's name and purpose at `/` without a running API.
Verify the component in Vitest and check the development and production pages in a browser.

## Context

- `work/vue-foundation/scope.md` is confirmed at `388c5cb`. There is no existing `web/` package, frontend test suite or root workspace.
- `docs/ARCHITECTURE.md` places the client beside Express. Keep separate npm packages and leave the API, authentication and storage untouched (SEC-1).
- `api/package.json` already runs the regression suite with `node --test`. The tests manage their own processes and listeners.
- `.gitignore` already excludes nested `node_modules/` and `dist/`. No repository configuration or documentation changes are needed.
- `docs/KNOWN_ISSUES.md` flags unverified browser flows. The browser checks below cover only the standalone landing page.

## Files

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | `web/package.json` | create | Package metadata, scripts and direct dependencies |
| 2 | `web/package-lock.json` | create | npm-generated dependency graph |
| 3 | `web/index.html` | create | Document title, mount point and module entry |
| 4 | `web/vite.config.js` | create | Vue SFC compilation shared by Vite and Vitest |
| 5 | `web/src/main.js` | create | Mount the Vue application |
| 6 | `web/src/App.vue` | create | Semantic landing page |
| 7 | `web/test/App.test.js` | create | Render the real root component in a DOM |

## Steps

### Step 1. Prepare a temporary frontend runtime

From the repository root in a fresh Windows x64 PowerShell session, use the installed npm CLI directly. The local npm wrapper can hit a profile access error. Use a unique temporary directory and put the newer Node first on this shell's PATH so npm scripts and workers inherit it.

```powershell
$npmCli = Join-Path (Split-Path (Get-Command node.exe).Source) 'node_modules/npm/bin/npm-cli.js'
$runtime = Join-Path $env:TEMP ([guid]::NewGuid().ToString())
node $npmCli install --prefix $runtime --no-save --no-package-lock node-win-x64@22
if ($LASTEXITCODE -ne 0) { throw 'Temporary Node install failed' }
$binary = Get-ChildItem -LiteralPath $runtime -Recurse -Filter node.exe | Select-Object -First 1
if (!$binary) { throw 'Temporary Node missing' }
$env:Path = $binary.DirectoryName + ';' + $env:Path
node -p "process.execPath"
node --version
```

Check that the path is under `$runtime` and the version is Node 22.12.0 or later within 22.x before proceeding. Close the shell after verification to discard the PATH override. Keep the temporary runtime outside both manifests.

### Step 2. Create and lock the package (R1)

Handwrite the manifest using the interface below. Run `node $npmCli --prefix web install` once to generate the lockfile. Check the root lock entry against the manifest and resolve any engine or peer errors before testing a clean install. Do not scaffold sample files.

### Step 3. Connect the document and component (R2, R3)

1. Export `defineConfig({ plugins: [vue()] })` from the Vite config using ESM imports from `vite` and `@vitejs/plugin-vue` (JS-1). Vitest can reuse that config.
2. In an English HTML5 document include UTF-8, a responsive viewport, the title below and an empty data URL favicon to avoid a missing-icon request. Place `<div id="app"></div>` before a module script loading `/src/main.js`.
3. Import `createApp` from Vue and `App` from `./App.vue` in the entry. Call `createApp(App).mount('#app')` once.
4. Use a template-only SFC with a `main` containing the single heading and paragraph below. Keep all visible content in the component. No network calls, proxy, environment settings or startup hooks are needed.

### Step 4. Exercise the SFC directly (R4)

Use `// @vitest-environment jsdom` at the top of the test file. Import `test` and `expect` from Vitest, `createApp` from Vue and the SFC directly. Mount into a fresh detached div so the test has no dependency on the HTML entry. Use literal expected copy and release the app even on assertion failure.

```js
const host = document.createElement('div')
const app = createApp(App)
app.mount(host)
try {
  expect(host.querySelectorAll('h1')).toHaveLength(1)
  expect(host.querySelector('h1').textContent).toBe('GigTrack')
  expect(host.querySelector('p').textContent).toBe('Track concerts, festivals, artists and tickets.')
} finally {
  app.unmount()
}
```

## Interfaces and data

- At `/`, the document title and only `h1` are both “GigTrack”. The paragraph reads “Track concerts, festivals, artists and tickets.” No actions or data model changes.
- Package `gigtrack-web` uses `private: true`, `type: "module"` and scripts `dev` → `vite`, `build` → `vite build`, `preview` → `vite preview` and `test` → `vitest run`.
- Pin `vue@3.5.48` as the sole runtime dependency. Pin `vite@8.4.5`, `@vitejs/plugin-vue@6.1.2`, `vitest@5.1.2` and `jsdom@26.1.0` as development dependencies. jsdom supplies the DOM for Vue's own mounting API.

## Tests

Report automated component, API regression and manual browser results separately (TEST-1). There is no new security or data path to test.

| ID | File | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | `web/package.json`, `web/package-lock.json` | Clean install, private ESM metadata, only Vue at runtime | R1 | New manual |
| T2 | `web/test/App.test.js` | Mounts the SFC and checks heading count and exact copy | R2, R4 | New automated |
| T3 | `web/index.html`, `web/src/main.js`, `web/src/App.vue` | Development page opens and refreshes independently | R2 | New manual |
| T4 | `web/dist/index.html` (generated) | Build succeeds and preview serves the same page | R3 | New manual |
| T5 | `api/test/{config,health,request-logging}.test.js` | Configuration, HTTP health and safe request logs still pass | R4 | Existing automated |

Run these commands from the repository root with the Step 1 shell. Stop on any failure.

1. T1. Run `node $npmCli --prefix web ci`, then `node $npmCli --prefix web pkg get private type dependencies` and `node $npmCli --prefix web ls --omit=dev --depth=0`. Expect private ESM metadata and only Vue at the top level.
2. T2. Run `node $npmCli --prefix web exec -- vitest run` and expect the smoke test to pass.
3. T3. Keep the API stopped. Run `node $npmCli --prefix web run dev -- --host 127.0.0.1`. Open the printed root URL with browser developer tools open, then refresh. Check the title, exactly one h1, the paragraph, no console errors and no API traffic on both loads. Stop with Ctrl+C.
4. T4. Run `node $npmCli --prefix web run build` and confirm `Test-Path -PathType Leaf web/dist/index.html` returns true. Run `node $npmCli --prefix web run preview -- --host 127.0.0.1` and repeat T3 at the preview URL. Stop with Ctrl+C.
5. T5. In a separate shell with the original Node, repeat only the `$npmCli` assignment from Step 1. Run `node $npmCli --prefix api ci` and `node $npmCli --prefix api test`. Expect all tests to pass without either development server.

No lint command is configured. Review the handwritten files against JS-1 and confirm no generated output or secrets are tracked (SEC-1).

## Placeholders and tech debt

| Placeholder | Why | Removed by |
| --- | --- | --- |
| None | The standalone page is complete for this scope. No temporary routes, store or dummy data are needed. | Not applicable |

`docs/ROADMAP.md` tracks `vue-routing` and `pinia-setup` separately. No new debt entry is needed.

## Size

- About 55 handwritten production lines across five files plus one generated lockfile. One additional test file. One new runtime dependency, Vue.
- Fits the scope limit of six production files and under 150 handwritten lines, within the repository budget of about 300 lines and ten production files.

## Risks

- The installed Node 22.11.0 is below the frontend tooling minimum. Check the selected executable and version before installation and use the same shell through preview.
- A component test can pass with a broken HTML entry or title. T3 and T4 exercise both entry points in a real browser.
