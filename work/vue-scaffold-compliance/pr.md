---
task: vue-scaffold-compliance
artifact: pr
branch: vue-scaffold-compliance
base: main
updated_commit: none
pr: https://github.com/Daryaanto/GigTrack/pull/8
---

# Adopt the official create-vue scaffold for GigTrack

## Summary

This change ports GigTrack's Vue 3 frontend onto an official create-vue project with Vue Router, Pinia and Vitest.
Task 2.a originally used a manual Vite setup. This migration establishes the current project's provenance while preserving that history. Acceptance of a retrospective correction remains up to the evaluator.

## Changes

- Adopt the generated HTML structure and JavaScript alias in `web/index.html` and `web/jsconfig.json`. Use the alias in `web/src/main.js` and register fresh Pinia and router instances before mounting.
- Keep both API proxies in `web/vite.config.js` and share Vite settings with `web/vitest.config.js` while retaining jsdom and default test discovery.
- Trace the migration from baseline `967b968` to implementation `18f530d` in `work/vue-scaffold-compliance/scaffold.md`. Independent regeneration matched all 15 scaffold files by SHA-256. All 18 final web files matched the migrated candidate.
- The production diff spans five files with 38 additions and four deletions. Dependencies, lockfile, tests, views, backend and Firestore rules are unchanged.

## How to test

From the repository root, use Node 22.24.0, npm 10.9.0, Java 21+ and Firebase CLI 14.14.0. Follow the README's local Firestore setup. Use only an empty disposable `demo-gigtrack` emulator on `127.0.0.1:8080` with no cloud credentials. Leave port 8080 free for the CLI.

```bash
npm --prefix api ci
npm --prefix web ci
npm --prefix web ls --depth=0
npm --prefix api test
npm --prefix web test
npm --prefix web run build
firebase emulators:exec --config firebase.json --only firestore --project demo-gigtrack "npm --prefix api run check:firestore && npm --prefix api run test:rules && node --test api/integration/read-api.js && node api/integration/read-ui.js"
```

Independent testing at `51d4a73` passed 18 API tests, 21 ordinary web tests and the production build. The default suite skipped the opt-in Vue test. It passed separately alongside the Admin probe, 21 rules tests and one HTTP integration test. No lint command is configured.

Follow T3 and T4 in `work/vue-scaffold-compliance/plan.md` for server commands and temporary fixtures. In development and preview, check navigation, refresh, history, focus and theme at 1280 and 375 px. All 96 computed-style observations matched the baseline. Verify list and detail links, empty and missing records, delayed failures, stale responses and fixture cleanup. With API ports 3000 and 3100, expect health JSON at `/api/health`, Express 404 at `/api` and SPA HTML at `/apiary`.

To reproduce the scaffold inventory, run `npm create vue@3.20261210.1 -- --router --pinia --vitest --bare gigtrack-web` in an empty temporary directory outside the repository. Compare hashes including hidden files with `scaffold.md` before installing packages.

## Quality gates

| Gate | Task file | Result |
| --- | --- | --- |
| Plan critique | `critique.md`, round 1, plan v1 | approved |
| Code review | `review.md`, round 1 | approved |
| Tests | `test-report.md`, round 1 | pass |

## Tech debt

- No new debt. Existing `TD-read-functionality-1` covers unreadable link labels for whitespace-only IDs.
- The web install, tests and build also passed on Node 22.12.0 with existing transitive engine warnings. The generator requires Node ^22.18.0 or >=24.12.0.

## Follow-ups

- None for this correction. Task 5 remains unstarted.
