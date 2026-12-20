---
task: request-logging
artifact: dev-log
plan_version: 1
round: 2
status: done
---

# Development log: request-logging

## Increment 1: Observe response completion

- Commit: `1aca082` Add middleware for structured HTTP request logging
- Changes: `api/src/request-logging.js` captures the method and path, then writes the final status and elapsed time with them on finish.
- Decisions: None beyond the plan.
- Tests: T5 and T6 passed. An isolated check verified one next call, no early output, one record even after two finish events, final status and finite nonnegative duration. T1-T4 are scheduled for step 3.
- Review focus: Verify the field allowlist and one-time finish listener.
- Deviation from the plan: None.

## Increment 2: Register at the app root

- Commit: `5684472` Register request logging middleware before API routes
- Changes: `api/src/app.js` registers logRequest once before routing.
- Decisions: None beyond the plan.
- Tests: T5 and T6 passed. A live GET health check and POST to a missing path returned 200 and 404 respectively. Each produced one line without query, authorization, cookie or body markers.
- Review focus: Middleware order and preservation of the Express default 404.
- Deviation from the plan: None.

## Increment 3: Exercise the real HTTP and output paths

- Commit: `0dfae09` Verify request logging output and sensitive data exclusion
- Changes: `api/test/request-logging.test.js` starts the exported app in a child process and checks its HTTP responses and captured standard output.
- Decisions: None beyond the plan.
- Tests: T1 checks exactly three newline-terminated JSON records in request order. T2 checks the four allowed fields, final statuses and finite nonnegative durations. T3 checks that query, authorization, cookie and body markers are absent. T4 verifies the health JSON and both default 404 responses. Existing T5 and T6 passed unchanged.
- Review focus: Check isolation of stdout, child process failure reporting, timeouts and listener cleanup.
- Deviation from the plan: None.

## Increment 4: Round 2, fix F1

- Commit: `419e461` Isolate configuration tests from terminal color settings
- Changes: `api/test/config.test.js` excludes FORCE_COLOR from the environment inherited by configuration test child processes.
- Decisions: Isolate the child processes so ANSI formatting cannot affect captured port values and conflicting color settings cannot add warnings to captured diagnostics.
- Tests: T6 reproduced five failures with FORCE_COLOR=1 before the fix. All ten configuration checks and both HTTP integration tests passed under each tested setting after the fix.
- Review focus: Verify that strict stdout and stderr assertions, PORT overrides and production behavior remain unchanged.
- Deviation from the plan: F1 required a one-line change to the existing T6 test helper outside the original file list. No test cases or assertions were removed.

## Commands

| Command | Result |
| --- | --- |
| Step 1, `npm --prefix api test` | 11 passed, 0 failed |
| Step 2, `npm --prefix api test` | 11 passed, 0 failed |
| Step 3, `node --test api/test/request-logging.test.js` | 1 integration test passed, 0 failed |
| Step 3, `npm --prefix api test` | 10 configuration checks and 2 HTTP integration tests passed, 0 failed |
| Round 2, `npm.cmd --prefix api test` with NO_COLOR unset and FORCE_COLOR set to 1 then 0 | 12 passed, 0 failed in each run |
| Round 2, `node --test` in api with FORCE_COLOR=1, FORCE_COLOR=0, then FORCE_COLOR=1 and NO_COLOR=1 | 12 passed, 0 failed in each run. Conflicting settings produced a warning only in the parent runner. |
| Build | No API build step |
| Lint | No lint command configured |

## Notes for testing

- Run API tests from the repository root. HTTP integration tests use ephemeral loopback ports.
- The test runner needs permission to spawn child processes. The full suite passed outside the restricted sandbox.
- Use synthetic paths because path segments remain visible. Duration varies and measures server-side completion.
