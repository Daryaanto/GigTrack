---
task: vue-scaffold-compliance
artifact: dev-log
plan_version: 1
round: 1
status: done
---

# Development log: vue-scaffold-compliance

## Increment 1: 1. Migrate onto the generated foundation and verify parity

- Commit: `18f530d6f782dcbc615a0284d68571b4f6d85f64` Adopt official create-vue scaffold and preserve GigTrack functionality
- Changes:
  - `web/index.html` adopts generated HTML ordering and retains the GigTrack metadata, mount and module entry.
  - `web/jsconfig.json` retains the generated JavaScript alias configuration byte-for-byte.
  - `web/src/main.js` uses the generated app and plugin registration sequence, the source alias and GigTrack's router factory.
  - `web/vite.config.js` combines the generated alias and Vue plugin with both existing API proxies.
  - `web/vitest.config.js` merges Vite settings with the generated jsdom environment and root, keeping default test discovery.
  - `work/vue-scaffold-compliance/scaffold.md` records baseline, exact CLI command, two reproducible inventories, adoption map, source comparisons and results.
- Decisions: Copy the complete isolated scaffold before porting the app. Remove unused DevTools, Vue Test Utils and examples. Reconciliation produced the exact original manifest and lockfile. Promote only the five changed paths after candidate checks. All 18 promoted source hashes matched. Production budget: 38 additions and four deletions across five files, zero dependency changes.
- Tests: T1 and T2 reran unchanged suites. T3 and T4 used a temporary Edge harness for live navigation, themes, responsive styles, API boundaries, adverse states, emulator reads and cleanup. T5 checked exact resolutions and Node compatibility. T6 compared independent generations, candidate and promoted files and checked Git paths and credential patterns. No application tests changed.
- Review focus: Trace the retained generator output, ensure the alias is used by startup, preserve per-app Pinia and history injection, check both proxy boundaries and confirm the opt-in test ran separately.
- Deviation from the plan: Used an explicit npm CLI path to select the temporary runtime and a temporary Playwright harness with programmatic Vite and Express startup for repeatable browser checks. The baseline minimum-version run used an isolated tracked copy. No scope or budget change.

## Commands

Commands below use npm as shorthand for the CLI invocation in [scaffold.md](scaffold.md). The full emulator and browser procedures are in [plan.md](plan.md).

| Command | Result |
| --- | --- |
| `npm --prefix api ci` | Passed before migration with existing uuid warnings. |
| `npm --prefix web ci` and `npm --prefix web ls --depth=0` | Passed before and after, seven identical direct versions. |
| `npm --prefix api test` | 18 passed before and after, zero failures. |
| `npm --prefix web test` | 21 passed, one opt-in skipped, zero failures before, in the candidate and after. |
| `npm --prefix web run build` | Passed before, in the candidate and after. |
| `firebase emulators:exec` with T2 chain | Admin probe, 21 rules tests, one read API test and one opt-in UI test passed before and after. |
| T3 and T4 under `firebase emulators:exec` | Both Vite modes passed at 1280 and 375 px. All 96 computed-style observations matched. Both API ports passed. |
| T5 on Node 22.12.0 | Clean install, ordinary tests and build passed before and after with existing engine warnings. |
| T6 and `git diff --check main` | Passed. Two independent outputs matched on all 15 files. Protected paths unchanged. |
| Lint | Unexecuted because no lint script exists. |

## Notes for testing

- Use temporary Node 22.24.0, npm 10.9.0, Java 24, Firebase CLI 14.14.0 and an empty disposable demo-gigtrack emulator at 127.0.0.1:8080. Release occupied ports before testing. Initial locked binary, runtime and Java failures and their successful reruns are recorded in scaffold.md.
- Use only the existing withReadFixtures helper and allow cleanup to finish. The main browser checks used Edge 159.0.4402.78 and loopback API ports 3000 and 3100.
- Existing whitespace-label debt and npm warnings remain outside this correction. No new debt or placeholders were introduced. Independent code review and testing follow separately.
