---
task: frontend-routing-state
artifact: scope
version: 1
status: confirmed
branch: frontend-routing-state
roadmap_item: [vue-routing, pinia-setup]
---

# Scope: Task 2.b - Vue Routing and Task 2.c - Pinia Setup

## Goal

Navigate between standalone GigTrack pages and verify that a shared display preference survives client-side navigation.

## Requirements

| ID | Requirement | Acceptance criterion |
| --- | --- | --- |
| R1 | 2.b: Preserve the Task 2.a home page. | With the API stopped, loading or refreshing / retains the GigTrack title, sole GigTrack h1 and “Track concerts, festivals, artists and tickets.” without API requests or console errors. |
| R2 | 2.b: Provide Home and About links using Vue Router. | Following the links or using Back and Forward changes the URL, active link and sole heading between / (GigTrack) and /about (About GigTrack) without a document reload. |
| R3 | 2.b: Support direct links and unknown paths. | In Vite development and preview, opening or refreshing /about shows About GigTrack and /missing shows Page not found at the original URL with a working Home link. |
| R4 | 2.c: Register Pinia and share a light/dark preference. | Activating a theme button on either page updates the store through an action and immediately changes the visible theme and button label. |
| R5 | 2.c: Keep the preference in memory per app. | Selecting dark on Home, navigating to About and returning retains dark, toggling again restores light and reloading from dark starts in light. |
| R6 | Verify each increment separately. | After each increment a clean web install, Vitest suite, production build and existing API suite pass with only the designated new direct runtime dependency. |

## Out of scope

- Domain views, API integration, authentication, persistence, Firebase, deployment, redesign and roadmap edits.

## Options considered

| Option | Pros | Cons | Decision |
| --- | --- | --- | --- |
| Vue Router HTML5 history | Clean URLs and browser history | Hosting needs SPA fallback | Chosen |
| Hash history | No server fallback needed | Fragment URLs | Rejected |
| Pinia display preference | Observable across routes without domain data | Adds a small UI control | Chosen |
| Shared Vue reactive object | Minimal code | Does not exercise Pinia | Rejected |

Sources: [History modes](https://router.vuejs.org/guide/essentials/history-mode.html), [Vue state management](https://vuejs.org/guide/scaling-up/state-management), [Pinia actions](https://pinia.vuejs.org/core-concepts/actions.html).

## Constraints and assumptions

- npm reported vue-router 5.7.6 and pinia 4.1.1 with Vue peer ranges covering 3.5.48. Use Node 22.12+ within 22.x for web tooling because installed Node is 22.11.0.
- The user confirmed scope v1 after reviewing the proposal and authorized proceeding in advance wherever permitted. The user performs all Git writes.

## Impact

- Low risk, limited to web package files, startup, app shell, router, views, store and tests.
- Estimates count manifests and lockfile as files and exclude generated lockfile lines, following Task 2.a.

## Split and placeholders

1. Task 2.b - Vue Routing (`vue-routing`): about 120 production lines, eight production files, only vue-router added. Commit and verify independently of Pinia.
2. Task 2.c - Pinia Setup (`pinia-setup`): about 80 production lines, five production files, only pinia added. Verify routing regressions and commit separately.

One task branch and artifact set cover both increments. No placeholders planned.

## Follow-ups

- Subsequent roadmap work remains separate.

## Open questions

- None.
