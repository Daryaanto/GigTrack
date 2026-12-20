---
task: environment-config
artifact: plan
version: 1
scope_version: 1
answers_critique_round: 0
---

# Plan: Task 1.b — Environment configuration

## Summary

Let Node load an optional API environment file while preserving process overrides.
Validate the effective port before opening the loopback listener or starting watch mode.
Exercise configuration in isolated processes and retain the existing public health check.

## Context

- `work/environment-config/scope.md` is confirmed at version 1. Local Node v22.11.0 supports `--env-file-if-exists`.
- `docs/ARCHITECTURE.md` reserves socket binding for `api/src/server.js`. Keep `app.js` independent of startup settings and reuse the ephemeral listener in `health.test.js`.
- `.gitignore` already ignores local environment files and allows the example. Follow SEC-1 throughout.
- The README and architecture currently describe a fixed port. Refresh those statements in the later documentation phase. Task 1.c owns logging. No relevant debt or known issue blocks this task.

## Files

| # | File | Action | Purpose |
| --- | --- | --- | --- |
| 1 | `api/src/config.js` | Create | Resolve and validate the port once per process. |
| 2 | `api/src/server.js` | Modify | Guard the existing loopback listener. |
| 3 | `api/package.json` | Modify | Load the optional file and check configuration before watch mode. |
| 4 | `api/.env.example` | Create | Supply the single safe default. |
| 5 | `api/test/config.test.js` | Create | Test configuration and invalid startup in isolated child processes. |

## Steps

### Step 1. Validate the effective string (R1–R3)

In the ES module (JS-1), export a pure `parsePort(value)` returning a number or `undefined` for invalid input.

```js
if (value === undefined) return 3000
if (!/^[0-9]+$/.test(value)) return undefined
const port = Number(value)
return port >= 1 && port <= 65535 ? port : undefined
```

Also export `port = parsePort(process.env.PORT)` from this module. If undefined, write only the fixed diagnostic
`PORT must be an integer from 1 to 65535` to stderr and set `process.exitCode = 1`.
Do not echo input, trim the effective string, truncate digits or reject leading zeros. Keep the module free of sockets.

### Step 2. Guard both entry paths (R1–R3)

Import the validated port in `server.js`. Call `app.listen(port, '127.0.0.1')` only when it is defined.
Keep the existing app import and leave bind failures visible. Set these npm scripts in the API package.

| Script | Command |
| --- | --- |
| start | `node --env-file-if-exists=.env src/server.js` |
| predev | `node --env-file-if-exists=.env src/config.js` |
| dev | `node --env-file-if-exists=.env --watch src/server.js` |

The npm lifecycle runs predev before launching the watcher, which could otherwise wait for edits after an invalid startup.
The watched server validates independently on each launch. Leave `node --test`, dependencies and lockfile unchanged.

### Step 3. Supply the example (R4)

Write only `PORT=3000` plus a final newline to the example. Leave any developer file untouched.

### Step 4. Isolate configuration checks (R5)

Use `node:test` and strict assertions. Because config evaluates the environment on import, run parser assertions in a clean child
using `process.execPath`, `--input-type=module` and `--eval` with the module's absolute file URL. Never import config in the parent test process.
Use a fresh temporary working directory per file scenario, created with `mkdtemp` under `os.tmpdir()`, with cleanup in `t.after`.
Pass an environment copy stripped of every case variant of PORT and NODE_OPTIONS, then add only the intended override.
Use `spawnSync` without a shell, with UTF-8 output and a five-second timeout. Require no spawn error or signal and check the exact exit status.
For loading checks use the same optional file flag and print the imported port in the child. For invalid startup run the absolute server or config path directly.
Use a present fixture for diagnostic assertions to avoid Node's missing-file notice. Never bind privileged or fixed ports in automated tests.

## Interfaces and data

Use a supported Node LTS with the flag (22.9.0 or later on 22.x). npm resolves `.env` from the API package directory.
Process PORT wins over parsed file PORT. Absence from both selects 3000. Restart after edits.
No HTTP contract, data model, host option or dependency changes.

## Tests

| ID | File | Checks | Requirement | New / existing |
| --- | --- | --- | --- | --- |
| T1 | `api/test/config.test.js` | Parser accepts absence, 1, 65535 and 00080. Reject empty, whitespace, signed, fractional, exponent, hex, Unicode digits, trailing junk, 0, 65536 and huge values. | R1, R3, R5 | New unit |
| T2 | `api/test/config.test.js` | No file and no PORT gives 3000. Empty file gives 3000. Copied example gives 3000. File 4101 works. Process 4102 overrides invalid file PORT. | R1, R2, R4, R5 | New process integration |
| T3 | `api/test/config.test.js` | Invalid file sentinel and empty process override of valid file each produce exit 1 in server and predev entry points, fixed stderr and empty stdout. | R2, R3, R5 | New process integration |
| T4 | `api/test/health.test.js` | Anonymous GET returns 200, JSON media type and exactly `{"ok":true}`. | R5 | Existing HTTP integration |
| T5 | npm commands and Git checks below | Confirm both scripts, actual bind address and ignore rules. | R1–R4 | New manual |

Run `npm --prefix api ci` then `npm --prefix api test` from the root. Expect exit 0. Report unit, process and HTTP results separately (TEST-1).
There is no API build or lint command. Review the listener guard and app import safety directly.

For T5 use a disposable checkout of the implementation in a fresh PowerShell session with PORT unset. Install with `npm --prefix api ci`.
Run `npm --prefix api start` and `npm --prefix api run dev` separately for each row, stopping each successful run with Ctrl+C.
Use free ports. In another terminal substitute the expected port in `curl.exe -i http://127.0.0.1:3000/api/health`
and `Get-NetTCPConnection -State Listen -LocalPort 3000`. Expect T4's response and only 127.0.0.1.

| Sequential setup from disposable root | Expected result for each command |
| --- | --- |
| No local file | 3000 |
| `Copy-Item api/.env.example api/.env` | 3000 |
| `Set-Content api/.env PORT=4101 -Encoding ascii` | 4101 |
| `$env:PORT = '4102'` | 4102 |
| `$env:PORT = 'invalid-sentinel'` | Nonzero `$LASTEXITCODE`, fixed diagnostic, no sentinel, watcher or listener |

Check `git check-ignore --no-index api/.env` prints the local path and exits 0.
`git check-ignore --no-index api/.env.example` must print nothing and exit 1.

## Placeholders and tech debt

No confirmed requirement is deferred. No placeholder or debt entry is needed.

## Size

- About 25 production lines across four files, plus one test file. No new runtime dependencies.
- Fits the budget of roughly 300 production lines, ten production files and one new runtime dependency.

## Risks

- A watcher can mask a failed child exit. Verify the npm predev failure through T5.
- Local environment leakage can hide defaults. T1–T3 use isolated child environments and temporary fixtures.
- Node parses unquoted file whitespace before validation. Test whitespace rejection against the effective string.
