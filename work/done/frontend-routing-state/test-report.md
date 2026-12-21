---
task: frontend-routing-state
artifact: test-report
round: 1
tested_commit: 638a591
verdict: pass
---

# Test report: frontend-routing-state, round 1

## Environment

- Windows 10.0.26300, Node 22.24.0, npm 10.9.0, headless Edge 159.0.4402.72 via Playwright.
- Clean branch `frontend-routing-state`. Review approved at `11f5297`. The diff from review to HEAD outside `work/` was empty.
- Browser checks ran with Express stopped and isolated browser sessions. No credentials, persistent data or Firebase services were needed.

PowerShell startup from the repository root using the temporary runtime on this machine

```powershell
$env:Path="$env:TEMP\gigtrack-1797864054438\node_modules\node-win-x64\bin;$env:Path"
$env:ComSpec="$env:SystemRoot\System32\cmd.exe"
$npm='D:\Apps\Node.js\node_modules\npm\bin\npm-cli.js'
node --version
node $npm --prefix web run dev -- --host 127.0.0.1
# Stop development with Ctrl+C before preview.
node $npm --prefix web run build
node $npm --prefix web run preview -- --host 127.0.0.1
```

## Automated tests

- `npm --prefix web ci` installed 135 packages and `npm --prefix api ci` installed 65. Both succeeded.
- `npm --prefix web test` ran Vitest integration tests in jsdom. All 6 passed, 0 failed, 0 skipped.
- `npm --prefix web run build` succeeded with 32 modules transformed.
- `npm --prefix api test` passed 10 configuration checks and 2 HTTP integration checks, 0 failed, 0 skipped.
- No lint script exists. `git diff --check main...HEAD` passed.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 Home heading and exact description | yes | pass |
| T2 Link destinations, route, heading and current link | yes | pass |
| T3 Direct About and missing-page entry, Home recovery | yes | pass, 2 cases |
| T4 Real action calls, store, shell and labels across routes | yes | pass |
| T5 Fresh app after unmounting in dark mode | yes | pass |
| T6 API configuration, health and request logging | yes | pass, 12 cases |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Standalone home | T1, E1, E5 | pass |
| R2 Client-side navigation and history | T2, E3, E5 | pass |
| R3 Direct links and recovery | T3, E2 | pass |
| R4 Theme action and visible changes | T4, E4 | pass |
| R5 Per-app state and reset | T4, T5, E4 | pass |
| R6 Separate increment verification | E6, T1-T6, clean installs and build | pass |

## Exploratory checks

E1-E5 passed in both development on port 5173 and production preview on port 4173. The first development run completed its assertions but Windows denied process-tree cleanup. After that server was stopped, a repeat run launched each Vite process directly with a timeout and stopped it after testing. All test servers and browsers were closed.

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Open and refresh / | GigTrack title and one matching h1, unchanged description | Both loads showed GigTrack and “Track concerts, festivals, artists and tickets.” | pass |
| E2 | Open and refresh /about and /missing, then click Home | Preserve URLs and show the correct single heading. Allow recovery. | About GigTrack and Page not found appeared at their original paths. Neither link was current on /missing. Home returned to /. | pass |
| E3 | Click About, use Back and Forward, click Home | URL, heading and emphasis follow the route without reloads | About, Home, About, Home each had one matching h1 and one current link with weight 700 versus 400. Document count stayed at six. | pass |
| E4 | Toggle on Home, visit About, Home and About, toggle twice and reload | Retain dark across routes, change labels and colors immediately, reset on reload | Dark showed light text on #172033 and Switch to light throughout navigation. About switched to light, then dark. Reload restored #172033 on white and Switch to dark. | pass |
| E5 | Monitor requests and errors throughout | Only deliberate document loads, no API traffic or errors | Seven documents per mode including the final reload. Zero API calls, console errors or page exceptions. | pass |
| E6 | Compare both committed manifests with lockfile roots and check installed packages | One new runtime dependency per step and successful separate verification | 1d2fc77 added only Vue Router 5.7.6 to Vue 3.5.48. ea4f1a0 added only Pinia 4.1.1. Both roots matched. HEAD matched npm ls --omit=dev --depth=0. | pass |
| E7 | Start Express on loopback port 31027 and request /api/health?test=1 and /missing anonymously | JSON health success, unknown path 404 and one query-free log per request | HTTP 200 application/json with `{"ok":true}`, then 404. Each log included only method, path, status and durationMs. | pass |

For R6 the development log records successful clean installs, builds and API suites at each step, with 4 web tests after 2.b and 6 after 2.c. This round independently checked both dependency snapshots and reran the full suite and build on the final tree.

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| None | | | |

## Known issues to record

| Description | Severity |
| --- | --- |
| Existing KI-vue-foundation-1. Web installation still warns about deprecated whatwg-encoding@3.1.1. | Low |

## Decision

Pass. All six requirements were verified.

Next: task-gitops
