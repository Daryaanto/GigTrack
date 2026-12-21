---
task: vue-foundation
artifact: test-report
round: 1
tested_commit: 011022b
verdict: pass
---

# Test report: vue-foundation, round 1

## Environment

- Windows x64 build 26300, npm 10.9.0, temporary Node 22.24.0 for web and installed Node 22.11.0 for API. PowerShell used npm-cli.js directly with ComSpec set to cmd.exe.
- Playwright with headless Chromium 140.0.7339.16 on loopback. No storage, credentials or external services required.
- Review approved at `aa6811b`. The diff to `011022b` outside `work/` was empty. The working tree was clean before testing.

## Automated tests

- Both clean installs passed using `npm ci --offline` with cached packages. npm installed 95 packages in web and 65 in api.
- Component suite in web (`npm exec -- vitest run`): 1 passed, 0 failed, 0 skipped.
- Production build in web (`npm run build`): Vite 8.4.5 transformed 11 modules. The file check for `web/dist/index.html` returned true.
- API suite (`npm --prefix api test`) with both Vite servers stopped: 10 configuration tests and 2 HTTP integration tests passed, 0 failed, 0 skipped. Coverage included invalid ports, public health and request logging.
- No lint command is configured. Manual JS-1 and SEC-1 checks found ES modules, descriptive names and const bindings. The seven tracked web files contain no credentials or build output.

| Plan test | Exists | Result |
| --- | --- | --- |
| T1 | Yes, manifest and lockfile | Pass, see E1 |
| T2 | Yes, web/test/App.test.js | Pass, jsdom mounted the SFC and verified one heading and the exact copy |
| T3 | Yes, development entry | Pass, see E2 |
| T4 | Yes, generated web/dist/index.html | Pass, build and E3 |
| T5 | Yes, config, health and request-logging tests in api/test | Pass, all 12 tests |

## Acceptance criteria

| Requirement | Verified by | Result |
| --- | --- | --- |
| R1 Private ESM package and reproducible install with Vue alone at runtime | T1, E1 | Pass |
| R2 Independent landing page on load and refresh | T2, T3, E2 | Pass |
| R3 Production build and equivalent preview | T4, E3 | Pass |
| R4 Component smoke test and unchanged API behavior | T2, T5, E4 | Pass |

## Exploratory checks

The browser runner used Vite's createServer and preview JavaScript APIs. Port 3000 refused connections before testing. Both servers and the browser were closed afterward.

| ID | Action | Expected | Actual | Result |
| --- | --- | --- | --- | --- |
| E1 | Compare manifest and root lock entry, run `npm pkg get private type dependencies` and `npm ls --omit=dev --depth=0` in web | Private ESM with only Vue at runtime | Both files agree. npm reported private true, type module and only vue@3.5.48 | Pass |
| E2 | Open and reload http://127.0.0.1:5173/ with the API stopped | Exact title, single heading and description without errors or API requests | Both loads returned 200. Title and sole h1 were “GigTrack”. The only paragraph read “Track concerts, festivals, artists and tickets.” Only same-origin frontend resources loaded. No console or page errors | Pass |
| E3 | Open and reload http://127.0.0.1:4173/ under preview | Same behavior as development | Both loads returned 200 with the exact E2 title, heading count and copy. No API requests, console errors or page errors | Pass |
| E4 | Send anonymous GET requests to `/api/health?probe=demo` and `/missing` on a temporary loopback listener, then close it | JSON health success, unknown path 404 and one log per response without query strings | Received 200 application/json with `{"ok":true}` and 404 respectively. Both log lines contained method, path, status and durationMs only | Pass |

## Failures

| ID | Description | Steps to reproduce | Severity |
| --- | --- | --- | --- |
| None | | | |

## Known issues to record

| Description | Severity |
| --- | --- |
| npm warned that the transitive development package whatwg-encoding@3.1.1 is deprecated. Installation and tests succeeded. | Low |

## Decision

Pass. All five planned checks passed and all four acceptance criteria were met.

Next: task-gitops
