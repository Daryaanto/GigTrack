# Vue scaffold evidence

## Why this correction is separate

The assignment requires "Frontend-ul: Vue 3, într-un proiect creat cu create-vue, cu Vue Router și Pinia."
[Task 2.a](../done/vue-foundation/scope.md) treated initialization as an implementation choice and rejected create-vue because sample assets and components would require cleanup.
That decision omitted a required acceptance criterion. Adding Router and Pinia later did not establish generator provenance.

A manual Vite setup or create-vite would retain the same gap. Generating directly in the working tree risks overwriting the application.
An isolated official scaffold costs an extra reconciliation and comparison step, but allows the existing shell, views, tests and API integration to be ported and checked before promotion.
This corrects the present application. It cannot change how the original project began or guarantee that a retrospective correction will be accepted.

## Baseline before migration

Branch: `vue-scaffold-compliance`. HEAD: `967b96873239e8bd44b6d75a1e66970815d1fa1b`.
All 16 paths from `git ls-files -- web` were hashed before migration with PowerShell `Get-FileHash` (SHA-256 of working-tree bytes, including line endings).
The manifest and lockfile were copied to temporary storage. The lockfile uses format 3 and records the complete transitive resolution.

~~~text
D19B4E2A642B774C4855739CC5BD70DD901749A2FA428283170E56316D8648C3  web/index.html
1506A607D457749FDD1EF24B508F7202FA1D71DC2AFB2906E19B739680BAC39F  web/package-lock.json
6CB64D4FFA16F0127127C5FE3082D70CBAA9040A291E23A720C88647CDFD6D32  web/package.json
EA7BCAD9ABBC060B821875CD58AB502B65990F7B591753C4326DBC5642E9D864  web/src/App.vue
E130601DDA907D032C8C5328CDEFAC0D130BB9ED2C5D0503F0A2462CDBC3F76A  web/src/main.js
5D8CAEDD33D6083F4655B58FC1F1AE6C520F40EB86AC5C0E9D6E189D573A1A37  web/src/router.js
FEBC82AA1EFDB139FA64B04BDA5E237B4899130167EE1483E08135AC24F90C04  web/src/stores/theme.js
E4689AA77F27C650939141691E6439C2C700F328090217BD622312AE3980A5F2  web/src/useRead.js
4E9B1144B3FE9E6E119980BBD172B3BF710CB0903BD2E0E0B0C1E05BFAC83688  web/src/views/AboutView.vue
F9320FC7234E39FE976D70B7B61A54AB2BAEECC847EAA4ACD407722E19DDD10C  web/src/views/HomeView.vue
3262EC5F075A3A5898683CE8D016330C05A6BBEE61D1D865AA6FCB65FDAC2E4E  web/src/views/NotFoundView.vue
A793B975790BB559F78F62A156DCFC8F9544A6044AD254036147823C6442A539  web/src/views/ReadView.vue
FAABA99ED73EA92D057F8526E57A345AD5883881FE0E159EA2A0D5D08B49998B  web/test/App.test.js
357AE980910F7AF8DC9C3D24B8AA7316702BD4B1B9BAED422E9698DE30C4DECB  web/test/ReadIntegration.test.js
7D1F47AE2A9B99AF50C53AE957D4426ABF663D4261A8241E2F89F895AF1FD649  web/test/ReadView.test.js
722AD8E5D811D6C9F0D8635F283EC518CEDFBDF9CA7B924E2BEE52DC1D1BBB47  web/vite.config.js
~~~

The private ES module package `gigtrack-web` uses `dev` (vite), `build` (vite build), `preview` (vite preview) and `test` (vitest run).
The manifest and root lock entry specify the following exact versions. Engine ranges come from each resolved package in the lockfile.

| Dependency | Pin and resolution | Node engine |
| --- | --- | --- |
| vue | 3.5.48 | unspecified |
| vue-router | 5.7.6 | unspecified |
| pinia | 4.1.1 | unspecified |
| @vitejs/plugin-vue | 6.1.2 | `^20.19.0 OR >=22.12.0` |
| vite | 8.4.5 | `^20.19.0 OR >=22.12.0` |
| vitest | 5.1.2 | `^22.12.0 OR ^24.0.0 OR >=26.0.0` |
| jsdom | 26.1.0 | `>=18` |

The README specifies Node 22.12.0 or later in 22.x. The installed default 22.11.0 is below this minimum.
Some transitive packages, including ast-walker-scope 0.10.0, already declare a higher minimum of 22.18.0 on Node 22.
The generator separately requires `^22.18.0 OR >=24.12.0`.

### Initial environment checks

The initial API clean install succeeded with existing uuid deprecation warnings and 18 API tests passed.
The first web clean install ran under Node 22.11.0 and failed with EPERM unlinking the Windows Rolldown native binary.
The subsequent web test, build and dependency listing failed against the incomplete install. The first emulator invocation could not locate Java.
These attempts do not establish the application baseline.

### Successful baseline rerun

The standard commands and T1–T6 definitions are in [plan v1](plan.md). After two existing local servers were stopped with permission, the clean install succeeded. The rerun used temporary Node 22.24.0, npm 10.9.0 via an explicit CLI path, OpenJDK 24 and Firebase CLI 14.14.0. Minimum-version baseline checks ran in an isolated copy of the tracked web files.

- T1: Clean web install added 135 packages with the existing whatwg-encoding deprecation warning. The default Vitest run passed 21 tests with one fixture-dependent test skipped. Vite built 35 modules and emitted index.html, CSS and JavaScript.
- T2: 18 API tests passed. A disposable demo-gigtrack Firestore run passed the Admin probe, 21 rules tests, one read API integration test and the separately enabled Vue integration test. Permission-denied logging was expected during denial assertions.
- T3: Headless Edge 159.0.4402.78 exercised actual Vite development and preview servers at 1280 and 375 px. Direct loads and refreshes passed for Home, About, all three lists and all three detail types, unknown paths and /apiary. Keyboard focus, active Home and About links, Back/Forward, dark theme retention, switching back and reload reset passed. The browser captured 96 style observations including width, foreground, background, flex wrapping, navigation height, theme and link count.
- T4: Both proxy modes passed on API ports 3000 and 3100. Health returned JSON, bare /api reached Express 404 and /apiary served HTML. Checks covered empty collections, missing IDs, loading, an aborted request, navigation away from a delayed request, actual list and detail values, an encoded ID, ticket → event → artist links and empty collections after verified fixture cleanup. Only the existing withReadFixtures helper created records.
- T5: All seven top-level resolutions matched the table. On temporary Node 22.12.0, clean installation with npm 10.9.0 warned about transitive engines but completed. The same 21 ordinary tests passed, one opt-in test skipped and the production build passed. Passing those checks does not imply full upstream support for 22.12.0.

## Official generation and reproducibility

Under temporary Node 22.24.0, run the following in each of two empty temporary parents outside the repository, named `pristine` and `repeat`. The directory argument is identical to keep the generated package name stable.

~~~powershell
$npm = 'D:\Apps\Node.js\node_modules\npm\bin\npm-cli.js'
$env:npm_config_yes = 'true'
node $npm create vue@3.20261210.1 -- --router --pinia --vitest --bare gigtrack-web
~~~

Resolved official [create-vue](https://github.com/vuejs/create-vue) version: `3.20261210.1`.
Registry integrity: `sha512-GQ9iY486AFAotNK58/k2Dnh4S/K6nRBKSaAF5tN88KSSBot0NpnFwFyEyK2Kys5whFWHnyJ6wTZ2EeIoOu4O0g==`.

The pinned CLI help exposed the four selected flags. The run was noninteractive with no prompts.
JavaScript was the default. Only Vue Router, Pinia, Vitest and bare mode were selected.
No TypeScript, JSX, E2E, linting, formatting, Vue release candidate or experimental flags were supplied.
Bare mode still emitted a counter store, sample test, favicon, starter app and DevTools dependency.
The CLI suggested installing packages and initializing Git. Neither suggestion was executed in the pristine outputs.

### Generator output

Transcript from the first run with the machine-specific parent path shortened:

~~~text
> npx
> create-vue --router --pinia --vitest --bare gigtrack-web

T  Vue.js - The Progressive JavaScript Framework
|  Released Dec 10, 2026 (UTC)

Scaffolding project in <temp>\pristine\gigtrack-web...
|
—  Done. Now run:

   cd gigtrack-web
   npm install
   npm run dev
~~~

Both independent runs produced these same 15 files with equal raw SHA-256 values before installation or editing, including hidden files. Each path is relative to its temporary parent.

~~~text
AAF850032EBD5BA963AB779A087807F817E1BCB5D49350D2087F12F591CA82EF gigtrack-web\.gitignore
0CE2A61785A312A277E4D3A06145637AEAF5125CA036C4DB95B259A42DA9F241 gigtrack-web\index.html
A694C5FBD658B2BAE25FB085B1678A71B8ECDC30C7ED99DD5D54E4DEBDCDF200 gigtrack-web\jsconfig.json
81C81294B356D8DFFB67AFDE6110FC9D5E23F3F9F301E3826A8837BE444BAEB7 gigtrack-web\package.json
D2B9AC8D2DE39BE4FC9ABB5CB111C1DE307145F80C44ADCDFB2A087D11DDC61F gigtrack-web\README.md
4FD60C54E9A6B350A8087919902A5B480DB05B4EB4864FE800DAA10761DBD5D4 gigtrack-web\vite.config.js
9228BEC0C1A9C5CBC04184E67B13DDAB69D3EA8D202FB20CA4D9E2F984B20C60 gigtrack-web\vitest.config.js
ADB61D71B5AF5AE492E3645F85AFE6B68763065B29DCC4917399705EF7BEBBE1 gigtrack-web\.vscode\extensions.json
2C8A3727B6830AEDC697908AEDABDCCA2815A6EFA54CB66EA05B67CB138C9EA5 gigtrack-web\.vscode\settings.json
DB74AB0B78338C1F778F8398C45F4103C99AEA0E845A3118A7750B4EEAFD3445 gigtrack-web\public\favicon.ico
1284DC43C88928940E48731B86809427CA0ACA952410F1A4418B7F2BD39DA3D9 gigtrack-web\src\App.vue
14DB93EB7D5EB98CB15E73595D0AF03CA78D0B548EC96521894955BB5814689C gigtrack-web\src\main.js
756FCCDF1704F381B282456B65AF866468AB08CD5AB274E2FD39ED8FC06BD7B7 gigtrack-web\src\router\index.js
020DF900053C3934BA667626D2CE87127BE2E71A77AEAF4089F0070A0D4A1AF1 gigtrack-web\src\stores\counter.js
339BAC175189338030C3A59DE2C30BC5CA2AEA680745686F89D9ADBF02B57A62 gigtrack-web\src\__tests__\App.spec.js
~~~

## Migration into the generated tree

A full recursive copy of the pristine project, including hidden files, produced a 15-file candidate in a third temporary parent.
The following reconciliation happened inside that copy before installing dependencies. The original web directory was never bulk-copied over the scaffold.

| Generated path | Disposition in the candidate |
| --- | --- |
| index.html | Kept the generated doctype, element order, viewport, app mount and module entry. Restored English, the data favicon and GigTrack title. |
| package.json | Kept private ESM metadata, project name and dev/build/preview scripts. Removed the placeholder version and generated engine restriction, restored the exact existing pins and non-watch test command, omitted DevTools and Vue Test Utils. The reconciled manifest exactly matches the baseline. |
| src/main.js | Kept createApp, app variable, app.use(createPinia()) and app.mount('#app'). Import App through the generated @ alias and install the existing createAppRouter() per application. |
| vite.config.js | Kept URL helpers, defineConfig, Vue plugin and generated @ → ./src alias. Removed DevTools and added the original validated port and anchored development and preview proxies. |
| jsconfig.json | Retained byte-for-byte, matching the runtime alias. |
| vitest.config.js | Kept mergeConfig, Vite config import, jsdom environment and project root. Removed the E2E-only exclusion and its import to use default discovery. |
| src/App.vue | Replaced the starter component with the original GigTrack shell, navigation and styles. |
| src/router/index.js | Replaced the empty route table with the existing src/router.js factory and its injectable history. |
| src/stores/counter.js | Replaced the example with the existing src/stores/theme.js. |
| src/__tests__/App.spec.js | Removed the sample assertion. Migrated all three existing test files unchanged, avoiding a Vue Test Utils dependency. |
| public/favicon.ico | Omitted the example image because the application uses a data favicon. |
| .gitignore | Omitted in favor of repository-level ignores. |
| README.md | Omitted generic starter instructions to retain the project README. |
| .vscode/extensions.json, .vscode/settings.json | Omitted editor-specific suggestions and preferences. |

The migration copied exactly twelve existing files byte-for-byte: the lockfile, App.vue, router.js, stores/theme.js, useRead.js, four views and three test files.
Together with the reconciled package.json, thirteen paths matched the baseline hashes. These five remaining candidate paths complete the 18-file source inventory before installation:

~~~text
186D7FBA09718B5FF0713A590E316E911239F81606F22C4B37B7C657DC58BB9A  web/vitest.config.js
24091E5C35AEC22C3C8FC425901E780F8E59EB0245B7D1B0CACD4CA99B4153C8  web/vite.config.js
37E3EAD138BBD370ED645987A039F7254B10AA31CE101F2E40D9FC91381A0B16  web/src/main.js
A694C5FBD658B2BAE25FB085B1678A71B8ECDC30C7ED99DD5D54E4DEBDCDF200  web/jsconfig.json
C056F3DE86E6141836A16C15F4EC900756DC771242B1E54505F2B426E952092A  web/index.html
~~~

Git may normalize LF and CRLF on checkout. For independent reproduction compare raw bytes on matching platforms or explicitly normalize text line endings before comparing both sides.

### Increment budget before promotion

Git numstat ignoring CR at EOL measured index.html +2/-2, src/main.js +8/-2 and vite.config.js +7/-0.
The new jsconfig.json and vitest.config.js add 8 and 13 lines respectively.
Total: 38 additions and 4 deletions across five production paths, including all retained generated changes and migrated edits.
No runtime or development dependencies changed. Unchanged copies, discarded temporary starter files and workflow evidence do not change production lines or file counts.

## Promotion and regression results

The candidate passed its own clean install, 21 ordinary Vitest tests (one opt-in skip) and production build before promotion.
Only the five paths above were copied into web/. All 18 nonignored web paths matched the candidate inventory byte-for-byte after promotion.
The generated source alias is exercised by the main entry import in both Vite modes and the production build.
The standalone Vitest configuration merges the Vite config and discovered all three existing suites.

| Check | Baseline | Promoted application |
| --- | --- | --- |
| Clean web install and dependency listing | 135 packages, seven direct pins | Same |
| Default Vitest | 21 passed, one opt-in skipped | Same |
| API tests | 18 passed | 18 passed |
| Admin, rules, read API and opt-in Vue integration | Probe passed, 21 + 1 + 1 tests passed | Same |
| Production build | 35 modules, CSS index-O--slnG3.css, JS index-BDJh_GWu.js | 35 modules, same CSS, JS index-D5AMv5JY.js |
| Node 22.12.0 clean install, ordinary tests and build | Passed with engine warnings | Same |
| Browser T3 and T4 | Both modes and widths, both proxy targets, verified cleanup | Same, all 96 style observations identical |

The temporary Playwright harness used Edge with the actual Vite server and preview APIs plus the Express app on loopback.
It held the existing fixture callback open during browser checks. Both runs ended with empty collections, successful emulator shutdown and no uncaught page exceptions.
The style JSON from each run had SHA-256 `6B93B838BC041B34C269A7CFF8853DA67F36B7B81D4D3AD1C753E2E5EC025A74`.
Each observed viewport had matching document width, five navigation links, wrap enabled and an 18 px navigation height.
Light colors were #172033 on #ffffff and dark colors were #f1f5f9 on #172033. The harness compared computed properties. It did not compare individual pixels.

The working tree and main-branch diff showed no changes to the backend, rules, archives, roadmap, existing tests or package files.
`git diff --check main` passed. A path and pattern scan of tracked and nonignored untracked content found only the two existing example environment files and no matching private key, credential or token signatures.
This targeted scan covered the current files only.
No lint script exists. The independent review, independent test phase and human verification remain separate from these development checks.
