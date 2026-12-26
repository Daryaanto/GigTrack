---
task: api-validation-crud
artifact: tech-debt
---

# Tech debt: api-validation-crud

| ID | Location | Description | Kind | Removed by | Status |
| --- | --- | --- | --- | --- | --- |
| TODO(TD-api-validation-crud-1) | `api/src/firebase-admin.js` | Cloud mode rejects inherited `FIREBASE_EMULATORS_PATH` even though this variable does not redirect Firebase connections. In the launching shell only, use `Remove-Item Env:FIREBASE_EMULATORS_PATH -ErrorAction SilentlyContinue`. | Existing limitation | A separate configuration fix with regression tests accepting this path and rejecting actual emulator redirects | open |
