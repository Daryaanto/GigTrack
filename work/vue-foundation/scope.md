---
task: vue-foundation
artifact: scope
version: 1
status: confirmed
branch: vue-foundation
roadmap_item: vue-foundation
---

# Scope: Task 2.a - Vue Foundation

## Goal

Run, test and build a standalone Vue 3 client in `web/` alongside the existing API. A visitor can identify GigTrack and its purpose without starting the backend.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | Provide a private npm ES module package with a lockfile. | From a clean checkout, npm ci in web succeeds with Vue as the only direct runtime dependency. |
| R2 | Mount a Vue single-file component at the root URL through Vite. | With the API stopped, opening and refreshing / shows the title and sole level-one heading “GigTrack” and the text “Track concerts, festivals, artists and tickets.” without console errors or API requests. |
| R3 | Provide a production build. | Running npm run build in web generates dist/index.html and the built app serves the same content at / under Vite preview. |
| R4 | Automate a component smoke test and preserve API behavior. | Vitest renders the root component and verifies the heading and description, and the unchanged API suite passes independently. |

## Out of scope

- Routing, shared state, domain views, forms, authentication, Firebase, API integration, deployment and documentation updates.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Minimal Vite setup by hand | Small file set, explicit dependencies | Requires manual configuration | Chosen |
| create-vue | Official scaffold | Sample assets and components require cleanup | Rejected |
| Vue from a CDN | Little setup | Does not provide the planned Vite build or single-file component workflow | Rejected |

Sources: [Vue quick start](https://vuejs.org/guide/quick-start), [Vite](https://vite.dev/guide/), [Vitest](https://vitest.dev/guide/), [Vue plugin](https://www.npmjs.com/package/@vitejs/plugin-vue).

## Constraints and assumptions

- npm registry checks returned Vue 3.5.48, Vite 8.4.5, @vitejs/plugin-vue 6.1.2 and Vitest 5.1.2. Build and test tooling stays in devDependencies.
- Installed Node 22.11.0 falls below the tooling minimum. Use a temporary Node 22 runtime at least 22.12.0 for frontend commands without changing the system installation. Keep the API unchanged.

## Impact

- Code areas touched: web package and lockfile, HTML entry, Vite config, JavaScript entry, root component and component test.
- Blast radius: low because the client has no backend or storage dependency.
- Increment budget: six production files including the lockfile, under 150 handwritten production lines, one runtime dependency. Generated lockfile lines excluded from the estimate.

## Split and placeholders

The combined plan would add three runtime dependencies, and combining 2.a and 2.b would add two. Each exceeds the one-dependency budget. The root component stands alone without mock routes or stores.

## Follow-ups

- Task 2.b: `vue-routing` - Vue Routing.
- Task 2.c: `pinia-setup` - Pinia Setup.

## Open questions

- None.
