---
task: authentication
artifact: review
round: 1
plan_version: 2
reviewed_commit: 0cf80b9
verdict: approved
---

# Code review for authentication, round 1

## Reviewed

The authentication branch was clean at `0cf80b9`. Only the development log followed implementation commit `c12e6a2`. Reviewed scope v1 at `8e5ca83`, plan v2 at `d32d9e4`, approval at `fbd0adf`, the development records, architecture and all six project standards.

- `git diff main...0cf80b9` covered 50 files, +3564 / -83. `git diff --check 8e5ca83 HEAD` passed.
- Windows, Node 22.18.0 and npm 10.9.3 from the existing temporary toolchain. Used npm-cli.js with the Windows command shell selected for this process after the default launcher failed.
- Web production build passed. Built JavaScript had no matches for firebase-admin, the Firestore API hostname, private_key_id or the private key header.
- API default suite passed 56, failed 0 and skipped the opt-in unavailable-emulator test. Web default suite passed 59, failed 0 and skipped mounted integration. No lint script exists.
- No emulator, real browser or cloud runs in this review. Development evidence remains separate from independent Task Testing.

## Increments

| Increment | Commit | Plan step | Notes |
| --- | --- | --- | --- |
| 1 | `ca68c4f` | Environment and lifecycle | Explicit mode, project aliases, inline project configuration and exact loopback checks precede lazy shared Admin use. The offline child checks missing kid separately from audience. Seed and smoke guards remain independent. |
| 2 | `b65f423` | Authentication | Distinct headers reject duplicates. Verified UID and boolean admin alone pass downstream. Tests distinguish challenged 401 from sanitized 503 and check logs. |
| 3 | `d442b89` | Authorization and CLI | Authentication precedes the strict role check. CLI validates the target before lookup and preserves other claims. Serialize updates per UID. Issued tokens retain their original authority until expiry. |
| 4a | `7b436fb` | Firebase dependency | Exact 12.6.0 pin. Manifest +1 and lock +1039 with zero deletions. Compared parsed lock records with the parent. Only the root changed among existing entries, with 85 additions. The approved exception applies to these two files alone. |
| 4b | `61ea8b4` | Browser initialization | Session persistence is selected at initialization and emulator connection precedes use. Reuse checks target consistency. Operators must verify public config ownership. |
| 5 | `98ce404` | Pinia | Observer sequence rejects late claims and session generation invalidates stale tokens. Disposal releases waiters. Failed claim resolution removes admin access. |
| 6a | `156bd36` | Forms | Labelled inputs, confirmation focus, duplicate suppression, password clearing and generic account errors match the plan. |
| 6b | `d4c0e11` | Navigation | Guards wait for initialization, restrict return paths to known protected routes and remove protected views on access loss. |
| 6c | `de4cde7` | Request helper | Fixed destinations, single encoding, same-origin mode and redirect rejection constrain credentials. Session checks cover token acquisition, fetch and parsing. No retry on 401. |
| 7a | `f485e35` | Catalog cutover | All six routes authenticate before decoding IDs. Health stays public. Shared storage and authenticated clients switch together. The fifth production file adds the session message to ReadView within budget. Existing read-ui launcher inherits fixture changes. |
| 7b | `c12e6a2` | Admin verification | Only a successful server response with literal true confirms access. Pending claims hide the view and role loss redirects. The mounted harness exercises refreshed roles. |

## Findings

No actionable findings. All eleven plan steps are represented. The dependency exception and the additional view change in 7a are justified. Relationship checks, deny-all rules and emulator-only seed behavior remain intact.

## Previous findings

First code review round. The plan critique corrections are reflected in the implementation and pending testing procedure.

## Tech debt

No untracked placeholders. TD-authentication-1 and TD-authentication-2 in tech-debt.md cover future API and Vue write restrictions. No findings accepted as debt.

## Decision

Approved for Task Testing in a fresh session after the manual review commit. Verify the code diff excluding work is empty. T1 and T6 through T9 still require independent evidence, including disposable emulator isolation and same-tab reload, logout and Back on dev and preview. Require explicit authorization before any cloud operation. Stop before GitOps and Documentation Updates.
