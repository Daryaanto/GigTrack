---
task: vue-scaffold-compliance
artifact: scope
version: 1
status: confirmed
branch: vue-scaffold-compliance
roadmap_item: new
---

# Scope: Correct GigTrack's Vue scaffold provenance

## Goal

Meet “Frontend-ul: Vue 3, într-un proiect creat cu create-vue, cu Vue Router și Pinia.” Task 2.a treated the generator as optional and rejected it to avoid example cleanup ([original scope](../done/vue-foundation/scope.md)). Correct the current application after Task 4 without changing its history or claiming original compliance.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Establish a baseline before changing web/. | Record HEAD, file inventory, dependency and Node versions, both test suites, integration checks, build and browser results for R4–R6 before migration. |
| R2 | Generate an official Vue 3 project with create-vue, Vue Router and Pinia in an isolated temporary directory. | Capture the exact command, resolved version, prompts, inventory and hashes showing JavaScript, Router, Pinia and Vitest with examples skipped where supported and no TypeScript, JSX, E2E, lint, formatting or experimental options. |
| R3 | Adopt that generated project as web/ and migrate GigTrack into it. | A file map and reproducible comparisons trace generated entry and configuration files to the working Vue 3 app with Router and Pinia, explain adaptations and removals, and show no sample content remains. |
| R4 | Preserve navigation, appearance, responsiveness and shared theme state. | In dev and preview, compare desktop and narrow layouts, Home, About, six resource routes, unknown URLs, direct loads, refresh and history with baseline, including theme persistence across navigation and light reset on reload. |
| R5 | Preserve API reads and both Vite proxies. | Verify default and overridden ports, API path boundaries, artist, event and ticket lists, details and relationship links through Express with isolated emulator records and verified cleanup. |
| R6 | Preserve read failures and transitions. | Verify loading, empty lists, safe errors, missing records, distinct missing pages and stale response handling against baseline. |
| R7 | Preserve compatible pins, npm commands and test assertions. | Clean web install, both suites, emulator integrations, build, dev and preview pass with any dependency differences justified and no weakened assertions. |
| R8 | Protect repository and data boundaries. | Review changes and tracked files for secrets and local environment files, verify unchanged backend, rules, model, archives and roadmap, and report any additional assignment gaps separately. |

## Out of scope

- Task 5 and later work, seed mechanisms, permanent data, cloud operations, authentication, writes, CRUD, validation feedback, dashboards, advanced sorting, deployment and unrelated fixes.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Build from isolated create-vue output and port the app | Verifiable origin and safe comparison | Requires reconciling defaults | Chosen |
| Generate directly into web/ | Official tooling | Risks overwriting existing files | Rejected |
| Keep manual Vite setup or use create-vite | Minimal migration | Fails the named generator requirement | Rejected |

Sources include [Vue quick start](https://vuejs.org/guide/quick-start.html), [official create-vue](https://github.com/vuejs/create-vue) and [Vite scaffolding](https://vite.dev/guide/).

## Constraints and assumptions

- npm reports create-vue 3.20261210.1 requires Node ^22.18.0 or >=24.12.0. Use temporary Node 22.18+ within 22.x instead of installed 22.11.0. Check application compatibility separately against the documented 22.12.0 minimum.
- Use only disposable demo-gigtrack on loopback. Report passed, failed, blocked and unexecuted checks separately. Human performs all Git writes. Stop after independent testing.

## Impact

- Code areas touched include web/ bootstrap, HTML, package metadata and build/test configuration. Retain existing components, stores, router, styles and tests where compatible.
- Blast radius is medium because startup and both proxies affect every view.
- Estimate one working increment of 5–8 changed production files, under 200 production lines and zero added runtime dependencies. Count generated and migrated changes, including lockfile as a file, excluding machine-generated lockfile lines per archived practice. Inventory unchanged copies separately. Planning and independent critique must verify counts and split into working increments within this task if needed.

## Follow-ups

- None within this correction. Task 5 remains unstarted.

## Open questions

- None
