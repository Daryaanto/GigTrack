---
task: vue-scaffold-compliance
artifact: test-report
round: 1
tested_commit: 51d4a73
verdict: pass
---

# Test report for vue-scaffold-compliance, round 1

## Environment

- Windows NT 10.0.26300, Node.js 22.24.0, npm 10.9.0, OpenJDK 24, Firebase CLI 14.14.0 and headless Edge 159.0.4402.78. The compatibility run used Node.js 22.12.0.
- Disposable Firestore project `demo-gigtrack` on `127.0.0.1:8080`. The existing fixture helper created and removed synthetic data. No cloud operations.
- Review approved at `a0cab48`. The diff from that commit to HEAD outside `work/` was empty. The task branch was clean before this report.
- A command runner executed the fresh checks. I inspected the browser harness, logs, exit codes, snapshots, generated trees, source files and Git comparisons independently.

## Automated tests

- Clean installs with `npm --prefix api ci` and `npm --prefix web ci` succeeded with 305 and 135 packages respectively. The runner used the npm CLI directly to select the runtime.
- `npm --prefix api test` passed 18 tests with zero failures or skips.
- `npm --prefix web test` discovered three files. App and ReadView passed 21 tests with zero failures. The one opt-in ReadIntegration test skipped here and passed separately.
- `npm --prefix web run build` transformed 35 modules and emitted HTML, CSS and JavaScript.
- The [README emulator sequence](../../../README.md#verify-firestore-locally) passed the Admin probe, 21 rules tests including all 20 denial cases, one HTTP integration test and one live Vue test. Zero failures or skips in this sequence.
- No planned checks were blocked. Lint was unexecuted because no command is configured.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 | Yes, App and ReadView suites | Pass including theme isolation, invalid data, late responses and unmount |
| T2 | Yes, API tests, integration scripts and ReadIntegration | Pass including unsafe targets, invalid IDs, references and cleanup on callback failure |
| T3 | Yes, browser procedure | Pass, E2 and E3 |
| T4 | Yes, browser and proxy procedure | Pass, E4 through E6 |
| T5 | Yes, package and runtime procedure | Pass, E7 |
| T6 | Yes, generation and repository procedure | Pass, E8 through E10 |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Pre-migration baseline | E1 and T1 through T5 | Pass |
| R2 Official isolated generation | E8 | Pass |
| R3 Scaffold adoption | E8, E9 and T1 | Pass |
| R4 Navigation, appearance and theme | T1, E2 and E3 | Pass |
| R5 Reads and proxies | T2, E4 and E5 | Pass |
| R6 Failure states and transitions | T1, E2 and E6 | Pass |
| R7 Pins, commands and assertions | T1 through T5, E7 and E10 | Pass |
| R8 Repository and data boundaries | T2, E5, E10 and E11 | Pass |

## Exploratory checks

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Compare [baseline evidence](scaffold.md) to Git and prior run logs | A complete reference before migration | Commit `967b968`, 16 paths and hashes, runtime and pins, suite counts, builds and browser checks agreed | Pass |
| E2 | Open and refresh Home, About, six resource routes, /unknown and /apiary in development and preview at 1280 and 375 px | Correct views, retained URLs and baseline layout | All routes rendered. Unknown paths showed Page not found. All 96 computed-style observations matched the baseline, including colors, wrapping, five links and no horizontal overflow | Pass |
| E3 | Tab to Home, switch themes, navigate, go Back and Forward, then reload | Visible focus, current links, dark state across navigation and light after reload | Focus outline and active links appeared. Theme persisted, switched back and reset on reload | Pass |
| E4 | Start Express on 3000 and then 3100 separately. Probe both Vite modes | Only API paths reach Express | Each combination returned health JSON with 200, Express 404 for /api and SPA HTML for /apiary | Pass |
| E5 | Browse fixture lists, details and ticket to event to artist links | Match API values, preserve encoded IDs and restore empty collections | Values and links matched, including the artist ID with literal %2F. All three lists were empty after cleanup. Servers and emulators stopped | Pass |
| E6 | Open empty lists and missing IDs. Hold and abort a read, then repeat while leaving the page | Distinct empty, missing, loading and safe error states. Stale errors stay hidden | All three resources showed empty and missing states. Artists showed loading then a safe failure. Events stayed visible after the delayed abort | Pass |
| E7 | Compare manifest, lock and npm tree. Repeat clean install, test and build on 22.12.0 | Same seven pins and baseline behavior | All resolutions matched. Minimum runtime passed 21 tests with one opt-in skip and built 35 modules despite engine warnings | Pass |
| E8 | Repeat `npm create vue@3.20261210.1 -- --router --pinia --vitest --bare gigtrack-web` in a fresh temporary parent | Same JavaScript scaffold and choices | All 15 paths and SHA-256 values including hidden files matched the recorded inventory and both earlier generations. No extra feature flags or prompts | Pass |
| E9 | Compare generated startup and configs with the migration map, candidate and tracked web files | Traceable adaptations and no starter content | All 18 candidate hashes matched web. Startup uses the generated alias, fresh Pinia and router factory. Vitest merges Vite settings and discovers all suites. Starter assets, examples and DevTools were absent | Pass |
| E10 | Inspect main diff, status, tracked paths and credential patterns. Run Git whitespace check | Only scoped files and no exposed local secrets | Five web files and task evidence changed. Tests, packages, backend, rules, model, archives and roadmap stayed unchanged. Only two example environment files were tracked. No credential pattern hits, unexpected untracked files or whitespace errors | Pass |
| E11 | Stop Firestore and run Admin, rules and HTTP probes | Local checks fail closed while health stays available | Both commands exited 1 as expected. Health returned 200, an encoded slash returned 400 Invalid ID and the list returned 500 Read failed after ten seconds | Pass |

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| None | | | |

## Known issues to record

| Description | Severity |
| --- | --- |
| Existing TD-read-functionality-1 permits unreadable link labels for whitespace-only IDs. | Low |
| Some transitive packages require Node 22.18+ within 22.x. Tests at 22.12.0 passed with engine warnings. Existing uuid and whatwg-encoding deprecations remain. | Low |

## Decision

Pass. All eight criteria were verified. The evidence supports the current migration and preserves the history of the original manual setup. No additional assignment gap surfaced in this scope. The next phase is task-gitops after the human commits this report.
