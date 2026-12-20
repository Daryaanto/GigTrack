---
task: environment-config
artifact: dev-log
plan_version: 1
round: 1
status: done
---

# Development log: environment-config

## Increment 1: Validate the effective string

- Commit: `f125435` Validate the API port and test accepted and invalid values
- Changes: `api/src/config.js` exports the parser and effective port, reports a fixed diagnostic and sets exit code 1 on invalid input.
- Changes: `api/test/config.test.js` runs parser assertions in an isolated Node child with a five-second timeout.
- Decisions: The child helper accepts a working directory, environment overrides and expected status for reuse in T2 and T3.
- Tests: T1 checks absence, both boundaries, leading zeros, invalid formats, overflow and out-of-range values.
- Review focus: Only absence selects the default. The diagnostic must never reveal the input.
- Deviation from the plan: None.

## Increment 2: Guard both entry paths

- Commit: `f4598e1` Load optional API settings and guard server and watch startup
- Changes: `api/package.json` loads the optional file for start, predev and dev. The predev script validates settings before watch mode starts.
- Changes: `api/src/server.js` binds to loopback only when the effective port is valid.
- Changes: `api/test/config.test.js` creates disposable environment files and checks both entry points in separate processes.
- Decisions: Each case gets its own temporary directory and cleanup hook so tests never change local settings.
- Tests: T3 checks an invalid file value and an empty process override at both entry points. Each must exit 1 with empty stdout and the exact fixed diagnostic on stderr.
- Review focus: Verify the listener guard and use T5 to confirm that npm stops before watch mode on invalid input.
- Deviation from the plan: None.

## Increment 3: Supply the example

- Commit: `54409e9` Provide the default API port in the environment example
- Changes: `api/.env.example` contains the single default setting and a final newline.
- Decisions: None.
- Tests: Inspected the example bytes and checked both Git ignore rules from T5. T1, T3 and T4 still pass.
- Review focus: The example should contain only the default port and remain trackable while local settings stay ignored.
- Deviation from the plan: None.

## Increment 4: Isolate configuration checks

- Commit: `7d95a45` Test API port defaults, environment file loading and process precedence
- Changes: `api/test/config.test.js` loads the configuration in isolated child processes and checks the port printed for each fixture.
- Decisions: Following the critique, assert the exact example line before copying it. Allow LF and CRLF so Git line-ending conversion keeps the test portable.
- Tests: T2 checks missing and empty files, the copied example, file port 4101 and process port 4102 overriding an invalid file value.
- Review focus: An empty example would otherwise select the default and hide a broken fixture. The child environment must exclude inherited settings.
- Deviation from the plan: None.

## Commands

| Command | Result |
| --- | --- |
| `npm.cmd --prefix api ci` | Step 1 installed 65 packages successfully. |
| `npm.cmd --prefix api test` | Step 1 passed 1 unit test (T1) and 1 HTTP integration test (T4), with 0 failures. |
| `npm.cmd --prefix api test` | Step 2 passed 1 unit test (T1), 4 process integration tests (T3) and 1 HTTP integration test (T4), with 0 failures. |
| `npm.cmd --prefix api test` | Step 3 passed 1 unit test (T1), 4 process integration tests (T3) and 1 HTTP integration test (T4), with 0 failures. |
| `git check-ignore --no-index` per path | Step 3 confirmed that Git ignores `api/.env` (printed path, exit 0) and allows `api/.env.example` (no output, exit 1). |
| PowerShell byte inspection | Step 3 confirmed exactly `PORT=3000` followed by one LF, 10 bytes total. |
| `npm.cmd --prefix api ci` | Step 4 installed 65 packages successfully. |
| `npm.cmd --prefix api test` | Step 4 passed 1 unit test (T1), 9 process integration tests (T2 and T3) and 1 HTTP integration test (T4), with 0 failures. |
| `npm.cmd --prefix api test` | Rerun at `7d95a45` passed the same 11 tests with 0 failures. |

## Notes for testing

- Run the API tests from the repository root. Parser checks run in a separate Node process with inherited PORT and NODE_OPTIONS removed.
- The API has no build or lint command.
- T5 Git ignore checks passed. The manual npm startup matrix in `plan.md` remains pending for the testing phase. Use a disposable checkout with PORT initially unset and run both `npm --prefix api start` and `npm --prefix api run dev` separately. Check the health response and loopback address for each valid case. Confirm invalid input exits with the fixed diagnostic and leaves no watcher or listener.
