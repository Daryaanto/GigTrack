---
task: vue-scaffold-compliance
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan: Adopt the official Vue scaffold in GigTrack

## Summary

Task 2.a explicitly selected manual Vite setup to avoid sample cleanup, missing the mandatory create-vue origin.
Build a complete candidate from a pinned official scaffold, port the existing application into it and promote the tested result in one working increment.
Preserve evidence for “Frontend-ul: Vue 3, într-un proiect creat cu create-vue, cu Vue Router și Pinia.”
This correction establishes current provenance only. Keep the original history intact (GIT-1).

## Context

- The Task 2.a scope and Task 2.b/2.c logs establish manual setup, per-app Pinia and HTML5 history. The tests inject memory history via createAppRouter.
- Task 3 restricts Admin to demo-gigtrack on loopback. Task 4 supplies withReadFixtures, real API integration, safe read states and both Vite proxies (SEC-1, API-1, DATA-1).
- Existing packages are private ES modules (JS-1). The three Vitest files select jsdom individually. The UI integration runs separately via the API harness (TEST-1).

## Files

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | web/package.json | reconcile | Keep generated package structure, private ESM metadata, existing name, commands and exact dependency pins. |
| 2 | web/index.html | reconcile | Keep generated module entry and mount, restore GigTrack title and data favicon. |
| 3 | web/src/main.js | modify | Adopt generated app creation, Pinia registration, router registration and mount with the existing router factory. |
| 4 | web/vite.config.js | modify | Retain generated Vue plugin and source alias, merge both existing proxy blocks. |
| 5 | web/jsconfig.json | create | Match the generated source alias and JavaScript editor resolution to Vite. |
| 6 | web/vitest.config.js | create | Reconcile generated Vitest configuration with Vite and current test discovery. |
| 7 | work/vue-scaffold-compliance/scaffold.md | create | Record generation transcript, inventories, hashes, mapping and verification evidence. |
| 8 | work/vue-scaffold-compliance/dev-log.md and tech-debt.md | create | Use development templates for results, decisions, commit and debt. |

## Steps

### Step 1. Migrate onto the generated foundation and verify parity

1. Require clean task branch and matching approved critique. Use temporary Node 22.24.0 already found under the system temp directory in gigtrack-1797864054438/node_modules/node-win-x64/bin first on PATH. Record node, npm, Java, Firebase CLI and browser versions. Do not change global settings.
2. Before any web changes record git rev-parse HEAD, git ls-files -- web, SHA-256 per tracked file, manifest, lockfile root, resolved packages and engines. Document the README minimum Node 22.12.0 within 22.x and generator requirement ^22.18.0 or >=24.12.0. Run T1–T5 on the original app, saving counts, screenshots or computed styles and browser observations. Resolve environmental failures before proceeding. Preserve full output on unexpected failures.
3. Use a unique empty directory under the OS temp root outside the repository. Check npm view create-vue@3.20261210.1 version engines dist.integrity and the pinned help below before generation. The [official CLI documentation](https://github.com/vuejs/create-vue#usage) describes interactive choices and bare mode. Pinned help remains to be verified.

   ~~~powershell
   npm.cmd create vue@3.20261210.1 '--' --help
   npm.cmd create vue@3.20261210.1 '--' gigtrack-web
   ~~~

4. Choose JavaScript, Router, Pinia and Vitest only. Skip examples if offered, all experiments, JSX, TypeScript, E2E, formatting, lint, optional devtools, installation and Git initialization. If necessary use only help-confirmed flags for the same choices. Record actual command, choices, resolved version, integrity and exact output including hidden files before any edits or install. Check for unexpected features. Preserve a pristine copy. Record sorted relative paths and raw SHA-256 with Get-ChildItem -Force -Recurse -File and Get-FileHash. Never include secrets.
5. Start the candidate as a complete copy of that pristine tree in another empty temporary directory. Reconcile files 1–6 there. Keep generated structure where useful, use the generated @ alias for the App import and preserve the local router factory. Keep the existing port validation, fallback 3000 and anchored proxy key verbatim. Share Vite settings with Vitest via mergeConfig and retain default test discovery including test/*.test.js. Remove example-only imports and unused tooling. If a separate Vitest or JS config is absent, use equivalent minimal settings only where needed and document which parts are authored.

   ~~~js
   const app = createApp(App)
   app.use(createPinia())
   app.use(createAppRouter())
   app.mount('#app')
   ~~~

6. Copy the original lockfile, App.vue, router.js, stores/theme.js, useRead.js, four views and three test files byte-for-byte into their original candidate paths. Replace sample shell and router, omit any generated sample assets, editor recommendations, starter documentation and redundant ignores. Map every generated file to retained, adapted, replaced or omitted with reason. Keep the generated project as the starting tree, never overlay the old web directory wholesale.
7. Run clean install, tests and build inside the candidate. Compare source manifests against original and pristine trees, documenting exact retained lines, adaptations, path mappings and hashes. Exclude node_modules and dist. Verify the budget before promotion. Copy the tested candidate's changed/new source files into web only, preserving identical files and local ignored content. Confirm full candidate-to-web source equality and no leftovers. Never commit an intermediate starter app.
8. Repeat T1–T5, run T6, compare with baseline, record deviations and distinguish passed, failed, blocked and unexecuted checks. Remove only task-owned temporary outputs after recording evidence. Ask the human to commit the working increment, then record its actual hash and request the separate development log commit. No agent Git writes.

## Interfaces and data

Keep dev, build, preview and test scripts unchanged. Preserve Vue 3.5.48, Vue Router 5.7.6, Pinia 4.1.1, Vite 8.4.5, @vitejs/plugin-vue 6.1.2, Vitest 5.1.2 and jsdom 26.1.0. No new dependencies, environment files, endpoint, schema, security rule or backend changes. Keep the generator runtime requirement separate from the application minimum.

## Tests

| ID | File | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | web/test/App.test.js and ReadView.test.js | Clean install, build, shell, Pinia isolation, routes, fetch errors, invalid records, late responses and unmount | R1, R4, R6, R7 | existing |
| T2 | api/test and api/integration, web/test/ReadIntegration.test.js | API, rules, Admin, real reads, encoded IDs, references and cleanup | R1, R5, R7 | existing |
| T3 | Browser in both Vite modes | Direct loads, refresh, links, history, responsive styles and theme | R1, R4, R6 | manual |
| T4 | Browser and proxy probes | Real resources, empty, missing, delayed and failed reads, port and path boundaries | R1, R5, R6 | manual |
| T5 | web/package.json and lock | Compare engines, dependency tree and application minimum compatibility | R1, R7 | manual |
| T6 | scaffold.md and Git diff | Reproduce generation, prove adoption and unchanged protected files | R2, R3, R7, R8 | new manual |

From the repository root in PowerShell, run each command separately and check exit codes. No lint script exists.

~~~powershell
npm.cmd --prefix api ci
npm.cmd --prefix web ci
npm.cmd --prefix web ls --depth=0
npm.cmd --prefix api test
npm.cmd --prefix web test
npm.cmd --prefix web run build
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "npm --prefix api run check:firestore && npm --prefix api run test:rules && node --test api/integration/read-api.js && node api/integration/read-ui.js"
~~~

T1–T2 expect no failures and an emitted dist/index.html. Verify the opt-in UI test actually passes separately. For T5 repeat web ci, test and build under temporary Node 22.12.0, record any pre-existing incompatibility separately and restore the primary runtime.

For T3–T4 use separate terminals after emulators:exec exits, with PORT unset initially.

~~~powershell
firebase emulators:start --only firestore --project demo-gigtrack
node --env-file=api/.env.firestore.example api/src/server.js
npm.cmd --prefix web run dev -- --host 127.0.0.1 --port 5173 --strictPort
npm.cmd --prefix web run preview -- --host 127.0.0.1 --port 4173 --strictPort
~~~

- In each mode at 1280 and 375 px compare navigation, active links, keyboard focus, wrapping, colors and overflow. Directly load and refresh /, /about, /artists, /events, /tickets, each detail and /unknown. Check Back/Forward, dark persistence across navigation, toggle back and light reset on refresh. Unknown paths retain URL and show Page not found.
- Verify empty lists and missing IDs before fixtures. Through each origin check /api/health returns API JSON, /api reaches Express 404 and /apiary stays in the SPA. Repeat with a free override such as $env:PORT='3100' in API and both Vite terminals after restarting them. Check API logs and ensure the default port cannot mask failure.
- While the separate API runs, hold the existing fixture callback open in another terminal. Use the same emulator only after confirming empty collections. Never interrupt cleanup.

~~~powershell
node --env-file=api/.env.firestore.example --input-type=module -e "import {withReadFixtures} from './api/integration/read-fixtures.js'; await withReadFixtures(async data => {console.log(data.artists,data.events,data.tickets); await new Promise(resolve => process.stdin.once('data',resolve))})"
~~~

- Verify actual values, encoded IDs and ticket → event → artist links against the printed records in both modes. Press Enter, require successful exit and recheck all lists empty. Delay then abort a browser request via browser developer tools or CDP to verify Loading and safe error text. Test fast navigation against stale responses. Stop Vite, API and emulator with Ctrl+C in each respective terminal and clear overrides.
- T6 independently repeat the pinned generation in a fresh directory, compare inventories and hashes, explain variable output and line endings, verify generated registration, alias and test configuration are exercised. Compare git diff --name-status main, git status --short -uall, git ls-files and git diff --check main. Inspect untracked files too. Review tracked content and additions for credentials, private keys and local .env files without printing secrets. Require no unexpected paths or changes to backend, rules, archives, roadmap or tests.

## Placeholders and tech debt

None introduced. Report the existing whitespace-label debt, npm warnings and any recurrence of the intermittent API failure separately. Do not fix unrelated gaps.

## Size

One working increment, at most six changed production files, roughly 140 added plus deleted lines including generated configuration and migrated edits, zero new runtime dependencies. The 12 unchanged copies comprise eight source files, three tests and the lockfile. Inventory those separately. Count every changed production path including new files via line counts and Git numstat, counting a changed lockfile as a file but excluding machine-generated lock lines per archived practice. Evidence and logs are non-production. Stop for reassessment before exceeding about 300 lines, 10 files or one new runtime dependency.

## Risks

Generated defaults may drift or obscure test discovery. Pin the generator, inspect its actual output and compare collected tests. Hash comparisons alone cannot prove adoption, so retain the mapping and candidate comparisons. Emulator or port conflicts invalidate isolation. Stop on occupied required ports or unexpected records without altering them. Report any extra assignment gaps for human review.
