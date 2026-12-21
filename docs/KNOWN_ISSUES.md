# Known issues
Browser checks in Vite development and production preview cover direct links, navigation, missing-page recovery and theme changes. Firebase integration and the full browser flow remain unverified.

## Open

- `KI-vue-foundation-1` (low) — npm warns that `whatwg-encoding@3.1.1`, a transitive development dependency of the web client, is deprecated. Installation and tests succeeded.

## Resolved

- `KI-environment-config-1` (low) — The README and architecture described port 3000 as fixed. [PR #2](https://github.com/Daryaanto/GigTrack/pull/2) documents the default and how to override it.
