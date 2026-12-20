# GigTrack agent instructions
Base branch: main. Task branch: exact task slug.
Use official `.agents/skills/` in order, one fresh session per phase. Obtain actual scope confirmation, independent plan critique and code review, and passing tests before opening a PR. Only the student merges. Never fabricate results or approvals. Archive completed tasks in work/done/ via doc-updates.
Keep each increment near 300 production lines, at most 10 production files and one new runtime dependency; split larger increments, including bootstrap if needed. Record deferred work with TODO(TD-<slug>-<n>) and tech-debt.md.
Read docs/standards and project documents before planning.

| Name | Command | Notes |
|---|---|---|
| install | `npm --prefix api ci` and `npm --prefix web ci` | web from day 2; npm install initially |
| build | `npm --prefix web run build` | API plain JS; web from day 2 |
| test | `npm --prefix api test` and `npm --prefix web exec -- vitest run` | run frontend from web directory using npx vitest run if needed |
| lint | none initially | record limitation; use code review |
| start | `npm --prefix api start` | API |
| dev | `npm --prefix api run dev` and `npm --prefix web run dev` | separate terminals |

Use a disposable Firebase project for integration tests. Never commit secrets. Do not copy future increments before their scope and plan are approved.
