# MIGRATION STATUS

## Latest Stage

### IPv6 IPAM pilot (v0.50.0, 2026-12-27)

IPv6 networks and manually entered IPv6 addresses. Spec, contracts and evidence:
`specs/001-ipv6-ipam-pilot/`. Migration `Network.address_family` (default 4) plus
uniqueness triggers for IPv6; existing rows are not rewritten. Parsing lives in
`server/utils/ipv6.ts`; `address_family` is set by the server and never accepted
from clients. Everything outside the manual routes refuses IPv6 (ranges, free
addresses, utilization, undo, entity import, archive recovery, JSON migration).
Backups with IPv6 use `sqlite-v2`, which older builds reject. Rollback: restore a
copy made before the upgrade; never start an old build on migrated data.

### Subnet address map and next free IP (v0.49.0, 2026-12-27)

`NetworkAddressMap.vue` renders one /24 block at a time from the pure helpers in
`app/utils/addressMap.ts`; the list stays the default view. Subnets of /16 and
larger have no map. One shared tooltip serves all tiles. The add panel suggests
the next free address: static ranges first, then outside all ranges. The
`free-ips` endpoint now skips the gateway, but still skips every range type,
including static, so it can answer differently from the add panel. No database
change.

### Nuxt 4.7, Vitest 5 and Mermaid 12 (v0.48.2, 2026-12-22)

Replaces Dependabot PRs #365, #380 and #381. Nuxt 4.7 no longer fetches its app
manifest shortly after hydration, so two e2e specs now wait for network idle.
Nitro 2.14 no longer auto-imports `server/types/*.d.ts`, so `nuxt.config.ts`
lists the better-sqlite3 declaration for the typecheck. The build now fails when web fonts cannot be downloaded.
vitepress-plugin-mermaid still declares Mermaid 10/11 as its peer; the four
diagrams were checked in a browser. better-sqlite3 stays on 12, as required by
the Prisma adapter. No API or database change.

### Node.js security update (v0.48.1, 2026-12-22)

Node.js 26.13.0 -> 26.15.1 in both Dockerfiles (tag, digest and version check),
all workflows, the docs and the infrastructure spec. Replaces Dependabot PR #375,
which changed only the `FROM` lines of the app Dockerfile and so failed the
version check. 26.15.0 is the security release. No dependency, API or database
change.

### Dashboard redesign (v0.48.0, 2026-12-22)

Order: shortcuts, warnings, KPI tiles, port usage per switch next to IP
utilization, recent activity. `ActivityEntry.site_id` (nullable, no foreign key)
is set by `activityRepository.log`; delete handlers pass it because the object is
gone by then. The migration backfills existing objects, and restore runs the same
statements for older backups. `DismissedWarning` stores hidden warnings per user;
`GET /api/dashboard/stats` removes rows whose problem no longer exists, so a
problem solved and recreated between two dashboard loads stays hidden. Viewers may
PUT/DELETE their own dismissals; API tokens may not. `favorites` left the stats
payload in favour of `is_favorite` on `switchPorts` and `networkUtilization`.

### Bundled icons, port ring and release-age rule (v0.47.6, 2026-12-22)

The heroicons and lucide collections are installed and bundled like tabler, so
the app no longer needs `api.iconify.design` at runtime; a unit test checks that
every used icon exists locally. The dashboard port ring omits empty segments.
`minimumReleaseAge` moved from `.npmrc` to `pnpm-workspace.yaml`, where pnpm 11
reads it, and the expired Playwright 1.65.0 exception was removed. Dependabot
npm updates use a matching seven-day cooldown. No API or database change.

### Dependency refresh (v0.47.5, 2026-12-22)

Consolidates Dependabot PRs #344, #345, #353, #359, #364, #367, #373, #376 and
#377. marked 18.4.1, Tabler icons 1.2.51, Playwright 1.66.0 and vue-tsc 3.4.1 are
the newest versions meeting the seven-day release-age rule; the slightly newer
versions proposed by Dependabot did not. MCP SDK 1.32.3 (#374) was left out for
the same reason. pnpm 11.28.10 does not apply `minimum-release-age` from
`.npmrc`, so the lockfile was resolved and verified with
`--config.minimumReleaseAge=10080`. better-sqlite3 12, Vitest 4, Mermaid 11,
Nuxt 4.6.4 and Node 26.13.0 are unchanged. No schema or application code change.

Verified locally on Node 26.13.0: lint, typecheck, 1413 unit tests (1 skipped),
MCP checks (55 tests, build, pack smoke), docs build, production build and a
health check on a fresh database. E2E and Docker builds are left to PR CI.

### Bounded export snapshots and Compose digests (v0.47.4, 2026-11-18)

Backup, inventory and entity export use private SQLite online snapshots,
bounded pages and streamed encoding. The Docker quickstart uses a verified
digest, and each release publishes a Compose file for its own image digest.


### Security audit hardening (v0.47.3, 2026-11-18)

The release candidate combines atomic first-admin setup, canonical and login-safe
restores, OIDC revision checks, and MCP site filter fixes. It also adds bounded
OIDC discovery, request and response limits, browser Origin validation, password
attempt throttling, API-token response protection, consistent site selectors,
and spreadsheet-safe CSV prefixes. See the release changelog for user-facing
details. Production validation must verify the versioned image, SQLite recovery
and role access through the configured TLS proxy.

Integration 0.47.2 (2026-11-11, branch `fix/dashboard-follow-ups`; VALIDATED, PR pending CI): `origin/main` 16d49b6 (released v0.47.1, dependency consolidation #342) was merged into the branch; the dashboard follow-ups and unified E2E harness ship as 0.47.2 because 0.47.1 is already released. Fresh validation on the merged base with isolated Node 26.13.0 / pnpm 11.28.10 (official tarball, SHA-256 checked): unit 1404, typecheck, lint, docs build and the E2E runner self-check passed; MCP typecheck, 52 tests, build and pack smoke passed; the full central E2E run passed 357/357 (0 skipped, 0 failed, 0 flaky, Chromium only); the no-cache Docker build (image sha256:75b648bf…e88bc) reported version 0.47.2, database_ok true, healthy, 17 migrations, quick_check ok, foreign_key_check 0, and a fixture admin token survived a restart; a nuxt dev smoke on a fresh scratch DB reported health ok/database_ok true and anonymous /api/sites 401 (`pnpm exec` shows version 0.0.0 because npm_package_version is only set by `pnpm dev`). Integration fixes: the credential-ignore test now asserts the run-specific private E2E auth contract; the setup-wizard Playwright project depends on `auth`; the persona login waits for `isHydrating === false` before filling. Not tested: Safari/real devices, a real identity provider, a security audit (separate chat), production deployment.

Dependency refresh (2026-11-10, DONE locally; implementation commit 2519866; upstream delivery tracked by the consolidated PR, no merge): App, Docs and MCP dependencies were updated for release 0.47.1, covering Dependabot PRs #279, #316, #318, #323, #327, #328, #335, #336, #339, #340 and #341. Nuxt 4.6.4, Nuxt UI 4.12.0, Tailwind 4.3.4, Prisma CLI/client/SQLite adapter 7.10.1, marked 18.1.3, nanoid 6.0.2, v-network-graph 0.10.2, OpenID client 6.8.9, MCP SDK 1.32.2, MCP Zod 4.6.7, Mermaid 11.17.2 and development tools were updated. TypeScript 6, Vitest 4, better-sqlite3 12 and Mermaid 11 remain on the approved major lines. All workspace dependency pins are exact. pnpm is 11.28.10; the seven-day npm release-age restriction remains, with exact-version exceptions only for @playwright/test, playwright and playwright-core 1.65.0. Tiptap's transitive packages were aligned within version 3. App/MCP Docker stages and CI use Node 26.13.0; the Alpine image is pinned to multi-platform digest sha256:8996bb5821d62a8fd9bb27c1cb07462f3fdce6e47d640c6a881ead0b064ce216. Docker installs the manifest-pinned pnpm through npm because Node 26 no longer bundles Corepack. GitHub Actions use exact stable release tags meeting the age rule; the pinned publishing npm remains 11.21.1 (already current under that rule).

Compatibility changes: the layout-template editor now checks nullable form state inside deferred component slots for vue-tsc 3.3.14. Temporary SQLite test templates are created before Prisma migrations, fixing the preexisting macOS schema-engine failure on a nonexistent file. pnpm 11 validates all lockfile importers, so the MCP Docker builder supplies all workspace manifests, installs without lifecycle scripts, then deploys only the MCP production closure; the runtime was checked to exclude Nuxt, Prisma and better-sqlite3. No application database schema or migration changed. Runtime/setup docs and EN/DE release notes were updated.

Verification (own disposable environments only; logs/artifacts in /tmp/ezswm-deps-0471): a clean Node 26.13.0 Alpine install with pnpm 11.28.10 passed frozen-lockfile installation and SHA-256 immutability checks. App unit tests passed 1403/1404, with only the Docker-context test skipped because the validation container has no Docker daemon; that test passed on the host. Linux App lint, typecheck and build, Docs build, MCP version check/typecheck/build/pack smoke and all 52 MCP tests passed. Host baseline lint/typecheck passed; baseline unit setup failed on a nonexistent SQLite file. After the fixture fix and rebuilding the native SQLite module for Node 26, 1399 host unit tests passed; five existing GHCR shell cases require Bash >=4 and fail under macOS Bash 3.2, while all five pass under Linux Bash. Existing Docs DocSearch 3/React 19 peer warnings remain from the baseline lockfile; no peer rules were disabled. Informational bundle-size/build-timing warnings remain.

Both final App Compose and MCP no-cache Docker builds passed. App image sha256:ae6d859442a97c46f0c7e2e3bd4b271de09693bff53e8e0813c227c896a59683 was started through compose.dev.yaml plus a temporary isolation override (own name/network, loopback port 50731, fresh /tmp data, no project env file). It is healthy, reports 0.47.1/database_ok true, has 17 completed migrations, SQLite quick_check ok and no foreign-key violations. Synthetic site/switch data and a fresh login survived a container restart. Own pnpm dev on loopback 50732 with a separate temporary SQLite database also reported database_ok true. The final production image passed the CI Chromium smoke selection: 36 passed, one LAG-specific public-view case skipped without its required fixture. Additional real-browser checks passed in EN/DE x dark/light for custom topology nodes, selection/detail panel, pan, zoom, fit, PNG download and layout-template edit/save, with no console/hydration errors; screenshots and PNGs were inspected. An earlier legacy template CRUD spec hardcoded localhost:3000 and could not use the isolated test port; the additional edit/save scenario covered template behavior instead. The MCP runtime completed an authenticated real SDK HTTP handshake, tool discovery and list_sites against the disposable App; unauthenticated requests returned 401. No real data or deployed service was used. Native Safari/iPhone and amd64 runtime were not checked (local Docker is arm64); upstream CI remains the amd64 gate. Next: push the fork branch, open the consolidated upstream PR and verify its current-head CI; leave it open for review.
Unified E2E setup FINAL (2026-11-10): FULL E2E GREEN (native Chromium, uncommitted on `fix/dashboard-follow-ups`, v0.47.1; no commit/push/deploy). One central run (`node scripts/e2e.mjs`, no reporter override) built current source once, used two fresh owned SQLite databases and ran all 357 tests serially, retries 0: 357 expected, 0 unexpected, 0 skipped, 0 flaky, 0 top-level errors, exit 0, 724.2 s (12.1 min). Evidence: `/tmp/opencode/ezswm-e2e-20261110221959-69469feb/artifacts/report.json` (start 2026-11-10T22:21:41Z), log `/tmp/opencode/e2e-final-palette-20261110.log`. Source hashes (tests/e2e/*.ts, scripts/e2e.mjs, playwright.config.ts, `.gitignore`, `.ignore`) identical before/after (`/tmp/opencode/e2e-final-palette-20261110.{before,after}.sha256`); lock removed, auth directory empty. Final fixes were test-only: readiness waits (`isHydrating === false`) after hard navigation in the three OIDC specs (`oidc`, `oidcReviewCheck`, `oidcPalette`), poll scope, and single-frame animation geometry; no product CSS change. This supersedes the failed/partial full runs below (kept as history). Limits: Chromium only, not Safari/real device/external OIDC IdP; no fresh unit/Docker checks were run after the test-only edits (earlier results stand for their snapshot). The global `security-audit` skill is installed (upstream commit c1c8a8c1471069fb0e188eeaff69b8e8db6564a8) but NO audit has been started; it is deferred to a separate chat at the user's request and is not active work here. Remaining: user approval for commit/push/release.

Unified E2E setup (2026-11-09, SUPERSEDED by the 2026-11-10 final green run above): IMPLEMENTED LOCALLY; full suite FAILED then. One central run (`node scripts/e2e.mjs`, after pnpm aborted before startup) built current source, migrated two fresh owned SQLite databases and ran all 357 tests serially with no retries. Playwright report: 210 passed, 22 failed, 125 skipped, 0 flaky; test duration 652.4 seconds. Evidence: `/tmp/opencode/ezswm-e2e-20261109193611-a1f3b933/artifacts/report.json`. Failures: logo 2, CRUD switches 1, edit behavior 1, login theme 1, OIDC 1, settings cards 10, typography 5, users 1. Skips: logo 26, OIDC 97, edit behavior 2; report provides no explicit skip reasons, so these must not be counted as verified coverage (serial failure propagation requires investigation). No top-level runner errors. Runner terminated; auth directory and runner lock removed. Starter self-check, focused E2E lint and touched-spec type checks passed before this run. No test reruns, commit, push or deployment. Previous E2E records below are historical; this result does not establish that the full suite is green.

Dashboard follow-ups 0.47.1 FULL E2E (2026-11-05): FAILED / INCOMPLETE; the "all required checks passed" claim in the entry below no longer holds for E2E. Run 1: `playwright test` with the default config (projects `setup` + `chromium`, 1 retry-free pass, 4 default workers, no focus/grep) against the verified image `ezswm:verify-0471-int` (fresh DB, own random JWT, inside the container's network namespace so localhost:3000 was the isolated app; host port 3000 was occupied by an unrelated service and was never touched), 4.1 min: 354 tests = 203 passed, 71 failed, 80 skipped, 0 flaky. Evidence: `/tmp/opencode/int047/full-e2e/{run.log,report.json,test-results-run1}`. Root-cause classes: (a) 48 failures are environment mismatch, not app defects: `logo.spec` (28), `qsfp40g` (8), `oidcPalette` (8), `oidcReviewCheck` (4) hard-require baseURL `http://127.0.0.1:3105` (logo setup also `:3106`), but the default config uses `localhost:3000`; they are not in CI's smoke list. A targeted run with a sandbox-only config copy (baseURL 3105) of qsfp40g + oidcReviewCheck gave 11 passed / 2 failed (`full-e2e/run3.log`), so the guard cause is confirmed; the 2 remaining failures (a 30 s timeout and a missing "Provider check" heading) were the first test of each file and were not root-caused. `logo.spec` setup tests need a separate owned dev server on 3106 and were not run. (b) 2 failures are stale test selectors independent of this change: `crud-switches` "switch detail shows info" (switch cards now use an overlay "Open switch details: …" link, the test expects a link wrapping the name text) and `edit-behavior` "edit button navigates" (layout-template detail now has icon-only buttons, no "Edit" link); both pages are untouched by the 0.47.1 diff. (c) 21 failures in `settingsCards` (10), `typography` (3), `users` (1), `oidc` (5), `loginTheme` (1), `public-switch-view` (1) look like language/state interference (English vs. German headings like "Settings"/"Einstellungen", "Sites"/"Standorte") from parallel tests sharing one admin account, plus class-name selector drift and timing; a 1-worker run 2 of 8 files (`run2.log`, 260 listed tests, partial: 90 passed / 6-7 failed / 164 skipped, 138 not run after the interrupt) still failed crud-switches, edit-behavior and a few oidc/loginTheme tests (different loginTheme tests than in run 1, so timing-flaky), so not all of (c) is parallelism. Skips: 28+28+5 tests need `OIDC_E2E_SHOTS_DIR`, 9+1+5 need `OIDC_E2E_REAL_BRANDING`, 2 edit-behavior and 1 LAG test skip on state. No app regression was proven, and none was baseline-compared on `origin/main` (not run); the changed dashboard tests (`dashboard-readability`, 2) passed in run 1. CI runs only a 10-spec smoke list (settings, keyboard-shortcuts, subnet-calculator, route-smoke, public-switch-view, saved-edit-guard, start-site, device-types, switch-management-links, api-tokens) after `pnpm build` on a fresh DB at port 3000 as the intended setup; the full directory is not CI-intended. Unit/typecheck/lint/build/docs/Docker checks below remain valid. Own containers, forwarder and processes cleaned up; image and logs kept. Chromium only; no Safari/iPhone claim.

Dashboard follow-ups 0.47.1 (2026-11-05, branch `fix/dashboard-follow-ups` from `origin/main` 3a38e108; 0.47.0 / PR #337 merged and deployed to production 2026-11-04; user approved error retry, warning links and favorite existing metadata; no commit/push/deploy): TECHNICALLY VERIFIED in an isolated sanitized snapshot (`/tmp/opencode/int047`, `git archive HEAD` + the 11 task files, host Node 22.23.2; logs in `logs/`). Source hashes frozen: page `c7c32e2d…95c8`, e2e test `a6b5c655…dfa7`, en.json `1704bfb5…e10c`, de.json `b8bf3933…ca4b`. Results: unit 96 files / 1404 tests passed (includes `securityIgnore.test.ts`; run via `vitest run` with the pnpm deps check disabled), `nuxt typecheck` exit 0, `eslint --max-warnings=0` exit 0, `nuxt build` exit 0, docs build (vitepress) exit 0. No-cache Docker build of a separate sanitized context (Node 24.22.1 image) produced `ezswm:verify-0471-int` `sha256:64193b4a…1491a` (the build log ends at the export step after a tool abort; the tagged image exists). Own runtime (port 50693, fresh DB, random JWT): healthy, `/api/health` version 0.47.1 `database_ok: true`, UID 1000, 17 migrations applied/none pending, SQLite quick_check ok, foreign-key check empty, DB file persisted across a container restart (no data fixture written). Dev smoke (own port, fresh DB): health ok, `database_ok: true`; the dev version showed 0.0.0 only because nuxt was started directly, not via pnpm. Browser: the designer's focused native Chromium results (10 passed: populated + enhanced nav, EN dark 1280, DE light 1280, EN light 390, DE dark 390, EN light 320, DE dark 320, contrast 4.5+, no overflow, long favorite + IP, missing IP, high-usage/orphan links, error retry EN/DE 1280/390 dark) are reused from the byte-identical source at version 0.47.0; the version bump does not affect behavior, so no rerun. NOT run: full E2E suite; real Safari/iPhone; OIDC. Own containers/network/dev process removed; images and logs kept. Not implemented: site-scoped recent activity. Uncommitted; no commit/push/deploy.

Docs/screenshot update (2026-11-04, DONE locally; commit/push into existing PR #337 user-approved, no merge): the user accepted the current dashboard and stack alignment on the test domain (live image `42821f1f…`). The EN/DE user guides now describe the accepted source order (KPI cards, then favorites, then port status beside IP utilization on desktop; warnings beside recent activity on desktop; activity global; stack M1/M2 inside frames, button only when members are hidden) and the old "button for every stack" wording was removed. `screenshot-dashboard-synthetic-current.png` (1920×1200) and `screenshot-switches-synthetic-current.png` (1440×900) were recaptured by the designer from the verified image `42821f1f…` in an own isolated synthetic container (English dark, native icons/fonts, no mocks, no error toasts; notes in `/tmp/opencode/docs-dashboard-stack-current/NOTES.md`); the parent viewed both. Sites/Templates screenshots remain older mocked-icon captures and the freshness note says so. No source change, so the earlier app validation (1404 unit tests, typecheck, lint, build, no-cache Docker, focused Chromium EN dark / DE light) is reused, not re-run. Version stays 0.47.0 (unreleased).

Stack alignment follow-up (2026-11-04, user-approved 15-minute exception; LOCAL source, deployed to the test domain (see Deployment record in this paragraph); uncommitted, part of the unreleased 0.47.0, so no version bump and no second release entry): the designer's current source puts the member label (M1/M2) inside each frame, places the further-member line and the expand button ABOVE the frames, shows the button only when ports are left out (`splitStackPreview` now returns `expandable`; a fully visible two-member stack has no button, three/four-member stacks keep expand/collapse, an unmapped stack still toggles), and leaves singles unchanged. The designer's final source is frozen (component SHA-256 `288d5fc893b56622a0a9e4bc83c990dc692ec2d4f5dcd507dedd1fd3a1241060`, `tests/e2e/port-miniatures.spec.ts` `0dbdff7d679248b3411116811b149fc70fe20eabb9e4bfda356b11e02ce9e2eb`); the integration snapshot below was re-hashed against the root and matches this final source (all 12 frozen files identical). Designer-reported focused results (not re-run by the integration owner; test artifacts in `/tmp/opencode/stack-sym`): 17 `portMiniature` unit tests and focused ESLint passed; Chromium EN dark and DE light each passed 3/3 with no overflow or errors at 320/390 px; the designer viewed the 1280 px grid/expanded states and the phone alignment. Not checked: EN light, DE dark, real iPhone/Safari. The parent's source review is still pending. Integration validation (isolated snapshot `/tmp/opencode/stack-align-final`, `git archive HEAD` + 14 changed tracked files, user `.gitignore`/`.ignore`, secrets, real data and generated files excluded; existing `node_modules` via symlink with `npm_config_verify_deps_before_run=false`, no install; throwaway `git init` for the test run so `securityIgnore` ran normally, removed afterwards; host Node 22.23.2, pinned Node 24.22.1 container authoritative; logs in `logs/`): `nuxt typecheck` exit 0, `eslint . --max-warnings=0` exit 0, `nuxt build` exit 0 (1m33), full unit run 96 files / 1404 of 1404 passed (the earlier 1402/1403 snapshot artifact did not recur), no-cache `compose.dev.yaml` build passed once, image `ezswm:verify-0470-stack-align`, `sha256:42821f1fb5cdc2b074a5c5b6547bd58ac1583655fd7b6212befe45fca779e50a`. Own container `ezswm-stackalign-0470` (127.0.0.1:50693, fresh bind-mounted throwaway DB, `--env-file /dev/null`, throwaway JWT secret): healthy, uid 1000, Node v24.22.1, `/api/health` 0.47.0 / `database_ok: true`, 17 migrations finished / 0 rolled back, SQLite `quick_check` ok, foreign-key check empty, throwaway admin and site survived a restart and fresh login, anonymous `/api/sites` 401. Own `nuxt dev` (50694, fresh DB) health `database_ok: true` (version `0.0.0` because it was started with `node`). The 12 frozen source/docs/test files kept identical SHA-256 before the snapshot, after every step and at the end (`hash-root-before.txt`), and were re-confirmed equal to the designer's final frozen source after the designer's freeze. The earlier Volar warning was not re-examined. Cleaned up: only the own container/network, dev server and credentials; image and logs remain. Real data was never used; no deployment, Git operation, live 3101/3114 or other port was touched. Deployment record: DEPLOYED 2026-11-04 to https://ezswm-test.saar-lan.de (user-approved, container `ezswm-oidc-test` now image `sha256:42821f1f…e50a`, previous `56cfc019…` retained as stopped `ezswm-oidc-test-rollback-0470-before-stack-align`; pre-deploy full data backup with matching file hashes in `/tmp/opencode/deploy-0470-stack-align/data-backup`; recreated with identical env/user/mounts/network/ports/health/restart/entrypoint/cmd/labels, compared programmatically). Post-deploy: healthy, uid 1000, local and public `/api/health` 0.47.0 / `database_ok: true`, anonymous `/api/sites` 401, 17 migrations none pending, SQLite `quick_check` ok and foreign-key check empty on a consistent copy, no table count deltas versus the backup. Not checked: browser/auth flows on the live site, real iPhone/Safari; the earlier transient OidcLoginTxn 2→0 cause remains unproven. Remaining: user acceptance; real iPhone/Safari is not verified.

Stack miniature test-domain deployment (2026-11-04, explicitly user-approved via "Jetzt bereitstellen", no rebuild, no commit/push): `ezswm-oidc-test` (127.0.0.1:3101, `https://ezswm-test.saar-lan.de`) now runs the exact verified image `ezswm:verify-0470-stack-final`, `sha256:56cfc019da55c54a7e38816d01ad5a3c6945d8431a04fb30279be0cdb17f2232` (0.47.0), replacing `0373a069…c4d2`. Before any change the live container was re-inspected (image `0373a069…`, healthy, bind `/tmp/opencode/ezswm-oidc-test/data:/app/data`, network `ezswm-oidc-test_default`, 127.0.0.1:3101, uid 1000:1000, restart `no`, json-file 10m×3). The old app was stopped gracefully (exit 0); the whole data directory (7 files incl. `backups/`, no WAL left after the clean stop) was copied afterwards to `/tmp/opencode/deploy-0470-stack/data-backup` (private 0700; file hashes match `hash-src.txt`/`hash-bak.txt`); a scratch copy passed SQLite `quick_check` ok / foreign-key check empty, 17 migrations (17 finished, 0 rolled back). The old container was kept stopped as `ezswm-oidc-test-rollback-0470-before-stack` (earlier rollback containers untouched). The new container (id `2c848504f932…`) was created through the Docker Engine API from the old container's private full inspect (`full-inspect.json`, 0600) with only the image changed; env values, user, workdir, entrypoint, cmd, healthcheck, labels, bind, port, restart policy, log config and network were compared programmatically and are identical (`Config.Image` now shows the tag instead of the old image ID). Checks: Docker `healthy`, uid 1000, Node v24.22.1, `.version` 0.47.0; startup log "17 migrations found… No pending migrations"; local and public HTTPS (Mozilla user agent) `/api/health` 200 / version 0.47.0 / `database_ok: true`; anonymous `/api/sites` 401 locally and publicly. A read-only check of a post-deploy copy of the DB (taken after one extra short stop/start of the new container that I made only to get a consistent copy; restart count 0, healthy again) shows quick_check ok, foreign-key empty, 17/17/0 migrations and all 23 table row counts identical to the backup except `OidcLoginTxn` 2→0 (expected startup cleanup of login transactions; expiry not examined). No login, fixtures, settings, password or OIDC change; tunnel, 3114, 50675, 50676 and other containers untouched. Rollback: `docker stop ezswm-oidc-test && docker rename ezswm-oidc-test ezswm-oidc-test-failed-0470-stack && docker rename ezswm-oidc-test-rollback-0470-before-stack ezswm-oidc-test && docker start ezswm-oidc-test` (schema unchanged); restoring `data-backup` would overwrite later writes and needs separate approval. Technical caveats of the stack change stand: the unit run was 1402/1403 (the `securityIgnore` failure was a snapshot-without-`.git` artifact, 4/4 on isolated rerun), real iPhone/Safari and user acceptance are not verified, and the redesign plus stack change remain uncommitted on `feat/dashboard-redesign`.

Stack miniature visual correction (2026-11-04, uncommitted on `feat/dashboard-redesign`, part of the still-unreleased 0.47.0; no version bump because `v0.47.0` is not tagged): TECHNICALLY COMPLETE; user acceptance PENDING. `app/components/switch/SwitchPortMiniature.vue` and `app/utils/portMiniature.ts` (new `splitStackPreview`, `STACK_PREVIEW_MEMBERS = 2`) render collapsed stack cards with the first two members (M1/M2) using the same port squares as single switches; the redundant per-member wrappers and port counts were removed. Stacks with more than two members show a localized further-member line (`switches.miniature.moreMembers`, e.g. +1 M3, +2 M3–M4; `memberShort` added, `portCount` removed in EN/DE); aria labels cover every member; expanding still shows all frontplates; footer unchanged. Singles are unaffected; a stack without a matching template keeps the previous no-preview fallback.

Final validation (2026-11-04, isolated from the root `.nuxt`; logs in `/tmp/opencode/stack-final/logs/`): the leftover dev server on 3215 was conclusively a stack-test artifact (its command line pointed only at `/tmp/opencode/stack-e2e`) and was stopped; the production containers/ports 3101/3114/50675/50676 and all existing DBs were not touched. A snapshot of `git archive HEAD` plus the 14 changed tracked files (user `.gitignore`/`.ignore`, `.env`, auth, tokens, real data excluded) ran with the existing installed `node_modules` (no install), `pnpm` dependency verification disabled via `npm_config_verify_deps_before_run=false` (an earlier vitest start without it aborted a pnpm modules-dir removal on the symlinked `node_modules`, nothing was removed), no `.env`, no `DATABASE_URL`/`JWT_SECRET` from the repo. Host Node 22.23.2; the pinned Node 24.22.1 container is authoritative. Results: `nuxt typecheck` exit 0 (one Volar `vue-router/volar/sfc-route-blocks` plugin-path warning, no type errors); `eslint . --max-warnings=0` exit 0; `nuxt build` exit 0 (1m36); unit run 96 files / 1403 tests: 1402 passed, 1 failed — `tests/securityIgnore.test.ts` needs `git ls-files` and failed only because the snapshot has no `.git`; it passed 4/4 when rerun alone with an empty throwaway `git init` in the snapshot, so this is NOT one clean full 1403-pass run (the full run also overlapped the Docker build). No-cache `compose.dev.yaml` build with a private override (own project `stackfinal0470`, `--env-file /dev/null`, throwaway `JWT_SECRET`): passed, image `ezswm:verify-0470-stack-final`, `sha256:56cfc019da55c54a7e38816d01ad5a3c6945d8431a04fb30279be0cdb17f2232` (Docker context without `node_modules`). Own container `ezswm-stackfinal-0470` on 127.0.0.1:50691, private bind-mounted fresh data: Docker health `healthy`, uid 1000, Node v24.22.1, `/api/health` 0.47.0 / `database_ok: true`; 17 migrations found, 17 finished / 0 rolled back; SQLite `quick_check` ok, foreign-key check empty; throwaway admin and site survived a container restart and a fresh login; anonymous `/api/sites` 401. Own `nuxt dev` on 127.0.0.1:50692 with a fresh DB (migrations applied first): `/api/health` `database_ok: true` (version shows `0.0.0` because it was started via `node`, not `pnpm`). Cleanup: only own container, network, dev process and cookie/password files were removed; the image and logs remain. The frozen task files (12 files: source, i18n, both changelogs, both user guides, unit and e2e specs) kept identical SHA-256 before the snapshot, after validation and in the snapshot; this status file and `TODO.md` were edited afterwards. Focused evidence reused from the designer (not rerun here): 16 `tests/portMiniature.test.ts` tests, focused eslint, locale parse, and Chromium `tests/e2e/port-miniatures.spec.ts` EN dark / DE light before the final wording and EN light / DE dark after it at 320/390/1280 px (artifacts `/tmp/opencode/stack-finish`; the parent reviewed the 320 px DE dark screenshot and the source diff); the 1398-test baseline above is older. No browser matrix was rerun on the final image. Not verified: real iPhone/Safari, user acceptance; the known unrelated dashboard fetch error is untouched. No commit, push, version bump or deployment.

Independent deployment verification (2026-11-02): the parent confirmed that `ezswm-oidc-test` runs image `sha256:0373a06951fc36985c2d32bbd060f20455535729c3aaa8427aafb5d61506c4d2` with Docker health `healthy`. A separate no-cache public HTTPS request returned HTTP 200, version 0.47.0 and `database_ok: true`. Manual user acceptance remains pending; no redesign commit or push was performed.

Dashboard redesign test-domain deployment (2026-11-02, explicitly user-approved, no rebuild): `ezswm-oidc-test` (127.0.0.1:3101, `https://ezswm-test.saar-lan.de`) now runs the exact image `ezswm:verify-0470-dashboard-redesign-final`, `sha256:0373a06951fc36985c2d32bbd060f20455535729c3aaa8427aafb5d61506c4d2`, replacing `8a3d96bc…`. Old app stopped gracefully (exit 0); fresh full data-directory backup (private 0700, 7 files, hashes match, SQLite quick_check ok, foreign_key_check empty); old container kept stopped as `ezswm-oidc-test-rollback-0470-before-redesign`, older rollbacks untouched. Recreated with identical configuration (env value hashes, user 1000:1000, port, mount, network, restart policy `no`, log, healthcheck, labels, entrypoint, workdir; only the image differs). Checks: healthy, uid 1000, Node v24.22.1, `/api/health` 0.47.0 / database_ok locally and publicly (HTTPS, Mozilla user agent), anonymous `/api/sites` 401 locally and publicly; 17 migrations found, none pending, 17 applied / 0 unfinished in `_prisma_migrations` (queried today); SQLite quick_check ok, foreign_key_check empty; all 23 table row counts identical to the backup (no deltas). No public login, fixtures or settings changes. Rollback: stop `ezswm-oidc-test`, rename it aside, rename `ezswm-oidc-test-rollback-0470-before-redesign` back and start it (schema unchanged); a backup restore needs separate explicit approval. Manual user acceptance, real Safari/iPhone and OIDC login are still not verified; the redesign remains uncommitted on `feat/dashboard-redesign`.

Dashboard redesign final verification (2026-11-02, uncommitted on `feat/dashboard-redesign`, baseline `a5e9d8c5`): implementation and automated verification DONE; manual acceptance PENDING (deployed to the test domain, see above). Final candidate: root `pnpm test` 96 files / 1398 tests, `pnpm typecheck` and `pnpm build` passed (host Node 22.23.2); no-cache Docker build on pinned Node 24.22.1 passed (image `ezswm:verify-0470-dashboard-redesign-final`, `sha256:0373a06951fc36985c2d32bbd060f20455535729c3aaa8427aafb5d61506c4d2`); isolated runtime healthy (0.47.0, database_ok, SQLite checks ok, anonymous sites 401; the migration count was not re-checked in that private run, the earlier 17/none pending is from prior proofs). Native production Chromium matrix EN dark, EN light, DE dark, DE light each ran once (setup + one dashboard test, 2 passes each) and passed, including the new mobile KPI header (icon above caption, max two lines, no overflow); the DE light 320 px screenshot was reviewed by the parent ("IP-Zuweisungen" on one line). Earlier 3-of-4 runs on candidate `4219…` are obsolete. Not verified: real Safari/iPhone, OIDC login. The test domain now runs this verified image after the separately approved deployment above; the redesign is uncommitted, with no Git push chosen by the user.

Dashboard redesign implementation (2026-11-02, uncommitted on `feat/dashboard-redesign`, from baseline `a5e9d8c5`; [PR #337](https://github.com/slgfire/ezswm/pull/337) was independently verified with all checks passing, open and unmerged). The candidate is frozen: `app/pages/sites/[siteId]/index.vue` (4 KPI tiles via computed label + icon and a large neutral number, no gradient; 2 columns on phones, 4 on desktop; consistent `UCard` padding; compact 6rem port ring with a list legend, port counts unchanged; status in 1 column beside utilization in 2 on desktop; warnings and global history below when present, with the remaining card full width; KPI/favorite touch targets at least 44px high with visible focus outlines, "show more" minimum 36px), a dashboard E2E spec and EN/DE locale keys (including singular/plural `dashboard.subnetCount`, e.g. "1 Subnetz"). Features, site count, IP destination, access controls and the empty welcome state are unchanged; the API/data query and the global recent activity are untouched (still global). No warning navigation, new widgets or favorites metadata expansion. This is a separate follow-up, not part of PR #337 and not released; version stays 0.47.0.

Historical intermediate evidence (superseded by the final verification and deployment above) (INCOMPLETE): in the dev browser, EN dark, EN light and DE dark currently pass, with one initial EN dark setup timeout at 150 s kept as a recorded event (no root cause claimed); DE light is pending. The first design run needed a user-approved 15 min exception after a 12 min timeout. Remaining: visual check, full typecheck/build, full unit/lint and an isolated Docker run. Not complete, not released, no CI run for this branch, nothing deployed; the public test domain still runs the baseline (`8a3d96…`). This paragraph supersedes the earlier tracking below.

Dashboard redesign phase (2026-11-02): the user approved the "compact-modern" dashboard redesign on the separate branch `feat/dashboard-redesign`, created from the baseline commit `a5e9d8c5` (branch `feat/port-miniatures`). The baseline is pushed as [PR #337](https://github.com/slgfire/ezswm/pull/337), OPEN and NOT merged (last read CI: unit/lint/typecheck/mcp/docs build/E2E success, app build and Docker build in progress, merge state blocked on pending checks; not live-verified here). The 21 baseline files are committed with the user's `.gitignore`/`.ignore` edits excluded, which supersedes the older "uncommitted" statements below. The redesign is IN PROGRESS (UI by the Opus 5.5 design lane: KPI hierarchy and spacing, responsive, Nuxt UI shell and existing features preserved); tests, Docker and acceptance are PENDING. Version stays 0.47.0 (pre-release, baseline PR pending); no changelog/release decision until the UI result is known. No commit, push, merge, deployment or test-domain update is authorized for the redesign; the public test domain still runs the user-accepted dashboard bugfix image (`8a3d96…`), not the redesign.

Git approval (2026-11-02): the user approved commit, push and a PR to `main` for the accepted 0.47.0 baseline (port miniatures, card layout, dashboard bug package); merge, release and any deployment need separate approval. A small dashboard redesign (hierarchy/KPI spacing only, Nuxt UI shell and features preserved) is QUEUED for the Opus 5.5 design lane after the baseline PR; it is not implemented and not part of that PR. This paragraph supersedes older "Git approval pending" wording below.

Dashboard user acceptance (2026-11-02): the user confirmed the deployed dashboard package with "ja passt". This closes the pending dashboard acceptance below; no device/browser details were supplied, so it does not establish specific iPhone/WebKit or OIDC-login verification. Git/release approval remains pending; no commit, push or merge is authorized by this acceptance.

Dashboard test-domain deployment (2026-11-02, explicitly user-approved): DEPLOYED for manual acceptance to `https://ezswm-test.saar-lan.de`; uncommitted, unpushed and unreleased. This supersedes the earlier source-only deployment restrictions below, not the remaining Git-approval requirement. `ezswm-oidc-test` on 127.0.0.1:3101 runs the exact verified image `ezswm:verify-0470-dashboard`, `sha256:8a3d96bc7dbfb8162d02d64ced82391f7c5c36f8cc85eacad20c7ebb0c0cf47b`, without rebuild. Before replacement, the old cards-ready image/config and exclusive active data writer were checked, the app stopped gracefully (exit 0), and a fresh full data-directory backup was saved under `/tmp/opencode/deploy-0470-dashboard/data-backup` (private 0700, seven files hash-matched, SQLite quick check ok and foreign-key check empty). The prior app is retained stopped as `ezswm-oidc-test-rollback-0470-before-dashboard`; earlier rollbacks are untouched. Environment hashes, user 1000:1000, ports, bind mount, network, restart policy, logging, healthcheck, labels, entrypoint and working directory match. No credentials were changed or exposed.

Dashboard deployment checks: healthy on Node 24.22.1, 17 migrations with none pending, SQLite quick check ok / foreign-key check empty; all 23 table row counts, including `OidcLoginTxn`, match the backup with no deltas. Local and public health return HTTP 200 / version 0.47.0 / `database_ok: true`; anonymous `/api/sites` returns 401 on both. The parent independently confirmed the exact running image, Docker health and a separate no-cache public HTTPS health response. A deploy-script pre-check loop returned exit 1 from a no-match grep; subsequent deployment and the post-checks above completed, so this is not claimed as an all-zero script run. No public login, OIDC flow or browser fixtures were run. Public authenticated browser/user acceptance and real iPhone/WebKit remain pending. Tunnel/docs/other containers and private verification instances were untouched. Rollback uses the retained old container; restoring the backup requires explicit approval because it would overwrite post-deployment writes. No commit, push or merge was performed.

Dashboard bug package (v0.47.0, 2026-11-02, user-approved, implementation and integration VERIFIED; uncommitted): theme-aware readability, EN/DE labels, the IP-address KPI link and site-scoped IP-allocation counts are implemented. The backend reuses the selected-network ID set for the allocation count; three isolated-database tests pass, including two-site/all-site/unknown-site cases. Opus 5.5 added a populated-dashboard browser regression; private dev runs on 3114 pass for EN/DE × light/dark at desktop 1280 and touch 390/320 px. An initial light-mode switch-count contrast failure (2.28:1) was corrected; the final light switch count measures 4.95:1. The duplicate-IP UI branch uses an explicit response override, not invalid persisted data. EN/DE changelogs and guides are updated within the existing unreleased 0.47.0 version. Warning navigation, favorite metadata and global recent-activity filtering are not included; raw activity entity-type labels and the utilization subnet-count wording remain unchanged. No dashboard deployment or Git operation is authorized; the public test domain still runs the accepted card-layout image `26109c…` without this dashboard package.

Dashboard integration evidence: root `pnpm test` passed 96 files / 1398 tests (145s), whole `pnpm lint` passed (29s), and `pnpm build` passed (1m40) on host Node 22.23.2; logs in `/tmp/opencode/dashboard-finalcheck/`. The designer's whole-project typecheck passed after both source lanes completed and is reused because subsequent edits were Markdown only. `git diff --check` and the untracked-file whitespace check passed. A sanitized no-cache Docker build on pinned Node 24.22.1 passed once in 4m14: `ezswm:verify-0470-dashboard`, image `sha256:8a3d96bc7dbfb8162d02d64ced82391f7c5c36f8cc85eacad20c7ebb0c0cf47b`. The archive-plus-allowlist snapshot excluded user ignore edits, secrets, auth state and local data; all 21 task-file hashes matched at build/matrix time (this later status update only changes Markdown). Own container `ezswm-verify-0470` on 127.0.0.1:50676 is healthy as uid 1000, version 0.47.0, `database_ok: true`; 17 migrations, none pending, SQLite quick check ok / foreign-key check empty, anonymous sites 401, and its existing verify site survived recreation. The parent independently confirmed the exact running image, Docker health and API version/database status.

Native production Chromium dashboard matrix: EN dark 14.5s, EN light 12.7s, DE dark 12.8s, DE light 13.0s; each ran once without failure/retry/console errors and reports two passes (setup plus ONE dashboard test). It covers translated labels/warnings, the IP-link click, no horizontal overflow at 1280/390/320 px and changed-text contrast >=4.5:1 (the unchanged dark gradient switch count is not measured). Production ratios include port total 17.93 light / 19.3 dark, light switch count 4.95, and status-label contrast 4.74 light / 7.47 dark. Logs, config, screenshots and source hashes are in `/tmp/opencode/dashboard-docker/`; the parent viewed the DE-light 1280 screenshot. Old miniature/browser evidence is reused for unchanged UI, not rerun. Real WebKit/iPhone and user acceptance of the dashboard package remain unverified. No public container, data, tunnel or credentials were changed by this task.

User acceptance (2026-11-02): the deployed card-layout follow-up is accepted by the user ("ja so passt das für ich sagen"). This supersedes the earlier pending card-layout acceptance notes below; no device, iOS or browser details were supplied, so this is not specific iPhone/Safari verification. Git/release approval remains pending. The initial next request was a read-only dashboard review by Opus 5.5; its later approved implementation and verification are recorded above.

Independent deployment verification (2026-11-02, completed after the deployment notes below): `ezswm-oidc-test` reports the expected image `sha256:26109c5c7b3adc756cd1b3a9bfdd77891171dc182e0fff3a203cabf230af29f7` and Docker health `healthy`. A separate no-cache public HTTPS health request returned HTTP 200, version 0.47.0 and `database_ok: true`. This closes the independent public-health check; manual iPhone acceptance remains pending.

Card layout polish (v0.47.0, 2026-11-02, uncommitted; user feedback: location sat too far down): the `SwitchCard.vue` grid template dropped the fixed 6.5rem header / 3rem details heights; order is now name + role, model, location/IP, tags, preview footer, each optional block only when present; tags wrap and truncated text gets a full-text `title`. Only `SwitchCard.vue` and the extended `tests/e2e/port-miniatures.spec.ts` (now 274 lines; 4 added fixtures: long name/model/IPv6 location/12 tags, model+location+IP, IP only, name only) changed; list view, miniature component, scripts, API, schema and deps unchanged; the missing `switch-card-grid` class was added so touch spacing applies. Footers align across cards with the gap above the preview. Not claimed: that native hover shows the full text (a `pointer-events-none` ancestor may block it; untested), that the desktop hover action bar no longer overlays the upper-right name/role (known tradeoff, unchanged), or that all layout issues are absent (the tags bbox check may not catch old clipping).

Evidence: dev server (private DB): focused ESLint on two files and full `nuxt typecheck` passed. The first new layout test failed on a `getByRole` heading selector (heading not accessible under the overlay); the selector was changed to `h3`, after which the full 4-combination matrix passed (not a first-pass). Production: root `pnpm build` exit 0 in 1m33 on Node 22.23.2 (`/tmp/opencode/port-card-polish-docker/root-build.log`); sanitized no-cache Docker (Node 24.22.1) 4m10, image `ezswm:verify-0470-cards` (`sha256:66034ce4de5b326b29ef6e89c7744832f864e8556ff9f12ff4af990b03684e97`), own isolated container on 127.0.0.1:50676 with uid 1000: health 0.47.0 `database_ok: true`, 17 migrations none pending, `quick_check` ok, foreign-key check empty, anonymous `/api/sites` 401, existing verify site preserved. Root and snapshot hashes (646 files) matched at that time; later doc edits mean no exact repo-equal claim now. Native Chromium matrix on that image, once each, no retries/timeouts/console errors: EN dark 26.3 s, EN light 25.4 s, DE dark 24.5 s, DE light 24.7 s (each setup + 2 feature tests, 3 passes). Checks: 1280 desktop and 390/320 touch, metadata under 40px after name, footer 1px aligned, tags inside the card, title attributes, no details for name-only cards, no overflow, no action/name overlap on touch, no fatal console error. Logs: `/tmp/opencode/port-card-polish-docker/` and `/tmp/opencode/port-card-polish-production/`. The earlier 1397-test unit run and whole lint are reused (logic unchanged); no existing static SwitchCard test existed. Contrast ratios are reused, not remeasured.

Deployment of the card polish (2026-11-02, user-approved): DEPLOYED to the test domain `https://ezswm-test.saar-lan.de` for acceptance; uncommitted, unreleased, NOT accepted; manual iPhone and Git approval still pending. This is a test-domain deployment, not a production release. `ezswm-oidc-test` (`127.0.0.1:3101`) now runs `ezswm:verify-0470-cards-ready` (`sha256:26109c5c7b3adc756cd1b3a9bfdd77891171dc182e0fff3a203cabf230af29f7`), a cached Docker build (2m55, Node 24.22.1) made after only six docs overlay files differed from the `66034…` snapshot (no UI change); the no-cache `66034…` proof is retained unchanged and its 4-combination EN/DE light/dark matrix is reused, not rerun on the new image. On the new image only native EN dark ran once (25.7 s, setup + 2 feature tests, 3 passes); other combinations were not rerun. All production UI source hashes matched the root at build state, except the six docs files. Root build/unit/lint/typecheck/contrast results above are reused, no fresh claim. Artifacts: `/tmp/opencode/deploy-0470-cards/{build.log,e2e-en-dark.log}`.

Safety: old app stopped gracefully (exit 0); full data-directory backup (private 0700, 7 files hash-matched, SQLite `quick_check` ok, foreign-key check empty) in `/tmp/opencode/deploy-0470-cards/data-backup`. The previous container (image `b430ac…`) is kept stopped as `ezswm-oidc-test-rollback-0470-before-cards`; 0461/0460 rollbacks untouched. Config env hashes, user 1000:1000, port bind, `/app/data` mount, network, logging, health labels, entrypoint and restart policy are identical. Checks: healthy, Node 24.22.1, uid 1000, 17 migrations none pending, `quick_check` ok / foreign-key check empty, local and public health 200 with 0.47.0 and `database_ok: true`, anonymous `/api/sites` 401 on both. All table counts matched except `OidcLoginTxn` 1→0, possibly startup cleanup of an expired login transaction — the reason is unconfirmed (logs/expiry not examined). No business content disclosed, no login, fixtures or password changes; Cloudflare/tunnel/docs untouched. Rollback: stop the new app, rename the failed container aside, rename the retained old one back and start it; backup restore is not automatic because it would overwrite later writes. Independent public-health verification by the parent was still in progress. Remaining unverified: real Safari/iPhone, OIDC login, dashboard/grouped/all-sites placements, desktop hover-bar overlay (unchanged). The older `b430ac…` deployment paragraph below is prior and superseded by this one.

Test-domain deployment (2026-11-02, user-approved): v0.47.0 port miniatures are DEPLOYED to the test domain for acceptance; manual iPhone acceptance is PENDING. The code is still uncommitted, unpushed, unmerged and not released, and the feature is not accepted. This is a test-domain deployment, not a production claim. Container `ezswm-oidc-test` now runs `ezswm:verify-0470-final` (`sha256:b430ac127a2c256aa56d65ce5b1263632092de1e8e0af5bae4749370555c0a1d`) with the original data (`/tmp/opencode/ezswm-oidc-test/data` → `/app/data`), `127.0.0.1:3101` → 3000, network `ezswm-oidc-test_default`; env values (hash-compared), user 1000:1000, healthcheck, logging, entrypoint and restart policy are unchanged. The old app stopped gracefully (exit 0). Pre-upgrade backup of the whole data directory (7 files, hashes matched, SQLite `quick_check` ok, private 0700): `/tmp/opencode/deploy-0470/data-backup-0461`. The old container is kept stopped as `ezswm-oidc-test-rollback-0461` (the older 0460 rollback is untouched). Checks: Docker healthy, Node 24.22.1, uid 1000; local and public HTTPS `/api/health` 200 with version 0.47.0 and `database_ok: true`; anonymous `/api/sites` 401 on both; 17 migrations none pending; `quick_check` ok, foreign-key check empty; all table row counts identical before and after (diff empty; `OidcLoginTxn` 0). No auth login or OIDC flow was tried and no fixtures were created on the test domain; tunnel and docs were unchanged. Rollback: stop the new app, rename the failed `0470` container aside, rename `0461` back and start it; restore the data backup only with deliberate user approval, since it would overwrite post-deploy writes. Remaining: manual iPhone acceptance and user git/release approval.

Port miniatures (v0.47.0, 2026-11-02, branch `feat/port-miniatures` from `90095715`, implementation DONE, uncommitted): each Switch Overview `SwitchCard` (grid and list) shows a compact read-only port miniature built from 8px cells. It reuses the unchanged `getBlockPorts`/`getBlockRows` mapping extracted from `SwitchPortGrid` plus `buildTemplateUnits` from the detail helper; the full `SwitchPortGrid` component is NOT rendered on each card. All 7 `SwitchCard` overview call sites share one central fetch of the existing layout templates (no API, schema or DB change). Single switches show one miniature; stacks show a visible per-member count summary and a touch/keyboard button that expands/collapses member-labelled miniatures (`v-if`, no hover-only interaction). If the template map is missing, partial or overlapping, a fallback maps every real port exactly once per unit without inventing members; new labels exist in EN/DE.

Evidence: root `pnpm test` 96 files / 1397 tests, `pnpm lint`, `pnpm typecheck`, `pnpm build` and `git diff --check` all passed on host Node 22.23.2 / pnpm 11.0.9 (project requires Node 24; not upgraded). Designer dev-server checks: 11 unit tests; focused dev Chromium English 2 passed before the last wrapping fix, German 2 passed after it. Docker: sanitized-snapshot no-cache image `ezswm:verify-0470` (`sha256:f49b5290f1f7e77594064f956f791a1af849b404f18089c43350ff2a08928eed`) via `compose.dev.yaml` plus a private override, uid 1000, Node 24.22.1, loopback port 50676: `/api/health` version 0.47.0 with `database_ok: true`, 17 migrations none pending, SQLite `quick_check` ok and foreign-key check empty, an owned site persisted across restart and fresh login, anonymous `/api/sites` 401. Snapshot archive and task overlay held no credentials or user ignore edits. Logs: `/tmp/opencode/port-miniatures-finalcheck/` and `/tmp/opencode/port-miniatures-docker/`.

Contrast follow-up: a browser check found 2.3:1 for the `SwitchPortMiniature.vue` expand button in light mode. The button class is now `text-primary-800 dark:text-primary-400` (class-only change; layout and logic unchanged). Dev measurements (port 3114): light text 7.13 normal / 6.49 hover, focus outline (primary 700) 4.95; dark 10.85 normal / 9.29 hover, focus 10.85. Focused ESLint and one contrast Playwright assertion over all states passed (`/tmp/opencode/port-miniatures-contrast/`). Root `pnpm build` was rerun once after the change and passed (`/tmp/opencode/port-miniatures-finalcheck/build-final.log`, Node 22.23.2); the full test/lint/typecheck results above were not repeated (logic unchanged).

Image `ezswm:verify-0470` (`sha256:f49b…`) was built BEFORE this color fix. Its functional browser checks (`/tmp/opencode/port-miniatures-browser/`) passed in all 4 language/theme combinations, with one exception on the initial run: German/light failed for an unknown reason (error details were overwritten), then passed on a subsequent full-output run. Mobile regression EN/dark passed once. These functional checks did not establish sufficient text contrast; that finding prompted the color fix above.

Final Docker image (after the contrast class): no-cache build `ezswm:verify-0470-final` (`sha256:b430ac127a2c256aa56d65ce5b1263632092de1e8e0af5bae4749370555c0a1d`), container `ezswm-verify-0470` on `127.0.0.1:50676`, Node 24.22.1, uid 1000. `/api/health` 0.47.0 with `database_ok: true`, 17 migrations none pending, SQLite `quick_check` ok and foreign-key check empty, persistence, fresh login and anonymous `/api/sites` 401 passed. Private context held no user-ignore edits or credentials. Logs: `/tmp/opencode/port-miniatures-docker/final-build.log`, `final-up.log`. All 11 production source/test hashes matched the root at build time; a new E2E test changed AFTER the build, so the current test file is not claimed to be an exact match of the image snapshot. Production code was unchanged after the class fix. Contrast on the final image (real HTML mode): light text 7.13 normal / 6.49 hover, outline 4.95; dark 10.85 / 9.29, outline 10.85, matching the dev proof (`/tmp/opencode/port-miniatures-browser-final/ratios.json`). The earlier 2.3:1 finding was corrected and the whole audit was not rerun.

Final-image browser (Chromium): the first matrix passed EN dark/light and DE dark; DE light passed all UI assertions but failed on a fatal console error `NUXT_E5002`. This stays recorded as dated evidence, not as all-first-pass. Three instrumented diagnostic runs (explicitly approved; `/tmp/opencode/port-miniatures-diagnostic/run{1,2,3}.jsonl`): run 1 had one fetch abort without E5002, run 2 had neither, run 3 reproduced it on a phone 390→320 hard navigation (manifest fetch HTTP 200, then `response.text` TypeError "Failed to fetch" / `ERR_ABORTED`, followed 3 ms later by E5002 on the same page; desktop body ok). The installed Nuxt 4.6.1 / ofetch 1.5.1 error path supports cancellation of a background manifest read. The underlying production cause of the discarded first diagnostic is not available, and neither "production unaffected" nor the cause of the original first-image failure (earlier DE/light, unknown reason) is claimed. The public manifest file and HTTP response are valid (88 B, same hash, prerendered `[]`). No app, framework or config change, console filter, retry, sleep or networkidle was added.

Test fix (user-authorized, `tests/e2e/port-miniatures.spec.ts` only): a `gotoSettled` helper registers a manifest-response observer before each original `goto` and awaits the complete JSON response (status 200, prerendered array, 30 s bound); all original navigations, viewports, keyboard/touch, status, overflow, cleanup and fatal-error assertions are unmodified. Focused ESLint and `pnpm typecheck` passed, `git diff --check` clean (the file is untracked, so the diff does not cover it). Four native, uninstrumented runs against the unchanged final image on 50676 — EN dark, EN light, DE dark, DE light, once each — all passed with no retries or timeouts (each is setup + one feature test, i.e. 2 passes). Logs: `/tmp/opencode/port-miniatures-e2e-settled/run-{en,de}-{dark,light}.log`; actual HTML theme checked. Four passes do not eliminate flakiness statistically and are Chromium only. The earlier iphone-responsive EN dark pass was reused for the color-only change without a rerun. Image `f49b…` above is the pre-contrast original, already recorded.

Status (pre-deploy, superseded by the deployment paragraph at the top): feature implementation and automated verification done, uncommitted, unpushed, unmerged, not accepted; the public test domain then still ran 0.46.1.

0.46.1 was merged and published via PR #332 (merged 2026-10-30; release and main CI images succeeded); this closes the "uncommitted" state described in the 2026-10-29 paragraphs below, which are kept as history.

Security hygiene (2026-10-29, user-authorized, uncommitted, no commit/push): `.gitignore` gained `/tests/e2e/.auth/`, `/admin-token`, `/viewer-token` (merged with the existing local edits); `.dockerignore` gained `/admin-token`, `/viewer-token`, `tests/e2e/.auth`, `playwright/.auth`. `git rm --cached tests/e2e/.auth/user.json` was the only index change (the local file is retained; `git ls-files tests/e2e/.auth` is empty; staged scope is exactly that one deletion, with no other staged files). New `tests/securityIgnore.test.ts` (4 tests, passed with `pnpm vitest run tests/securityIgnore.test.ts`; targeted ESLint `--max-warnings=0` and `git diff --check` clean): `git check-ignore --no-index` in a temp repo with only the copied `.gitignore` (no `.git/info/exclude`) matches each target but not source files named `token*`; a throwaway `FROM scratch`/`COPY .` Docker build with the real `.dockerignore`, dummy sentinels and `--network=none` shows the credential paths excluded while neighbouring source files are copied; setup/config wiring to `./tests/e2e/.auth/user.json` is asserted (setup writes it via `storageState`, which creates the directory). No credential contents were read or printed. Not done: rebuild/redeploy (not needed for ignore-only changes; the deployed image is unaffected), Git-history or cache cleanup, credential rotation/revocation. The previously tracked auth file remains in history (see the expiry assessment below). Not a claim that no other leaks exist.

Auth regeneration check (2026-10-29): ran the existing `tests/e2e/auth.setup.ts` (setup project only, `node /home/ezswm-claude/node_modules/@playwright/test/cli.js test -c pw.config.mjs`) from a throwaway cwd `/tmp/opencode/security-auth-0461/cwd` with no `tests/e2e/.auth` directory, against the isolated app `ezswm-iso-0461` on `localhost:50675` (throwaway DB; health 0.46.1 `database_ok: true` before and after; the public test domain was not used). The app was in first-time-setup state, so the setup performed first-time setup (its built-in test admin, using the public E2E default password from `auth.setup.ts` on the isolated instance only; these are not production secrets) and 1 test passed; the missing directory and `tests/e2e/.auth/user.json` were created by `storageState`. A fresh browser context built from that file got HTTP 200 from `GET /api/auth/me` (status only, no content printed). The generated temp file and directories were then removed; sanitized logs remain in that folder. The retained local auth file in the repo was not read or modified. Side effect: the isolated instance now contains the E2E admin and "E2E Site"; the public test domain is unchanged.

Expiry assessment (2026-10-29, sanitized): the JWT previously tracked at `tests/e2e/.auth/user.json` carried `iat` 2026-03-18 and expired 2026-03-25T19:55:12Z, before the current date; `server/utils/auth.ts` uses `jwt.verify` default expiry handling, so it is rejected. No rotation or revocation is required for this finding. The blob stayed publicly readable in `main`/history and exposes past identity claims even though the token is dead; the localhost host-only cookie scope is not treated as a guarantee. Not tested: cryptographic signature, container secrets, live authentication. Local `admin-token`/`viewer-token` were never tracked and no evidence shows them published; the verified deployed 0.46.1 image was built from a sanitized context excluding them (not an exhaustive image/history audit). `main` is unchanged until the user authorizes commit/push/merge; the staged removal is not remote history erasure; no history rewrite or cache purge was done. Remaining risk: public history copy; unverified whether test-domain credentials differ from the public E2E default password (optional check, tracked in TODO). Parent `pnpm typecheck` passed after the new security test was added.

Default-password check (2026-10-29, read-only, sanitized): against the live public test-domain container (not the disposable isolated instance), health was 0.46.1 with `database_ok: true` before and after. A read-only SQLite SELECT inside the container listed local-password accounts (`auth_provider` local, non-empty hash; OIDC-only accounts skipped, same rule as `server/api/auth/login.post.ts`), and `bcryptjs.compare` was run per that route's logic. 3 accounts were checked (1 admin): 0 matched the one known public E2E default password, 0 unsupported/errors. The candidate was read from `tests/e2e/auth.setup.ts` into memory and passed via stdin; no login attempts, mutations or credential changes, and no identifiers, hashes or passwords were output. Limitation: one known default only; nothing about password strength or OIDC credentials. The optional TODO item is closed.

### iPhone responsive UI fixes (v0.46.1, 2026-10-28, uncommitted on `fix/iphone-responsive-ui`)

Source: Switches overview toolbar stacks filters full width on phones with the view/action cluster below (`switches/index.vue`); touch (`hover: none`) `SwitchCard` actions are static in normal flow in grid and list variants; IP-address filters are full width on phones (`ip-addresses/index.vue`); the global `.port-grid-unit::after` dark fade overlay was removed from `app/assets/css/main.css`. New `tests/e2e/iphone-responsive.spec.ts`. Version bumped to 0.46.1 (`package.json` only), changelogs EN/DE and both user guides updated.

Evidence (reported by the source/test writer, not re-run here): focused Playwright at 390 and 320 px passed (no page overflow or filter-control overlap, card actions reachable, IP table owns the scroll and the initial row sits below the header, shared port scroll checked on switch detail/template/public); focused ESLint and `git diff --check` passed. Chromium only.

Final verification: `pnpm test` passed (94 files / 1382 tests; `/tmp/opencode/test.log`), `pnpm typecheck` passed (`/tmp/opencode/typecheck.log`), and `pnpm build` passed (`/tmp/opencode/build.log`). Isolated Compose no-cache build passed with a sanitized context (`/tmp/opencode/iso-0461/src`), image `ezswm:iso-0461` (`sha256:5383143ddf55284b6b60782a6498cda3ec94593f5ddc10643f9003861681d4cd`). Runtime `ezswm-iso-0461` on `127.0.0.1:50675` is healthy: `/api/health` reports version 0.46.1 and `database_ok: true`; all 17 migrations applied. After restart the same bind-mounted SQLite file remained, health passed and no migrations were pending. Build/runtime logs are in `/tmp/opencode/iso-0461/`. Existing app-test and tunnel containers were not changed. SQLite integrity pragmas were not run.

Historical: the IP-table header covering the first row was not reproduced in Chromium and no sticky-header code change was made (automated evidence above is Chromium only). Manual acceptance is recorded below as dated user evidence. The port miniature (TODO item 1) is unchanged and not implemented. Preexisting build-context risk: `.dockerignore` does not exclude local token files or Playwright auth state, and `tests/e2e/.auth/user.json` is tracked at HEAD. Those files were excluded from this verification's sanitized context without reading their contents; credential validity and remediation remain unverified.
Test-domain deployment (2026-10-29, user-requested): existing container `ezswm-oidc-test` was replaced with image `ezswm:iso-0461` (`sha256:5383143ddf55284b6b60782a6498cda3ec94593f5ddc10643f9003861681d4cd`) behind the same tunnel (`127.0.0.1:3101`), original bind-mounted data, env, user 1000:1000 and log options kept. A full pre-upgrade data copy is in `/tmp/opencode/deploy-0461/data-backup-0460` (private, 0600); the old 0.46.0 container is kept stopped as `ezswm-oidc-test-rollback-0460` (rollback: `docker rm -f ezswm-oidc-test`, rename the rollback container back, `docker start`). Local `/api/health` reports 0.46.1, `database_ok: true`, Docker healthy; 17 migrations present with none pending; anonymous `/api/sites` returns 401; the public HTTPS `/api/health` also returned 0.46.1. Table row counts before/after are identical except one expired `OidcLoginTxn` row removed by startup cleanup; `quick_check` ok and no foreign-key violations.
Manual iPhone acceptance (2026-10-29, user-reported, against the deployed 0.46.1 test domain): the user stated (German) "Und ich habe alle Bereiche am iPhone geprüft das funktioniert alles und sieht super aus" — all affected areas checked on an iPhone and work. The three reported iPhone UI defects, including the IP table, are accepted as complete. Device model, iOS version, browser and viewport were not supplied, so no Safari-specific verification or metrics are claimed; this is user acceptance, not root-cause proof for the IP-header report, and it does not prove absence of the problem on every device. The automated evidence above remains Chromium 390/320 px plus the full test/typecheck/build/Docker results. Build-context/auth-state cleanup is recorded in the security paragraphs above.

### Central root TODO.md (2026-10-27, docs only)

Added `TODO.md` at the repo root as a short human checklist: open port miniature feature for Switch Overview (investigation pending), three reported iPhone UI defects awaiting reproduction and fix, nothing in progress, long-term items linked to `.ai/STRATEGY.md` and issue #272, completed MCP/PR #329/#330 in brief. Changelog entries added (EN/DE). No app, schema, version or dependency change; no build or tests run (Markdown only). Not committed or pushed.

### Docs hero 3D motion, green CTA and synthetic dashboard screenshot (2026-10-27, docs only, no app version bump)

Branch `feat/docs-hero-motion` (based on main `5d4d662`, then merged with main `97c408c`, which contains the registry-fix PR #329 squash; MCP 0.46.0 was published independently). Files: `docs/.vitepress/config.ts`, `theme/index.ts`, `theme/custom.css`, new `theme/heroTilt.ts`, `docs/public/images/screenshot-dashboard-synthetic-current.png`, `tests/docsHeroTilt.test.ts`. Behavior: desktop fine-pointer mouse-follow motion (tilt up to 7deg X / 9deg Y, shift 12px X / 9px Y, Z 32px, scale 1.025), requestAnimationFrame-throttled, no idle animation, resets on pointer-out/blur/route change/destroy (SSR-safe); off for touch/mobile and `prefers-reduced-motion`; EN/DE nav grouping kept. Get Started button: background #22c55e (hover/active #16a34a), text #0a0a0a, contrast 8.69 normal / 6.01 hover-active, 3px focus ring (10.94 light / 12.81 dark vs page), pressed translateY 1px; secondary button unchanged. The screenshot is a 1920x1200 PNG of a synthetic "Demo Campus" seeded through the real API (8 switches/192 ports 112 up/48 down/32 disabled, 8 VLANs with orphan Guest Staging 90 / Legacy Lab 99, 6 networks, 31 allocations, Cameras 86% utilization); the demo app and data were deleted afterwards.

Evidence:
- Vitest 4.1.10 focused (minimal private config, Node 24.22.1): 4/4 passed; the earlier -0 vs 0 assertion was corrected to toBeCloseTo(0) with no functional change. ESLint on the test file exit 0; docs TS files are in the ignore list and were not linted. No source behavior change since.
- Builds: ephemeral Git (apk, approved), VitePress 1.6.4, Node 24.22.1, exit 0 (~22s each); final private run `/tmp/opencode/mcp-int/docsmotion-button-122256`.
- Browser (Playwright 1.61.1, Chromium 1228, host Node 22.23.2, computed styles): main matrix 41/41 and button matrix 33/33 (EN/DE, dark/light, normal/hover/pressed contrast >= 4.5, keyboard focus, no overflow, no console/page/HTTP errors), run locally and again against the public origin https://ezswm-docs.saar-lan.de/ezswm (published in place, backup retained privately). A first button-check attempt failed because of a harness bug (releasing the mouse over the CTA navigated away); it was fixed in the private script only and rerun once.
- Reduced motion: the user's Chrome reported `prefers-reduced-motion: reduce` = true, which caused the intentional flat state; with no preference set the effect is visible and the user confirmed it looks right. This is not a site bug and reduced motion was not disabled.
- Public screenshot: the Cloudflare edge served the stale image until the user purged the cache manually; the parent confirmed the public URL returns the new 122832-byte file. The Cloudflare CLI purge attempt returned 401 and was not treated as success.
- Public docs are already deployed as a static preview on a separate Cloudflare tunnel route with cloudflared 2026.10.4; the existing app-test/wanplan shared connector was also updated to 2026.10.4 (documented in an earlier phase).
- Limits: Chrome and automated Chromium only, not all browsers; no pixel-level proof; full app tests/Docker/root suite not rerun (docs-only change; the docs build itself ran in a container); not yet pushed, no CI run for this branch.

### MCP publish workflow: GHCR tag check fix (2026-10-27)

Release 0.46.0 `publish-mcp` failed at "Check GHCR tag" with `ERROR: ghcr.io/slgfire/ezswm-mcp:0.46.0: not found` (Buildx wording; the old `manifest unknown|no such manifest` regex missed it). The inline Bash now treats only a whole-output, image/version-specific missing message (case-insensitive, literal ref) as `exists=false`; auth, network, 404/5xx, other-ref and mixed outputs still fail closed. No app version bump. Test: `tests/publishMcpGhcrCheck.test.ts` extracts the real step script and runs it with a stubbed `docker` (23 cases). Locally it only ran through a minimal vitest shim; in PR #329 CI (run 40473716781) the unit job passed with real Vitest including the 23 new tests, and MCP/typecheck and Docker (40473716929) passed. The first CI run was blocked only by a lint failure (`no-regex-spaces` in the test), fixed in a follow-up commit; E2E/build were skipped, so this is not a full-green claim and nothing is published yet.

### MCP allocation/range list response fix (v0.46.0, same unreleased PR #313 release, 2026-10-26)

Found during the Viewer all-tools verification on the test domain: with the same Viewer token, REST `GET /api/networks/<id>/allocations` returned 6 allocations over 5 networks (as `{ data, meta: { total } }`), while MCP `list_ip_allocations` and `get_network.allocations/ranges` returned 0. Cause: `mcp/src/tools.ts` `asArray()` turned any non-array into `[]`; the old unit test stubbed bare arrays, so it never saw the real shape. Fix: `cappedList()` accepts `{ data, meta }` or a bare array, caps at 100, keeps `more_available` and the larger of `meta.total` and the row count (the routes are unpaginated, so meta.total equals data.length), and throws on an unexpected response. `list_ip_ranges` and `export_documentation_data` are unchanged. Six regression tests in `mcp/test/mcp.test.ts` use the production shape; run against the old code, 5 failed (red), then all passed after the fix (`/tmp/opencode/mcp-int/mcp-response-fix-red.log`, `mcp-response-fix-green.log`).

Evidence (Node 24.22.1 image, `--network none`, source only; the running image `ezswm-mcp:verify-046-1` is NOT rebuilt and still has the old behavior): `vitest run` in `mcp/`: 3 files, 52 tests passed (was 46); `tsc --noEmit` exit 0; ESLint on `mcp/src/tools.ts` and `mcp/test/mcp.test.ts` exit 0. The 52-test, `tsc` and ESLint proof above ran on the source before the fixed image was built. The root suite and E2E were not rerun for this MCP-only fix. The fixed MCP image `ezswm-mcp:verify-046-listfix` (`sha256:cbf08707f34e30d597b2d1c6e390e9682a06e0fdfa8f6b07f94edd042fac07fa`) was built afterwards and passed the live verification below; the existing chat MCP process still runs the old `verify-046-1` image and was not refreshed.

Live verification on the test domain (2026-10-26, immutable image `ezswm-mcp:verify-046-listfix`, `sha256:cbf08707f34e30d597b2d1c6e390e9682a06e0fdfa8f6b07f94edd042fac07fa`, official SDK over Docker stdio with `-e PORT=`, Node 24.22.1 container, host SDK client on Node 22; the test app source was not changed or redeployed):
- Viewer, all 41 tools: the 18 read tools returned semantically correct data (the six allocations are now listed and match REST), and the 23 write tools each returned the canonical upstream 403 `isError` result with the database unchanged. That is an authorization-gate proof, not a successful business write.
- Admin, 23 unique write tools as a union of three runs: six VLAN/network tools from the earlier VLAN/network live run (8 steps, 6 writes, 6 own audit rows, foreign rows unchanged, own objects removed); six IP allocation/range tools from the final test-domain IP cycle (14/14 steps: 10 writes and 4 delete previews with confirmed applies on own parents VLAN 3900 / 198.51.100.0/24, foreign rows byte-identical, 10 own audit rows retained, only `ApiToken.last_used_at` excluded, own objects removed, backup taken first); eleven tools (switch, port, bulk, LAG, device-type, import, undo) in a disposable isolated app from the same app image: 22/22 steps in five groups (device types, switch/ports/LAG, import vlans→networks→allocations→ranges, import switches, undo), verified true, whole app torn down. Non-empty range readback through `list_ip_ranges`/`get_network` is now live-proven (the earlier test domain had zero ranges).
- Evidence (private): `/tmp/opencode/mcp-int/admin-batch-20261026T220514Z/live-same-scope-fixed.log` and `/tmp/opencode/mcp-int/admin-ip-20261026T212526Z/live-final.log`.
- Earlier failed or partial attempts are kept and are not product bugs: the first isolated batch exited at MCP startup because the product's HTTPS guard (plain `http://` only for loopback or an explicit opt-in) worked as designed (exit 1, stderr captured), fixed in the private harness by running the probe in the app's network namespace on `http://127.0.0.1:3000` without weakening the guard; a following batch had one wrong test fixture (a duplicate network row in a different VLAN scope, while uniqueness is per site and VLAN or untagged), corrected to the same VLAN.
- Limits: one representative success per tool, not every schema variant or business rule; the chat MCP configuration still runs the old image with the old wrapper bug (not refreshed); not committed, pushed, merged, tagged, released or published; version stays 0.46.0 in the same unreleased PR #313.

### API token form false error state fix (v0.46.0, same unreleased PR #313 release, 2026-10-26)

Root cause: `UFormField`'s `error` prop is typed `Boolean | String`, so Vue cast the empty string `''` from `nameError`/`expiryError` to `true` before Nuxt UI's computed logic ran; both fields got `aria-invalid="true"` and the error ring while unfocused with no message. Fix: `:error="nameError || undefined"` and `:error="expiryError || undefined"` in `app/components/settings/ApiTokensSection.vue` (2 bindings); `tests/e2e/api-tokens.spec.ts` gains neutral-initial / invalid / recovery `aria-invalid` assertions (+14/−4).

Verification (uncommitted tree on `eb5cc8a`, version stays 0.46.0): a first reproduction attempt via an independent SSR import failed on a missing root `vue` (pnpm transitive only), and the designer's dev-server attempt failed on a missing eslint module; neither refuted the cause. The accepted evidence is a fresh no-cache Compose build (`ezswm:verify-046-tokenborder-tb1026112229`, `sha256:8da04e44…45dc`, Node 24.22.1; `/tmp/opencode/mcp-int/token-border-build.log`) and an isolated runtime (health 0.46.0, `database_ok: true`, Docker healthy): the focused `tests/e2e/api-tokens.spec.ts` passed 1/1 and a private DOM spec passed 1/1 (`token-border-browser.log`, `token-border-dom.json`). DOM state: initial both fields `aria-invalid="false"` with no `ring-error`; blank name only the name field invalid; past date only the date field invalid; after correction both false. `eslint` on the component and the spec exit 0 (`token-border-lint.log`). The evidence is ARIA attributes and class-name checks only, not a visual pixel claim.

Limits: the SSO part of the spec is mocked and no real IdP/browser login was run; the test domain still runs the earlier `eb5cc8a` build without this fix (not deployed); no full CI10, unit or MCP suite was rerun after the UI change.

### OIDC-owned API tokens (v0.46.0, same unreleased PR #313 release, 2026-10-26)

SSO accounts can mint self API tokens: `auth.ts` keeps the validated OIDC JWT's `orev`/`osv` in the server-only `AuthContext.oidcSession`; `apiTokenRepository.create` re-reads owner and effective config in its transaction and refuses unless SSO is ready, the issuer matches and the issuing snapshot equals the current revision/session version. `userRepository.invalidateOidcSessions` now bumps the version and deletes the identity's tokens in one transaction (unknown identity: no-op); `oidcConfigRepository.update` deletes all OIDC-owned tokens in the same transaction as every securityChanged revision bump (cosmetic/no-op untouched). API-token middleware additionally requires SSO readiness and issuer match for OIDC owners (suspend, not delete). No schema/migration change. Tests: new `OIDC-owned API tokens` describe in `tests/apiTokens.test.ts`. Version stays 0.46.0 (PR #313 is unreleased): the SSO-token entries were consolidated into the single `[0.46.0]` changelog heading, dated 2026-10-26 (was 2026-10-20 for the API-token foundation entries) because the release is still unreleased. The settings UI and EN/DE i18n for SSO tokens are completed (designer lane). The dated 2026-10-25 smoke/verification entries below remain accurate history for the same 0.46.0 release; this phase adds to them.

Verification (Node 24.22.1 image, `--network none`). Full runs below were executed while the working tree still carried the temporary 0.47.0 version bump (before this correction back to 0.46.0; functional code unchanged): root Vitest 92 files / 1355 tests passed (`/tmp/opencode/mcp-int/oidc047-full-tests.log`), MCP 3 files / 46 tests passed (`/tmp/opencode/mcp-int/oidc047-mcp-tests.log`). Focused vitest run 14 files / 340 tests passed (`/tmp/opencode/mcp-int/oidc-tokens-run3-ui.log`); `eslint . --max-warnings=0` exit 0 (`/tmp/opencode/mcp-int/final-lint.log`); `nuxt typecheck` exit 0 (`/tmp/opencode/mcp-int/final-typecheck.log`). Independent oracle backend security review: approved.

Final verification (uncommitted tree on `94b0b7e`, version 0.46.0): fresh no-cache Compose build of the app image (`ezswm:verify-046-oidc-1026100044`, `sha256:67e98d0c…148db`, Node 24.22.1) and isolated runtime: `/api/health` 0.46.0 `database_ok: true`, Docker healthy, 17/17 migrations finished, SQLite `quick_check` ok, 0 foreign-key violations (`oidc046-compose-*.log`). Exact 10-spec CI browser run against that image: 36/36 passed after the stale SSO UI assertion in `tests/e2e/api-tokens.spec.ts` was replaced by a mocked-SSO token-UI check (`oidc046-ci10-e2e-attempt3.log`; an earlier attempt had 35/36 and a failed harness attempt ran 0). Version-sensitive checks after the 0.47.0→0.46.0 correction: `tests/changelog.test.ts` 12 and `mcp/test/packaging.test.ts` 9 passed. `pnpm --filter ezswm-docs build` exit 0 (VitePress 1.6.4, Node 24.22.1, pnpm 11.0.9, git 2.54.0 installed ephemerally in the throwaway container; `oidc046-final-docs-build.log`) and targeted ESLint on `tests/e2e/api-tokens.spec.ts --max-warnings=0` exit 0 (`oidc046-final-e2e-lint.log`).

Limits: ordering tests (issue vs. change/denial) are sequential commit-order and stale-context tests, not actual concurrent transactions; callback token orchestration and missing-key readiness are not directly covered. No post-correction full suite, browser or new Docker smoke was run; only the version-sensitive changelog/version checks were rerun after the correction.

### API-token deny for layout-template export + route inventory gate (2026-10-26)

`GET`/`HEAD /api/layout-templates/:id/export` is now denied for API tokens in `server/utils/requireAdmin.ts` (one anchored `get` deny rule, same class as `/api/export/templates`); JWT sessions and other layout-template routes are unchanged. `tests/fixtures/apiRouteInventory.ts` is a static, hand-maintained inventory of all 131 `server/api` route files (81 allow, 35 deny, 2 mixed, 13 public) checked by `tests/apiTokens.test.ts` against filesystem discovery (whole-`index`-segment mapping, duplicate keys rejected) and `evaluateApiTokenPolicy`. Public entries (including `GET /api/settings`) are asserted against the real auth middleware with no credential (public routes pass, every other route and mixed sample gets 401; no handler runs) and are not policy-checked; mixed routes need allow and deny samples (unknown entity denied). Evidence: `vitest run tests/apiTokens.test.ts tests/mcpActivityUndo.test.ts` in the Node 24 image, 125/125 passed (log `/tmp/opencode/mcp-int/inventory-gate-fix.log`). The earlier log `layout-export-deny.log` records the final pass after one failed first run (JWT export 500, missing `setResponseHeader` in the harness). Test harness gained the export/list routes and `setResponseHeader`. No version, dependency or other-route changes.

### MCP docs: upstream token restart clarification (2026-10-26)

Docs only (`docs/guide/mcp.md`, `docs/de/guide/mcp.md`, changelogs). The credential-boundary paragraph now states that the upstream `EZSWM_TOKEN`/`EZSWM_TOKEN_FILE` is read only at MCP startup (`mcp/src/config.ts`), so replacing it requires restarting MCP. No source, version or runtime change.

### MCP CI test-config fix (2026-10-25)

CI job `pnpm --filter ezswm-mcp test` ran 0 tests: Vite's oxc transform found no tsconfig covering `mcp/test/*.ts` (`mcp/tsconfig.json` includes only `src`) and fell back to the root `tsconfig.json`, which extends the Nuxt-generated `.nuxt/tsconfig.json` (absent in the MCP job). Fix: `mcp/test/tsconfig.json` (extends `../tsconfig.json`, `noEmit`, includes tests + src); build/typecheck use `mcp/tsconfig.json` unchanged. Verified in an isolated Node 24.22.1 copy without `.nuxt`: before the fix 3 suites failed with TSCONFIG_ERROR/no tests; after, 3 files / 46 tests pass, `tsc -p tsconfig.json --noEmit` clean. Limit: the test tsconfig is not a test typecheck (tests were never type-clean under strict settings). Test-config only; no version bump; CI for the fix not yet run.

### MCP integrated-build smoke verification and docs finalization (2026-10-25)

Date: 2026-10-25 — local on `feat/mcp-server`; uncommitted, not pushed or published. No product code or version change (0.46.0 stays).

Verified in isolated, disposable containers with locally built images (app on Node 24: health 0.46.0, 17 migrations, SQLite quick_check and data persisting across restart; MCP image non-root, version 0.46.0; `ApiToken` table and four Network/IpAllocation uniqueness triggers as documented in earlier stages), driven by the official SDK client on host Node 22.23.2 (containers run Node 24.22.1). Evidence: `/tmp/opencode/mcp-int/` (`stdio-smoke-20261025.json`, `http-smoke-20261025-attempt3.json`, `access-smoke-20261025.json`, `final-app-docker.log`, `final-mcp-build.log`, `final-ci10-e2e.log`).
- stdio and stateless HTTP: initialize 0.46.0, exactly 41 unique tools equal to the 18 read + 23 write lists, `list_sites` returns the synthetic site. HTTP: no/bad credential 401, disallowed Host/Origin 403 (static client secret different from the upstream token).
- Admin upstream token: `create_vlan` plus `get_vlan`/`list_vlans` readback of id/name/vlan_id. Viewer upstream token: read works, `create_vlan` returns an MCP error with HTTP 403 and an independent read shows no new VLAN. Upstream token revoked (204): the same MCP connection then gets 401; app JWT read still works. The static HTTP client secret is not revoked, only upstream calls fail.
- Docker for stdio needs `-e PORT=` because the image defaults to `PORT=3000`. Earlier attempts failed in the test harness (HTTP selected without a separate client secret / Host header not set on the wire / classification via nonexistent tool annotations); these were corrected in the out-of-repo scripts, not a product bug.
- CI-like e2e subset: 36/36 tests passed across 10 CI spec files (CI10). The earlier full 348-test attempt across 27 spec files timed out (152 pass, 67 fail, undiagnosed); no full-suite green claim is made.

Limits: one VLAN create only (other write tools, updates and deletes not live-checked); HTTP is stateless only; GUI clients (Claude Desktop/Cursor/OpenCode), TLS proxy and Docker Compose untested (direct `docker build`/`docker run`); host SDK client Node 22 vs containers Node 24. Docs updated: `docs/guide/mcp.md` and `docs/de/guide/mcp.md` (Docker stdio, verification status), CHANGELOG EN/DE `[Unreleased]` MCP documentation entry extended.

### Integration of `main` (v0.45.4) into `feat/mcp-server` — in progress

Local merge of origin/main 2fa5167 (uncommitted, not pushed). Root version stays 0.46.0; lockfile regenerated once with pnpm 11.0.9 from main's lock (`pnpm install --lockfile-only --ignore-scripts`); `mcp/Dockerfile` and publish/CI workflows aligned to Node 24.22.1 (pinned digest + version assertion). Verification pending; no fresh full test pass is claimed.

MCP undo scope (hardened): limited MCP undo supports only site update and create/update of VLAN, network, IP allocation and IP range; no delete restoration for any entity, and no switch/LAG/site-create/device-category/import/credential/settings undo. Update entries with missing or malformed snapshots are refused; preview + `expectedUndoToken` confirm re-reads the admin role at execution, and the state precondition plus write run in one transaction (stale → 409, invalid snapshot → 422). Focused: 47 tests, 17 of them undo (run under host Node 22 only). Independent review and full Node 24 checks are PENDING; no final completion is claimed.

### Node 24 LTS migration (v0.45.4)

Date: 2026-10-23 — implemented on `fix/node24-lts` from `main` c99d839 (v0.45.3). Not committed, pushed or deployed.

- Both Docker stages: `node:22.23.4-alpine` → `node:24.22.1-alpine@sha256:06d7adf3e0ef61a13f1d28682726366f97a15aa1888c934d3ecec86c33918b53` (multi-arch amd64/arm64/s390x, Alpine 3.24), with runtime `node --version` assertions updated to v24.22.1. CI and docs workflows: `setup-node` `node-version` 22.23.4 → 24.22.1 (action versions and pnpm 11.0.9 unchanged). Installation docs/README/infra spec name Node 24 LTS.
- No dependency, lockfile, `minimum-release-age` or SQLite upgrade claim; `better-sqlite3` 12.11.1, Prisma 7.9.0 and Nuxt 4.6.1 unchanged.
- Verification (local, not committed; logs in `/tmp/opencode/node24-checks/{run,run2,run3,docs-with-git}.log` and artifacts in `/tmp/opencode/node24-verify`):
  - Docker (Compose with a private override, disposable data, own project and image `ezswm-node24-verify:0.45.4`): build with `--pull --no-cache` passed on the pinned digest. The container ran as UID/GID 1000 with Node v24.22.1 on Alpine 3.24.3; `/api/health` reported version 0.45.4 and `database_ok: true`. The native `better-sqlite3` addon loaded through the Prisma 7.9.0 adapter and reported SQLite 3.53.2 (Node's builtin SQLite reports 3.53.4 — expected difference). 16 migrations were applied, 4 scoped guards present, `quick_check` ok. First-admin setup, API login and a synthetic site write succeeded, and the site and a fresh login survived a container restart. Own container and network were removed.
  - Node 24 toolchain (ephemeral `node:24.22.1-alpine` pinned-digest containers, pnpm 11.0.9 via corepack, no lockfile or dependency changes): `pnpm install --frozen-lockfile` exit 0; ESLint (`--max-warnings=0`) exit 0; Vitest 85 files / 1188 tests passed; `nuxt typecheck` exit 0. These were not all green on the first try: the first run had ESLint and Vitest fail because `.nuxt` had not been generated yet (typecheck created it), and the first Vitest rerun failed because `corepack enable` was missing from my script. Both were environment mistakes, corrected by reruns; no code was changed.
  - Docs: VitePress 1.6.4 build passed in 24.04 s (chunk-size warning only). The first attempt failed with `spawn git ENOENT` because the Alpine image has no git; the passing run installed git only inside a throwaway container and mounted this worktree's git metadata read-only (the whole shared repository metadata was visible to that container; nothing was written or logged from it).
- **Not verified:** CI on GitHub, browser/OIDC flows, and multi-arch (arm64/s390x) images; amd64 only was run locally.


### Nuxt security update (v0.45.3)

Date: 2026-10-22 — implemented and verified locally on `fix/nuxt-security-update` from `main` a237f2b (v0.45.2). Not committed, pushed or deployed; production and staging unchanged.

- `nuxt` 4.4.8 → 4.6.1, `@nuxt/ui` 4.9.0 → 4.11.3, `@nuxtjs/i18n` 10.4.1 → 10.6.0; publish dates verified (2026-10-09, 2026-10-01, 2026-07-30) and all older than the unchanged 7-day `minimum-release-age=10080`. Nuxt 4.6.2 and UI 4.12.0 were deliberately not used (underage). Root version 0.45.3; Node 22.23.4 pin, Prisma 7.9.0, better-sqlite3 12.11.1, TypeScript 6.0.3 unchanged.
- Lockfile regenerated once with pinned pnpm 11.0.9; large transitive churn expected from the Nuxt release line (261 added package keys, 4879 changed lines), including Nuxt/UI/i18n peer and tooling updates; no unrelated direct dependency bumped.
- Additional dependencies now included: `yaml` 2.9.0 → 2.9.1 and `zod` 4.4.3 → 4.6.7, exact-pinned and verified eligible (published 2026-09-11 and 2026-10-12). The lock was refreshed with the same pinned pnpm and unchanged minimum release age. Only the existing YAML parser (`device-library/device.get.ts`) and the existing Zod request schemas are affected; no rules, payloads or lifecycle behavior changed.
- Typed-route breakage surfaced as `TS2321 excessive stack depth` at `$fetch` calls. Fixed with explicit return generics (no `any`, `@ts-ignore` or disabled checks) in `AppHeader.vue` (global search), `LibraryImport.vue` (device search + preview, also removing an `as` cast) and `sites/[siteId]/index.vue` (dashboard stats). Runtime, i18n and layout unchanged.
- Local evidence for the combined tree: lock regeneration plus `pnpm install --frozen-lockfile` passed with pinned pnpm 11.0.9, Prisma Client 7.9.0 generated, `nuxt prepare` exit 0 and `pnpm typecheck` exit 0; focused tests passed: validators, deviceLibrary, customDeviceTypesBackend, changelog and versionLatest (5 files / 310 tests).
- Final combined-tree parent verification: 85 test files / 1188 tests, ESLint with zero warnings/errors and Nuxt production build all passed after the YAML/Zod additions (logs `/tmp/opencode/nuxt-combined-{tests,lint,build}.log`).
- Final combined-tree Docker validation: Compose build with `--pull --no-cache` passed; image `nuxt-secverify:0.45.3-combined` (`5c0cacec8040bf6ac6c94af7dd633e10593eb34634970e6587c21d8fbf182dcf`) ran as UID/GID 1000 with Node 22.23.4, Prisma adapter 7.9.0 and SQLite 3.53.2. Installed direct dependencies resolved to YAML 2.9.1, Zod 4.6.7 and the selected Nuxt/UI/i18n versions; a separate transitive YAML 2.9.0 remains in the lockfile. Health reported version 0.45.3 and `database_ok: true`; separate checks confirmed 16 applied migrations, no unfinished migrations, four scoped guards and database integrity. A synthetic setup/site write survived a restart and fresh login. Own container/network were removed; parent independently checked the post-restart health artifact and absence of those resources. Logs: `/tmp/opencode/nuxt-combined-docker-*.log`.
- Not checked: browser/UI, interactive i18n, OIDC, import/backup flows, existing staging data and GitHub CI. Docker validation covered a single amd64 image and disposable data only; no claim of complete user-flow verification.
- Exposure specifics were not independently proven; no active exploitation is claimed.

### Previous: Dependency security updates (v0.45.2)

Date: 2026-10-22 — implemented and verified locally on `fix/security-dependency-updates` (base `origin/main` 9db7456 / v0.45.1); not committed, pushed, merged, PR-closed or deployed.

- Dependencies: Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-better-sqlite3`) updated together 7.8.0 → 7.9.0, `marked` 18.0.6 → 18.0.7 (now exact-pinned), `tailwindcss` 4.3.2 → 4.3.3; root version 0.45.2. `better-sqlite3` stays at 12.11.1 with its bundled SQLite 3.53.2 (adapter requires `^12.6.0`); no override was added and no SQLite upgrade is claimed. Major/Nuxt/dev updates remain deferred in separate groups; no Dependabot PR was closed.
- Container/CI: both Docker stages use Node 22.23.4 on Alpine with a pinned digest and a runtime version assertion; build workflows pull base images; `setup-node` v7 with exact Node 22.23.4 is used in CI and docs; Dependabot checks Docker images weekly.
- Lockfile regenerated once with pinned pnpm 11.0.9 under the unchanged `minimum-release-age=10080`. Churn is limited to the five direct bumps, Prisma 7.9.0's tooling closure (pglite/pglite-socket/pglite-tools patch bumps, `@prisma/streams-local` dependencies) and peer-suffix keys.
- Local checks passed: `pnpm install --frozen-lockfile`, Prisma Client generation 7.9.0, `prisma validate`, `pnpm typecheck`.
- Full validation passed: 85 test files / 1188 tests, ESLint with 0 warnings/errors and Nuxt production build exit 0 (logs `/tmp/opencode/security-deps-{tests,lint,build}.log`).
- Isolated image `ezswm-secverify:0.45.2` built with `--pull --no-cache` (`a48576fcc56176a529b3622c32ed47a5e35079f3823115f67b22810e1a2985e5`). Runtime: Node v22.23.4, Prisma 7.9.0, adapter SQLite 3.53.2 (Node's builtin SQLite reports 3.53.4 — expected difference). `/api/health` reported version 0.45.2 and `database_ok: true`; separate migration checks confirmed 16 applied migrations, none pending. A synthetic API user/site write survived a restart, the integrity check passed, and the container ran non-root (UID 1000). Own container/network were removed; cleanup and `docker ps` were verified.
- Not performed: GitHub CI runs and any production/staging checks. Production and staging are unchanged; no real user data was inspected.
- EN/DE changelogs updated. User guides needed no change because there is no new user-facing workflow.


### Previous: Scoped network and IP uniqueness fix (v0.45.1)
### MCP Stage 4 (write tools, free IPs and limited undo) — in progress

Date: 2026-10-22 — local work on `feat/mcp-server`; not pushed or published.

Scope: plan slice A4/A7 plus the Part-B write allowlist. `GET /api/networks/:id/free-ips?count=n` (viewer-safe, 1–100, interval-merge over allocated/reserved, `/31`//`32` include network/broadcast, 404 unknown, advisory) is new. `GET /api/activity/mcp` returns a sanitized bounded activity DTO (actor display, action, entity, undoability with reason — no raw state) for API tokens; raw `/api/activity` and dashboard stats stay token-blocked. `POST /api/activity/mcp/:id/undo` implements the two-phase contract (preview, `confirm=true` + `expectedUndoToken`, stale 409 with fresh preview, atomic state re-check, role re-read at execution) and supports undoing recent VLAN/network/IP-allocation/IP-range create/update/delete actions plus site updates; creating is undone by a guarded delete (A5 impact preview); everything else is 422 not-undoable. The `requireAdmin.ts` API-token allowlist gains exactly `GET ^/api/activity/mcp$` and non-GET `^/api/activity/mcp/[^/]+/undo$`. The `ezswm-mcp` package registers 22 write tools (switch create/update, port single/bulk, VLAN/network/IP-allocation/IP-range/LAG CRUD incl. `delete_remote`/`reset_ports`, device-type create/update, `import_documentation_data`) plus `find_free_ip`, `list_activity` and `undo_activity`; site create/delete, switch delete, patch panels and category deletes are deliberately not exposed.

Verification so far: focused suites green — free IPs + MCP activity undo 22/22 (h3 harness, real token flow; test fix: bearer secret is `.token.token` wrapper; real bug fixed: `undo.post.ts` import depth `../../../../` after a previous 500 on every undo) and `mcp/` 42 tests (config/HTTP/read/write in-memory + fetch-mock, 409 fresh-preview surfacing). Remaining parent checks: root full suite, Nuxt typecheck, root eslint, `mcp/` tsc/vitest/build after Lane C tool additions, docs VitePress build. No registry write, deployment or production access is authorized by this slice.

### MCP Stage 3 (packaging and client documentation) — in progress

Date: 2026-10-22 — local work on `feat/mcp-server`; not pushed or published.

Scope: standalone Docker packaging, artifact/version checks and explicit reusable release wiring are being implemented. EN/DE MCP guides now document source builds, Claude Desktop/Cursor stdio configuration, OpenCode V2 `mcp.servers`, hosted HTTP configuration and remote custom headers. User-guide links and both localized navigation sidebars point to the new guides. No installed client configuration is modified.

Security boundary: hosted client credentials currently use a static MCP-side allowlist, not an ezSWM token lookup. Their app-side expiry/revocation is not enforced by that allowlist; rotation requires MCP configuration changes and restart. All clients use the one upstream principal. The guides state these limits explicitly and do not claim OAuth or per-client attribution.

Verification complete: all ten EN/DE JSON examples parse; VitePress build passed (29.18 seconds; bundle-size warning only). `mcp/` typecheck and 33 tests green; `npm pack` smoke produced `ezswm-mcp-0.46.0.tgz` with a working bin (exit 1 with the expected `EZSWM_URL` error). Root eslint, Nuxt typecheck and the full suite (90 files, 1304 tests) pass. The MCP Docker image builds `--no-cache`, runs as `node`, exits 1 with a readable error without `EZSWM_URL`, and over HTTP returns 401 unauthenticated/wrong token, 403 on a bad Host header, and a valid JSON-RPC initialize result with a correct Accept header. The app dev compose image builds `--no-cache` and reports `{"status":"ok","version":"0.46.0","database_ok":true}` (host port 3000 was occupied by an unrelated local process; the check ran on port 3100 and a root-owned auto-created `data/` bind needed `chown 1000:1000` — environment only, no code change). No registry write, deployment or production access is authorized by this slice. `find_free_ip`, write tools and undo remain outside scope.

### MCP Stage 3 (HTTP transport) — Streamable HTTP slice

Date: 2026-10-21 — implemented and verified locally on `feat/mcp-server`; uncommitted. Follows the stdio core slice below.

Scope: `mcp/src/http.ts` adds a stateless Streamable HTTP transport (SDK 1.32.1, no new dependencies, `sessionIdGenerator` omitted, `enableJsonResponse: true`) on path `/mcp`, one `McpServer` + transport per request. HTTP mode is strictly opt-in via `PORT`; without `PORT` the package keeps stdio (path unchanged and still tested). Default bind is loopback `127.0.0.1`; a non-loopback `HOST` is refused unless `EZSWM_HTTP_ALLOW_REMOTE_BIND=true` plus non-empty `EZSWM_HTTP_ALLOWED_HOSTS` and `EZSWM_HTTP_ALLOWED_ORIGINS` allowlists are set. Client auth reuses the ezSWM Bearer scheme: every request needs a token from `EZSWM_MCP_AUTH_TOKEN` (comma list) or `EZSWM_MCP_AUTH_TOKEN_FILE`; no unauthenticated mode exists, tokens must use the `ezswm_` prefix and differ from the upstream `EZSWM_TOKEN`. Request gate order: Host (case-insensitive allowlist, missing → 403) → Origin (validated when present, `URL.origin` normalized, unknown → 403) → path (404) → Bearer (generic 401, token never echoed); token comparison uses SHA-256 digests plus `timingSafeEqual` over all candidates (no early exit). SIGINT/SIGTERM close the listener then per-request transports (5s force-exit timer). `config.ts` grew `HttpConfig`/`McpConfig.http`; `index.ts` now selects transport instead of refusing `PORT`.

Verification: `mcp` `tsc --noEmit` exit 0; vitest 2 files / 24 tests passed (15 stdio + 9 new HTTP: unauthenticated GET/POST 401, wrong token 401, Host/Origin/path checks via raw `node:http`, loopback default binding, startup refusals for missing client token / non-loopback without opt-in / missing allowlists / malformed-duplicate tokens, real SDK StreamableHTTP client↔server round trip with Bearer returning stubbed `list_sites` data); build emitted `dist/http.js`. Process smoke on `PORT=18777`: unauth 401, wrong token 401, bad Origin 403, SIGTERM exit 0 with `shutting down`. Note for hand-testers: a valid-token curl without both `Accept` types gets SDK-spec 406, not an auth failure. Not verified: live TLS/reverse-proxy behavior (a proxy rewriting `Host` needs that name in `EZSWM_HTTP_ALLOWED_HOSTS`), Docker image, CI wiring, release workflow, client-config docs, `find_free_ip`, root full-suite/lint/build (parent runs next).

### MCP Stage 3 (core) — stdio package and read tools

Date: 2026-10-21 — implemented and verified locally on `feat/mcp-server`; uncommitted. This is the core slice only.

Scope: new `mcp/` pnpm workspace package `ezswm-mcp` (Node >= 20, exact pins `@modelcontextprotocol/sdk` 1.32.1, `zod` 4.4.3, `@types/node` 26.1.1) with a stdio transport and the plan's read tools. Every tool is a thin mapping onto an existing REST GET route; authentication stays the existing API-token Bearer middleware and authorization stays the existing role + API-token policy in the app (no duplicated business logic, no new endpoints). Startup validates `EZSWM_URL` (HTTPS, loopback/LAN opt-in for HTTP, no credentials in the URL), `EZSWM_TOKEN`/`EZSWM_TOKEN_FILE` (`ezswm_` prefix), and refuses `PORT` mode because the hosted Streamable HTTP transport with its separate client auth and Origin/Host contract is a later slice. The upstream token is only read from server-side env/file and is never returned to clients; errors are mapped to readable messages (401 advises regeneration, 403/404/409/429/5xx, timeouts, non-JSON) and redirects are refused so the credential is never forwarded.

Tools (read-only, viewer-capable): `list_sites`, `get_site`, `list_switches`, `get_switch`, `list_vlans`, `get_vlan`, `list_networks`, `get_network` (allocations/ranges capped at 100 with `more_available`), `list_ip_allocations`, `list_ip_ranges`, `list_lags`, `list_device_types`, `get_settings`, `subnet_info`, `search`, `export_documentation_data` (sanitized A6 export, exact entities only). `find_free_ip` is not implemented because the A4 `/api/networks/:id/free-ips` endpoint does not exist yet.

Verification: `mcp` package `tsc -p tsconfig.json` build and `tsc --noEmit` typecheck exit 0; package vitest 1 file / 15 tests passed (config validation, HTTP client/auth header/error mapping, tool surface and caps, real in-memory MCP client-server call, error passthrough without token leakage). Startup smoke: missing env exits 1 with a readable stderr message, `PORT` set exits 2 with the explicit not-yet-supported message. Not verified here: Streamable HTTP, Docker image, CI/release workflow, client-config docs, `find_free_ip`, and root full-suite/lint/build (next slice/parent).

### MCP Stage 1 — API-token foundation (v0.46.0)

Date: 2026-10-21
Stage: Implemented and locally verified on `feat/mcp-server`; uncommitted. This stage provides application-side authentication, not the standalone MCP package or its tools.

Scope: additive `ApiToken` migration with hashed secrets, per-user unique names, atomic ten-token limit and cascading user deletion; local-account JWT self-service and explicit admin JWT token-management routes; once-only token display in the existing Account tab with EN/DE labels; optional expiry, revocation and revoke-all. Authentication preserves explicit credential provenance, reads current roles from the database and enforces the approved API-token route restrictions. Existing logged write routes use a shared attribution helper; previously unlogged writes remain unlogged. JSON exports exclude token rows/hashes, and full restore deletes all existing API tokens without restoring payload token rows. Password changes intentionally do not revoke tokens. Raw SQLite snapshots remain sensitive and can contain token hashes.

Verification: 86 test files / 1,257 tests passed (`/tmp/opencode/mcp-stage1-unit-final.log`), as did final raw Nuxt typecheck, full ESLint and `git diff --check`. Independent OpenAI Luna static security review found no blocking issue in the checked Stage 1 scope; it is not a complete audit of every REST route. Production build and isolated development health passed. The first browser run found incorrect translation namespaces; those were corrected and a bilingual key-resolution regression added. A subsequent run found an incorrect test-only token-length expectation, corrected to the approved `ezswm_` plus 32-character random suffix. After explicit approval to resume, the original browser flow passed (1/1, 17.5 seconds), covering real local Admin/Viewer self-service in English/German and mocked OIDC UI gating; real OIDC token rejection is covered by backend tests. Evidence: `/tmp/opencode/mcp-stage1-browser-en-iwxr9gt8/`. The browser test asserts no unexpected page/console errors and disables screenshots/traces for secret handling.

Docker: final isolated `compose.dev` no-cache build and runtime passed (`/tmp/opencode/mcp-stage1-docker-dg592shw/`). All 16 migrations applied; health reported version 0.46.0, `database_ok: true` and `/app/data`; UID/GID were 1000. Owned test containers/networks and development/browser processes were stopped; other running containers and shared staging data were unchanged.

Limits and next gate: Chromium only, no Safari or physical-device test. API tokens retain the documented broad REST access outside explicit denials; there is no full tool-level allowlist at the API boundary. No MCP package, hosted transport, safe-delete contract, sanitized import/export or undo implementation is included. Those remain later stages. No commit, push, merge or deployment was performed for this stage.

### Scoped network and IP uniqueness fix (v0.45.1)

Date: 2026-10-21 — implemented and verified locally; not committed or deployed.

- Network uniqueness uses canonical IPv4 CIDR + site + VLAN; NULL is the shared untagged scope within a site. IP allocations are unique within their network. Different sites/VLANs may reuse subnets and IPs; non-identical overlapping CIDRs remain allowed.
- SQLite write guards preserve existing duplicate rows without a backfill or automatic cleanup. Unchanged keys and unrelated updates remain possible; new conflicting writes return 409. Restore and legacy migration preflight reject conflicting payloads without wiping existing data or deleting source files.
- VLAN deletion refuses conflicting SET NULL changes atomically. Management-IP synchronization is site-scoped, skips ambiguous new targets, and cleans up only exact old IP/name-marker ownership in the old site. Site changes with an unchanged IP are covered. Network undo recreation canonicalizes the subnet.
- Independent code review findings were corrected and covered by focused tests, including live FK/trigger rollback, cross-site VLAN references, management-IP moves, and trigger error mapping. No additional independent review pass followed those corrections.
- Final checks passed: 85 test files / 1188 tests, full ESLint, raw Nuxt typecheck, production build and whitespace validation. Evidence: `/tmp/opencode/scoped-network-final-{unit,lint,typecheck,build}.log`.
- Isolated dev and no-cache Docker build/runtime checks passed on 0.45.1 with `database_ok: true`. All 16 migrations and four guard triggers were present; Docker used `/app/data` and UID/GID 1000. Owned runtimes were stopped and unrelated running container IDs were unchanged. Evidence: `/tmp/opencode/scoped-network-final-20261021T105120Z/` and `/tmp/opencode/scoped-network-docker-ftkows96/`.
- EN/DE changelogs and user guides plus backend/data-model specifications were updated. No browser/UI check was run for this backend-only change. Real user databases were neither inspected nor repaired. Existing same-target management-allocation overwrite behavior is unchanged.
- MCP work remains paused at local commit `548d463`; original worktrees and the test domain were not changed.

### Previous: VitePress brand repetition refinement (docs-only)

Date: 2026-10-21 — follow-up after PR #310

Reduced repeated branding without changing the home hero copy: the header keeps the full theme-aware app logo and shows only “Docs” beside it; the hero now uses the app's existing green switch-symbol favicon instead of repeating the wordmark. Native VitePress image handling keeps the configured base path. `siteTitle` changes only visible navbar text; EN/DE document titles remain unchanged.

- Matching EN/DE changelog entry updated under `[Unreleased]`.
- Validation: `pnpm docs:build` and `git diff --check` passed (build reported the existing missing root `.nuxt/tsconfig.json` warning and large-chunk warning). Built EN/DE pages preserve their document titles, show only `Docs` beside the full theme-aware header logo, and reference the hero symbol at `/ezswm/favicon.svg`. Local preview served both pages and the hero/favicon/light-logo/dark-logo SVGs with HTTP 200 and SVG MIME types. Headless Chromium checked EN/DE in light/dark: hero shows symbol only, heading/tagline remain unchanged, logo variants match theme, no page/console errors, and 320px mobile has no horizontal overflow. Screenshots: `docs/.vitepress/dist/brandrepeat-{en,de}-{light,dark}.png` and `docs/.vitepress/dist/brandrepeat-{en,de}-mobile-{light,dark}.png`; owned preview stopped.

### Current app branding in VitePress docs (docs-only)

Date: 2026-10-21 — follow-up to Issue #309

Fixed the home-hero logo rendering reported after Issue #309: the custom theme inserted root-absolute `<img>` paths, which ignored VitePress `base: '/ezswm/'` and left the image broken. Both home pages now use VitePress' native `ThemeableImage` light/dark form, whose `VPImage` applies `withBase`; the hero `ezSWM` name is solid logo green (`#00BB50`) instead of a blue-green gradient. Existing nav branding stays native and theme-aware. No app code, version, dependencies or runtime changed.

- Documentation assets are exact copies of `public/logo.svg`, `public/logo-dark.svg` and `public/favicon.svg`.
- Matching EN/DE changelog entry is updated under `[Unreleased]`.
- Validation: `pnpm docs:build`, `git diff --check`, and byte comparisons for all three copied assets passed. Generated EN/DE HTML uses `/ezswm/logo.svg` and `/ezswm/logo-dark.svg`. The locally served `/ezswm/` preview returned 200 for both pages and all logo/favicon SVGs (SVG MIME type). Headless Chromium reviewed EN/DE in light/dark: each active logo loaded at 2172px width with the accessible name, the `ezSWM` heading computed to `rgb(0, 187, 80)`, and no page/console errors occurred. Screenshots: `docs/.vitepress/dist/brand-{en,de}-{light,dark}.png`; the owned preview was stopped. Build warnings: missing root `.nuxt/tsconfig.json` base config and large chunk.

### SQLite storage documentation correction (docs-only)

Date: 2026-10-21

Corrected stale "database-free / JSON files / atomic temp-rename" claims after the SQLite/Prisma migration. No application code, version or runtime changes.

- Public landing pages (EN/DE) describe embedded SQLite via Prisma without an external database server; JSON remains an exchange/backup format.
- FAQ and installation notes distinguish app-managed JSON backups from raw SQLite snapshots, which require the app to be stopped before copying the whole data directory, including any WAL/SHM files.
- Removed the obsolete `users.json` password-recovery advice; no database-editing recovery procedure is introduced.
- Matching EN/DE changelog entries are under `[Unreleased]`.

Validation: `pnpm docs:build` and `git diff --check` passed; current storage wording reviewed against the schema, entrypoint and compose configuration. Backup commands were reviewed, not executed. App/Docker builds were not repeated for this documentation-only change.

### Issue #302 — switch management links (v0.45.0)

Date: 2026-10-20
Stage: Implemented and locally verified on `feat/switch-management-links`, including production browser, Docker and isolated development-server checks. Prepared as a publication checkpoint; merge and deployment require separate approval.

Scope: Migration `20261022120000_switch_management_links` (additive: `management_protocol` TEXT NOT NULL DEFAULT 'https', `management_url` TEXT NULL), Zod schemas (`https|http`; URL http(s), trimmed, ≤2048, no credentials/control chars; `null` clears, omission preserves), repository create/update/duplicate, entity import (blank/missing → defaults, unsafe rows rejected per row), backup restore (older backups default; tampered values rejected with 400 before any write), CSV export/templates. Public token view and global search unchanged. Version 0.44.0 → 0.45.0.

Verification: `tests/switchManagementLink.test.ts` (22 tests, isolated migrated SQLite) passed. Fresh `prisma migrate deploy` applied all 15 migrations; a populated upgrade (14 migrations + legacy switch row, then the new SQL) yielded `https`/NULL; `prisma migrate diff` reported no schema drift. See final report for lint/typecheck results. No staging/shared data touched.

Frontend: Switch create/edit forms expose protocol and optional URL override. Shared safe URL resolution supplies separate external links in detail and grid/list views without nesting interactive controls. EN/DE labels, user guides, edit-payload/helper tests and the CI browser regression are included.

UI follow-ups: the detail info bar places the green external-link icon directly beside Management IP. Anchor remains a sibling of the disclosure button; tooltip and accessible name reuse the localized management-link label. The overview link now sits in the top SwitchCard action toolbar; hover, keyboard focus and touch reveal it, and viewers see it without admin-only actions.

Verification: focused ESLint, raw `nuxt typecheck`, EN/DE locale JSON parsing and `git diff --check` passed. One isolated dev-browser attempt used a fresh 15-migration SQLite database and loopback port; the create POST succeeded, but the page navigated to the new detail route and then returned to Create before the regression could continue (1 failed, 51.6 s). The owned server was stopped. Evidence: `/tmp/opencode/ezswm-management-icon-st3mos02/`. Parent production-browser recheck remains pending; no staging or shared data was touched.

Overview toolbar refinement: management icon moved from card information rows into the upper action toolbar. Scoped ESLint, raw `nuxt typecheck`, EN/DE locale JSON parsing and `git diff --check` passed. Final production recheck supersedes the pending browser checks above: fresh `pnpm build` passed, followed by the updated original regression once each in EN (16.6 s) and DE (16.2 s), including toolbar placement, hover visibility and viewer touch visibility. Evidence: `/tmp/opencode/ezswm-302-final/ui2-{build.log,browser-en.out,browser-de.out}` and private browser directories `ezswm-302-final-en-vbajpj02` / `ezswm-302-final-de-9zfa2e89`. Source hashes were unchanged during verification. Chromium only; no physical-device, Safari, full-suite or Docker rerun for these UI refinements. Refinements remain uncommitted and are not deployed.

Final verification: raw `nuxt typecheck`, full ESLint, 83 test files / 1,163 tests and `pnpm build` passed. The initial browser runs exposed incorrect localized test selectors; only those selectors were corrected, with product files byte-identical. The original production browser regression then passed in English and German (1/1 each), covering create/update/clear, detail and grid/list links, keyboard navigation and viewer access, with captured console/page-error assertions passing. Evidence: `/tmp/opencode/ezswm-302-final/` and `/tmp/opencode/ezswm-302-final-{en-rax02o5j,de-8jqrsxz6}/`.

Docker: isolated `compose.dev` no-cache build and runtime passed; all 15 migrations applied, health reported version 0.45.0 and `database_ok: true`, and the container ran as UID 1000. Its container/network were removed and other running containers stayed unchanged. Evidence: `/tmp/opencode/ezswm-302-docker-2oswwkpw/`.

Development-check history: the initial `pnpm dev` attempt exited because another Nuxt development server already owned the shared `.nuxt` lock. That unrelated process was not stopped and the lock was not bypassed; evidence is `/tmp/opencode/ezswm-302-dev-zjo3m4_f/`. Safari and physical-device behavior were not checked. No management target was contacted, and no staging data, tunnel, commit, push or deployment was changed.

A separately approved source-copy attempt stopped before migrations or dev startup: pnpm rejected the symlinked dependency directory with `ERR_PNPM_ABORTED_REMOVE_MODULES_DIR_NO_TTY`. No modules were removed, no dev process started and original source hashes were unchanged. The copy's verified path is `/tmp/opencode/ezswm-302-devcopy-RDQzlo/` (an earlier report transcribed its suffix incorrectly).

Final approved development check: direct installed Prisma and Nuxt binaries ran from that copy with a private database, explicit copy root and unused loopback port, without pnpm dependency verification or a lock bypass. All 15 migrations applied; health returned version 0.45.0 and `database_ok: true`. Nuxt used the copy's own `.nuxt`; its owned process group was stopped, foreign dev processes remained untouched and original source hashes were identical. Evidence: `migration2.log`, `dev2.log` and `health2.json` in the copy directory. A mistyped-path invocation exited before starting commands; the actual dev check ran once and passed.

### Subnet edit — clear VLAN association

Date: 2026-10-20
Stage: Small user-approved bug fix for the existing PR #304 (`feat/custom-device-types`, version 0.44.0).

Scope: The subnet edit selector now has a translated **No VLAN / Kein VLAN** option using the `_none` sentinel; saving maps it to `null`. Existing VLAN selections and other subnet fields remain unchanged. The create form and backend were not changed.

Verification: Read-only review confirmed `updateNetworkSchema` accepts `vlan_id: null`, the PUT route passes parsed data through, and `networkRepository.update` persists null and returns the network without a VLAN. The nullable-VLAN validator test passed (1/1), network repository tests passed (14/14), scoped ESLint passed, EN/DE labels were verified (`No VLAN` / `Kein VLAN`). A fresh `pnpm build` passed with the existing non-blocking large-chunk warning. The focused Playwright regression passed once against that production build and a fresh private SQLite database; it verified the null PUT, unchanged subnet fields, no-VLAN state after reload, and reassignment after reload, with no captured browser console or page errors. All 14 migrations applied; health reported version 0.44.0 and `database_ok: true`. Evidence: `/tmp/opencode/ezswm-subnet-vlan-1xje78am/`; owned loopback server was stopped. CI typecheck then failed (TS2322): `useNetworks.update` typed its body as `Partial<Network>`, which rejects `vlan_id: null`. The earlier local "pass" was a false negative: `pnpm typecheck` run through the `rtk` output filter reported "No errors found" while raw `nuxt typecheck` / `vue-tsc -b --force` reproduced the error on the same tree. Fixed by typing the update payload as `Omit<Partial<Network>, 'vlan_id'> & { vlan_id?: string | null }` (response model unchanged); raw `nuxt typecheck` now exits 0. No Docker build/runtime was rerun and no staging runtime or shared data was touched.

### Issue #305 — compact site switcher spacing

Date: 2026-10-19
Stage: Small sidebar correction for the existing PR #304 (`feat/custom-device-types`, version 0.44.0).

Scope: Reduced the site switcher's vertical padding from `py-2` to `py-1`. No navigation behavior, text or accessible control changed.

Verification: Reviewed the Issue #305 screenshot (336×146): its first site-switcher control is compact between the logo row and navigation, matching the `SiteSwitcher.vue` wrapper targeted by the reported selector. Fresh `nuxt prepare`, `pnpm typecheck`, and scoped ESLint passed; a fresh production build passed with the existing non-blocking large-chunk warning. An isolated Chromium run against that fresh 0.44.0 build used a private database, applied all 14 migrations, and reported `database_ok: true`; the focused navigation regression passed and verified 4px top/bottom padding. Evidence: `/tmp/opencode/ezswm-ui-305-306-prod-nx3h0k7k/`. An earlier isolated dev attempt stopped before auth/browser because its health response was empty/non-JSON; its process was terminated. The unrelated `localhost:3000/api/health` probe returned 404. No staging runtime or data was touched.

### Issue #306 — switch-group header whitespace toggles expansion

Date: 2026-10-19
Stage: Small switch-list interaction correction for the existing PR #304 (`feat/custom-device-types`, version 0.44.0).

Scope: Switch-group headers, including the ungrouped section, now toggle on clicks in their blank area via `@click.self`. The existing expand button remains the accessible keyboard control; the drag handle uses `@click.stop.prevent` so dragging never toggles the group. Added a focused Playwright regression for whitespace click, Enter/Space and drag behavior.

Verification: Fresh `nuxt prepare`, `pnpm typecheck`, and scoped ESLint passed; a fresh production build passed. An isolated Chromium run against that fresh 0.44.0 build used a private database, applied all 14 migrations, and reported `database_ok: true`; both focused regressions passed (2/2, 6.4 s), including header whitespace/Enter/Space/drag behavior. Evidence: `/tmp/opencode/ezswm-ui-305-306-prod-nx3h0k7k/`. No staging runtime or data was touched.

### Issue #301 follow-up — disabled built-in categories and safe custom deletion (verified final, uncommitted)

Date: 2026-10-19
Stage: Issue #301 extension (branch `feat/custom-device-types`, existing PR #304, same prepared version 0.44.0). Backend and UI are integrated and verified locally; publication and staging status are tracked in the PR and operational evidence rather than this document.

Scope: `AppSettings.disabled_builtin_device_types` is a JSON-string column defaulting to `[]` (migration 14). Only the nine immutable built-in keys are accepted, at most nine, unique; `GET /api/settings` exposes the list and omission in `PUT /api/settings` preserves it, so a General settings save cannot reset it. The existing admin role policy applies to that PUT (viewers get 403). Disabled built-ins are rejected for new allocations while unchanged/legacy values remain accepted; custom deactivation behaves as before. `GET /api/device-types` now adds `usage_count` for every row via one grouped count; create/update return concrete counts (0 for create). `DELETE /api/device-types/:id` is admin-only: unknown/builtin ids 404, unused rows 204, referenced rows 409 with `data.code = DEVICE_TYPE_IN_USE` and `usage_count`, no mutation. The check and delete share a transaction, and allocation create/update validate the category in the same transaction as the write; update re-reads the current value inside the transaction to prevent a stale "unchanged" bypass. Activity logging matches the existing category routes. Settings provides admin-only built-in disable/enable, custom rename/deactivate/delete with usage-aware delete confirmation.

Restore/import: full backups and inventory exports carry the new settings column. Restore validates only built-in keys (unique, max nine), normalizes older backups without the field to `[]`, and rejects malformed/tampered settings before any write; existing custom-type and legacy raw import behavior is unchanged.

Evidence: focused backend suite `tests/customDeviceTypesBackend.test.ts` passed 16/16, including viewer settings/DELETE 403, built-in toggle persistence and unknown/duplicate 400, unchanged disabled assignment, re-enable, unused/referenced/missing delete, a delete-vs-assignment concurrency invariant, current/legacy/tampered restore, both exports, and the delete activity path. Scoped ESLint passed; `tsc -p .nuxt/tsconfig.server.json --noEmit` passed. `prisma generate` passed. Private-DB evidence: fresh `migrate deploy` applied 14 migrations with column default `'[]'`; a 13-migration database with an existing `AppSettings` row (`app_name = KeepMe`) and a site retained both after applying only migration 14, with the setting defaulting to `[]` and 14 finished migrations. Evidence: `/tmp/opencode/ezswm-301-cont-20261019T204827Z/`.

Final verification: the frozen tree passed whole-project lint and typecheck and the full suite (82 files / 1130 tests). A production build completed (`/tmp/opencode/tab301-final-20261019T205459Z/build.log`). The original `tests/e2e/device-types.spec.ts` passed once each in English and German against separate private fresh-migrated production runtimes (version 0.44.0, `database_ok: true`) with real console/page-error assertions: `/tmp/opencode/tab301-prod-categories-en-d3gns1ii` (1 pass, 23.3 s) and `/tmp/opencode/tab301-prod-categories-de-okzeuclq` (1 pass, 22.3 s), logs in `browser-en.log` / `browser-de.log`. A no-cache `compose.dev.yaml` build and isolated runtime passed: 14 migrations, health 0.44.0 with `database_ok: true`, runtime UID 1000, healthy owned container removed, unrelated container identities unchanged (`/tmp/opencode/tab301-docker-r04t5fi6`). An isolated `pnpm dev` with a private SQLite database reported 0.44.0 and `database_ok: true`; its owned process group was terminated (`/tmp/opencode/tab301-dev-3jukyevx`). All 488 tracked/untracked source hashes were unchanged before and after the build (`source-before.sha256`).

CI correction (2026-10-19): published PR #304 CI reported TS2322 because the category-settings retry click passed its `MouseEvent` to a function whose optional boolean controls whether General settings are replaced. The click now calls the function without forwarding the event, preserving its default `false`. Fresh `nuxt prepare`, `pnpm typecheck`, and scoped ESLint passed; generated Nuxt typecheck config includes `../app/**/*`. CI rerun remains pending with the parent validation owner. No user-facing behavior changed, so the 0.44.0 changelog entry was not amended.

Limitations: Chromium only; no Safari or physical-device coverage. The delete-vs-assignment concurrency invariant ran once against the real SQLite/Prisma harness. No separate fresh-Docker SQLite `quick_check` was run. Name case-insensitive uniqueness remains an accepted small race. The existing staging container, its image, tunnel and unrelated containers were not touched by validation. Worktree changes belong to the existing PR #304 branch; deployment status is tracked separately.

### Issue #301 — initial custom device types (historical checkpoint: commit 5bdc6ec, PR #304, staging baseline)

Date: 2026-10-19
Stage: Issue #301 — custom categories for `IpAllocation.device_type` only (branch `feat/custom-device-types`, prepared version 0.44.0). Switch classes are explicitly out of scope.

Scope: new `CustomDeviceType` table (`id` UUID stable/immutable, `name` trimmed 1..100, `active` default true, unique name index; no delete API). The nine built-in keys stay hard-coded, immutable and always available (`BUILTIN_DEVICE_TYPES`), and the automatic management-IP sync keeps writing `switch`. API: `GET /api/device-types` returns `CustomDeviceType[]` including inactive rows for any authenticated user; `POST /api/device-types {name}` and `PUT /api/device-types/:id {name?, active?}` are admin-only via `requireAdmin`. Names are trimmed, unique case-insensitively (409) and cannot shadow a builtin key (409); comparison happens in JS because SQLite compares case-sensitively, and the unique index still guards exact duplicates. No whole settings-array replacement, no locale-dependent labels in the DB.

Allocation contract: creating or newly assigning a device type accepts a builtin key or an **active** custom UUID; unknown or inactive values are 400. An update that resubmits the unchanged value always succeeds (inactive or legacy raw strings included), omitted preserves and `null` clears (returns `null`, matching the existing row mapper). Validators are structural (create: builtin enum or UUID; update: bounded 1..100 string), the repository is authoritative for dynamic checks. One deliberate import exception: the entity importer passes `allowLegacyDeviceType` so CSV/JSON rows carrying a pre-existing raw value are preserved verbatim instead of being dropped; imports never invent new custom ids.

Persistence: backup export and the inventory data export include `customDeviceTypes`; restore deletes/inserts the table, validates ids (UUID), names (1..100, unique case-insensitively) and `active` (boolean), and restores backups without the array as an empty list. A malformed row rejects the whole restore before any write (checked in the pre-transaction validation pass). Entity export keeps the immutable raw key; nothing renames legacy values.

Evidence: `prisma generate` succeeded. Fresh `prisma migrate deploy` applied 13 migrations. Upgrade check: a DB at the previous 12 migrations with a site, network and allocation (`device_type: "workstation"`) kept all rows and the raw value after the new migration, and the new table plus unique index appeared. `prisma migrate diff --from-migrations prisma/migrations --to-schema prisma/schema.prisma` reported "No difference detected". Focused backend tests passed (7 files / 283 tests), log `/tmp/opencode/m301-logs/focused-tests.log`. Final full suite passed (82 files / 1123 tests), whole-project lint and typecheck passed (`/tmp/opencode/ezswm-301-{unit,lint,typecheck}.log`), and production build passed (`/tmp/opencode/m301-docker-evidence/pnpm-build.log`).

UI and browser: Settings provides admin-only category management; allocation forms retain inactive assignments, new-assignment options exclude them, and filters/read-only labels resolve custom names. English and German Chromium runs against fresh migrated, isolated production servers passed the complete admin and viewer scenario, including rename/deactivate, saving an unchanged inactive assignment, viewer login and read access, and forbidden viewer writes. Both captured console/page-error assertions passed. Evidence: `/tmp/opencode/ezswm-301-final-en-82fwouc6/` and `/tmp/opencode/ezswm-301-final-de-htvzw7id/`. Earlier dev runs timed out; an instrumented production run proved the allocation-response predicate incorrectly expected a UUID while the app used a slug. Only that test predicate was corrected; assertions and timeout were unchanged. The first dev-run OIDC wait timeout remains unexplained; it was not reproduced by the final production runs.

Docker: a no-cache `compose.dev.yaml` build and isolated runtime passed, applying all 13 migrations with health version 0.44.0, `/app/data`, `database_ok: true` and UID/GID 1000. Owned container/network were removed; existing running containers, staging and tunnel were unchanged. Evidence: `/tmp/opencode/ezswm-301-docker-docker-7dqzefam/`. No separate SQLite `quick_check` was run on this fresh runtime.

Limitations: Chromium only; no Safari or physical-device coverage. Active custom assignment is covered through API tests, not new-allocation browser selection. Case-insensitive name uniqueness uses an application check plus a case-sensitive DB unique index; simultaneous differently-cased creates can race. Changes are not committed, pushed or deployed. Issue #302 and MCP remain out of scope.

Date: 2026-10-19
Stage: Issue #298 — per-user preferred start site (branch `feat/start-site`, prepared version 0.43.0).
Scope: `User.start_site_id` nullable UUID with a real `Site` foreign key (`ON DELETE SET NULL`) and index; `null` means Automatic. Existing `PUT /api/users/:id` handles both admin (`updateUserSchema`) and viewer self-service (`updateProfileSchema`, still strict) paths; missing preserves, `null` clears, unknown/malformed site is a 400 with no writes. Site existence is checked inside the existing update transaction; the profile path now also runs in a transaction for that check. No new endpoint, no change to creation, role/OIDC/last-local-admin guards. Backup export picks up the column; restore normalizes missing/`null` to Automatic, rejects malformed IDs and unknown references, and inserts sites before users so the FK holds. Legacy JSON migration leaves the column `NULL`.
Evidence: `prisma generate` succeeded. `prisma migrate deploy` applied all 12 migrations to a fresh temp DB. An isolated pre-migration upgrade check (old schema + a user and two sites, then only the new migration) preserved the existing user, added a nullable `start_site_id`, registered the `SET NULL` FK and index, nulled the preference when its site was deleted and rejected an unknown reference. `prisma migrate diff --from-migrations --to-schema` reported "No difference detected" (no drift). Targeted tests `tests/userStartSite.test.ts`, `tests/usersOverviewApi.test.ts`, `tests/usersManagementApi.test.ts`, `tests/dataRestore.test.ts`, `tests/oidcBackupRestore.test.ts` passed (5 files / 48 tests). Backend and app typechecks (`tsc -p .nuxt/tsconfig.server.json`, `vue-tsc --noEmit`) reported no errors.
Final verification: full suite passed (80 files / 1107 tests); final lint, typecheck and production build passed. Fresh migrated `pnpm dev` instances passed both admin and viewer Chromium scenarios in English and German: Automatic/fixed selection, persistence, explicit routes, sidebar behavior, deletion fallback and per-user isolation, with no captured console/page errors. Early browser failures were pre-hydration clicks: the diagnostic recorded the Account click before Settings mounted, with no tab update accepted. The test now waits for Settings' own admin OIDC-config request before clicking; viewer login waits for its mounted OIDC-status request. Evidence: `/tmp/opencode/ezswm-298-en-settings-ready-ps097jl_/`, `/tmp/opencode/ezswm-298-de-settings-ready-fm4g3i9c/` and `/tmp/opencode/ezswm-298-{tests,lint-final,typecheck-final,build}.log`.
Docker: a fresh no-cache `compose.dev.yaml` build and isolated runtime passed. All 12 migrations applied; health reported version 0.43.0, `/app/data` and `database_ok: true`; runtime UID/GID were 1000. Owned container/network were removed and unrelated running container identities stayed unchanged. Evidence: `/tmp/opencode/ezswm-298-docker-wx013ngy/`.
Limitations: Chromium only; no Safari or physical-device coverage. The site-list failure preservation path was reviewed but not browser-tested. Prepared for PR review; merge and deployment require separate approval. Issues #301/#302 and MCP remain out of scope.

### Issue #298 follow-up — browser-local Automatic behavior (deployed to staging, merge pending)

The current working tree extends Automatic start-site selection with the last valid site visited in this browser, stored under a key scoped to the authenticated user ID. A valid site route (including child routes) records a visit only after the site list resolves it; root and the sidebar use the fixed account preference first, then this browser-local visit, then the API-ordered first site. Invalid/stale history is ignored, storage failures are swallowed, and navigation does not write the account preference API. Both user guides and the existing 0.43.0 changelog entry describe this behavior. The Account Profile Start site control uses the label-above-select layout, without a long inline hint.

Verification: focused unit tests passed (1 file / 7 tests), and the full suite passed (80 files / 1110 tests). Final whole-project lint, typecheck, production build and `git diff --check` passed. Both admin and viewer Chromium scenarios passed in English and German on fresh migrated, isolated dev instances, with no captured console/page errors. An early authentication failure was not reproduced in the final isolated runner. A subsequent test left an explicit route before the site selector had resolved it; the test now waits for the selector to show that site before navigating away, without fixed sleeps or repeated clicks. Evidence: `/tmp/opencode/ezswm-lastsite-diag3-ft0m58a4/browser.log`, `/tmp/opencode/ezswm-lastsite-de-wkkfxy9b/`, `/tmp/opencode/ezswm-lastsite-{lint,typecheck}.log` and `/tmp/opencode/ezswm-lastsite-evidence/pnpm-build.log`.

Docker: a fresh no-cache `compose.dev.yaml` build and isolated runtime passed for the follow-up image `sha256:127b0f9f7361e80368fd35b4302db8bf9c5e683d832fffb303a59a126c647d9b`, and again after the compact Start site field polish for image `sha256:d0d7377904d19ecbd9a2b4b2dcdb9ab94880c0bb83ae98a0a6aa189d505f43b9`. All 12 migrations applied; health reported 0.43.0, `/app/data` and `database_ok: true`; runtime UID/GID were 1000. Owned container/network were removed; unrelated running container identities, including staging and its tunnel, stayed unchanged. Evidence: `/tmp/opencode/ezswm-lastsite-docker-docker-f956xwhk/`, `/tmp/opencode/ezswm-polish-docker-docker-f4d85aym/`. The follow-up runtime did not get a separate SQLite `quick_check`; the later staging swap did (`quick_check ok`, 12 migrations, unchanged row counts).

Deployment: the polish image was swapped into the existing staging app container on 2026-10-19. Container `ezswm-oidc-test` ID `2c7b6fe3c1280f25c6ecdcf1572ff907f1a31bf0852215cab5326309379c1556` runs image `sha256:d0d7377904d19ecbd9a2b4b2dcdb9ab94880c0bb83ae98a0a6aa189d505f43b9` with unchanged user, network, port, bind, restart policy and env; local and public `/api/health` report 0.43.0 with `database_ok: true`. An offline whole-data backup was verified (`quick_check ok`, hashes) and the previous container was kept stopped as a rollback anchor. The user visually accepted the compact field on staging. Evidence: `/tmp/opencode/ezswm-lastsite-deploy-20261019T131443Z/`.

Limitations: Chromium only, no Safari or physical-device coverage. A visit is remembered only after the site list resolves the route; leaving before that does not record it. No agent browser screenshot check was run for the markup-only compact-field change; the user's visual acceptance covers it. This follow-up is committed and pushed to PR #303; merge and release remain separate approvals.

## Previous Stage

Date: 2026-10-19
Stage: Issues #297 and #299 — shared patch release 0.42.1, separate fix commits on `fix/allocation-delete-peer-link`.
Scope: #299 resets the existing dirty-state snapshot after a successful VLAN or switch save. Failed saves and subsequent unsaved edits retain the discard guard. Other guard callers were inspected; no shared-helper refactor, dependencies, schema or feature changes were needed. #297 is committed as `2015dcc`; its isolated regression and minimal allocation-delete fix remain unchanged. Issue #298 and MCP implementation are out of scope.
Evidence: the new switch guard unit regression and VLAN Chromium regression failed before the fix and passed afterward. The browser checks real persistence, closing after save without a prompt, and cancelling a later unsaved-change prompt without losing the draft. English and German runs passed with no captured console/page errors; the first German run exposed only a test-selector translation mismatch, corrected before the final runs. The new browser regression is included in CI's smoke suite.
Verification: full suite passed (78 files / 1096 tests), whole lint and typecheck passed, and production build passed. Fresh migrated `pnpm dev` instances served healthy SQLite and passed the English/German browser checks. Evidence: `/tmp/opencode/ezswm-299-green-en-firoghqy/`, `/tmp/opencode/ezswm-299-green-de-r5rp8fc5/` and `/tmp/opencode/ezswm-299-{tests,typecheck,build,lint-final}.log`.
Docker: a fresh no-cache `compose.dev.yaml` build and isolated runtime passed for the combined candidate. Image `sha256:64b66a1eb541c2d7e30c4b9246fe6076af09bcc0adcfc2e0610bef43880bcd0d`; health reported 0.42.1, `/app/data` and `database_ok: true`, and startup applied all migrations. Owned container/network were removed; other running container identities were unchanged. Evidence and private test data: `/tmp/opencode/ezswm-299-docker-8lrla9pl/`.
Limitations: Chromium only, no physical-device/Safari coverage or existing-data repair. Switch save behavior is covered at composable level; the VLAN flow has native browser coverage. No merge or deployment; commit/push/PR preparation is user-authorized, with merge awaiting approval. #297 prevents new damage but cannot reconstruct already-cleared peer fields.

## Previous Stage (historical: issue #297 verification before commit)

Date: 2026-10-19
Stage: Issue #297 — preserve reciprocal peer links when deleting an IP allocation (branch `fix/allocation-delete-peer-link`, prepared version 0.42.1, uncommitted).
Scope: remove the redundant all-port cleanup loop from the allocation DELETE route. SQLite's existing `ON DELETE SET NULL` clears allocation references atomically with row deletion, without invoking unrelated peer-link reconciliation. No schema, dependency, UI or general port-update changes.
Evidence: a new isolated SQLite regression in `tests/portConnectionRoute.test.ts` first failed on the original route because the remote peer's four connection fields became null. After the fix it passes, checking all port fields, multiple allocation references, an unrelated allocation and the delete activity entry. The combined allocation/peer state is created through real port PUT handlers using an allocation-only partial update; normal UI saves use mutually exclusive connection groups. This is middleware/handler runtime evidence, not native HTTP end-to-end evidence.
Verification: targeted allocation/port tests passed (36 tests), whole lint and typecheck passed, full suite passed (77 files / 1094 tests), and production build passed. An earlier build exceeded the command timeout during Nitro output; a subsequent complete build succeeded. Nonfatal font-fetch, sourcemap, VueUse annotation and chunk-size warnings remain. Fresh migrations and isolated `pnpm dev` startup passed; native `/api/health` reported version 0.42.1 and `database_ok: true`. Owned dev process stopped; evidence in `/tmp/opencode/ezswm-297-dev-ypm_0jdz/` and `/tmp/opencode/ezswm-297-build.log`.
Docker follow-up (user-authorized cleanup): removed unused build cache older than seven days and five obsolete ezSWM images (three 0.40.2 rollback images, the old patch-panel build and mobile-dashboard build). Images with multiple tags were removed by their inspected tags without force. Running images, the newest rollback, containers and data volumes were preserved. A fresh `compose.dev.yaml` no-cache build and isolated Compose runtime passed using an external override, unique image/container/network, loopback port and private `/app/data` bind. Health reported 0.42.1 and `database_ok: true`; all 11 migrations finished, SQLite integrity was `ok`, and the runtime user was `1000:1000`. Image: `sha256:a1e2507ab7e93cb886a939edc366885c5aa1365057d7baa35a5ab0172699e22f`. Build/startup/teardown logs were inspected; source fingerprints and existing container identities matched before/after. Owned container/network were removed; image and isolated data/evidence remain at `/tmp/opencode/ezswm-297-docker-g97oejnd/`. Docker free space after verification: 5,486,329,856 bytes; root: 3,786,256,384 bytes.
Limitations: no browser/i18n acceptance, existing-data repair, deployment, commit or push was performed. This prevents future damage; it cannot reconstruct already-cleared peer fields. Docker build/runtime acceptance is now satisfied; allocation-delete behavior is established by the in-process regression, not a full native HTTP scenario.

## Previous Stage (historical: notice-card rollout)

Notice-card rollout — 2026-10-08: the user separately authorized the compact red box on the test domain. One typecheck, fresh no-cache Docker build and isolated migrated runtime passed; source manifests matched, and owned runtime resources were removed. Retained dirty-source image `ezswm:lag-notice-box-0.42.0-uncommitted-20261008T184543Z`, full ID `sha256:5abe2a7efc5364795fa3e049c1f9516a778752ee2b3a546f6ef754f6808d7d62`; evidence `/tmp/opencode/lag-notice-box-docker-0.42.0-20261008T184543Z/`. Parent reviewed the deployment-script delta: only release paths, image constants and chain counts changed; canonical secret validation and accepted backup/rollback control flow stayed unchanged. Separate root/Docker capacity checks passed immediately before execution, with Docker only about 45 MB above the 4,000,000,000 B guard. No deletion or threshold waiver was performed.

The guarded swap ran once at 18:53:22–18:53:36 UTC, exit 0, without retry or rollback. Parent read the actual eleven-line log ending `PREFLIGHT_OK`, `VERIFY_OK`, `DEPLOY_OK`. Current test container `cafa0a9691dfa10854701ca7fb5179696a1cbbbbb6ab398e8cfc623a630bdb81` has Image and Config.Image exactly the new full ID, healthy UID1000, loopback/public health 0.42.0 with `database_ok:true`, and 23 Compose files. Port, origin, data mount, setup/OIDC statuses and canonical secret signature are unchanged. Fresh verified stopped-container whole-data backup: `/tmp/opencode/ezswm-oidc-test/release-lag-notice-box-0.42.0-20261008T184543Z/data-backup`, owner1000/mode700, marker `backup-verified 2026-10-08T18:53:24Z`; scratch and live SQLite integrity checks passed. All 11 migrations remain finished with no pending migrations; all four raw archives are unchanged, with zero new pre-upgrade archives or pruning. Old-image anchor `ezswm:rollback-0.42.0-f29952c0035f-20261008T184543Z` is retained. Source, original auth, package and lockfile stayed unchanged; other four container identities/images/state/networks/mounts and networks/volumes matched. Final Docker free space is 4,045,041,664 B. No new browser/UI or dev-server proof, commit, push, public release or production update was performed. The compact red notice card is deployed for manual visual acceptance.

Local style follow-up (historical implementation) — 2026-10-08: the user accepted the deployed LAG ownership hint and requested the same compact notice-card design as the existing Device warning, in red. Only the notice class list in `SwitchPortSidePanel.vue` changed to `mt-2 rounded-md border border-error/30 bg-error/10 px-3 py-2 text-xs text-error`. Text, locale entries, ID/role, membership predicate, Reset guards/struck-through label and active Edit LAG action are unchanged. Targeted ESLint and whitespace checks passed once; parent read the resulting markup. At that checkpoint this style change was local/uncommitted; the separately authorized rollout above supersedes that deployment status. Changes remain uncommitted.

Final test-domain deployment — 2026-10-08: after the user manually freed Docker storage, parent independently observed `/var/lib/docker` free space of 5,283,299,328 B, root above 4,000,000,000 B, the unchanged healthy old container and retained new/rollback images. The obsolete read-only storage investigation was cancelled; its root cause remains undiagnosed. Fresh checks passed, and the existing unused guarded deployment script ran once at 18:17:09–18:17:24 UTC, exit 0, without rebuild, retry or rollback. Parent read the actual eleven-line log ending `PREFLIGHT_OK`, `VERIFY_OK`, `DEPLOY_OK`. The test domain now runs full container `b2e7e449cf719fe0267218d172f8deef370c6113c173ecbe7b2bb86bb43c3581`, Image and Config.Image both `sha256:f29952c0035f939b4efc0127cc60d58533407c3044f36e430d16feaaf8e66f1a`, healthy UID1000, loopback/public health 0.42.0 with `database_ok:true`, unchanged port/origin/data mount and 22 Compose files. The fresh stopped-container whole-data backup at `release-lag-notice-0.42.0-20261008T175516Z/data-backup` passed hash/owner/mode and scratch SQLite integrity checks; marker `backup-verified 2026-10-08T18:17:12Z`. Live integrity passed, all 11 migrations remain applied with no pending migrations, and all four raw archives, setup/OIDC status and canonical secret signature are unchanged. Other four container identities/images/state/networks/mounts matched before/after. Immutable old-image anchor `ezswm:rollback-0.42.0-eb8aae88fe3a-20261008T175516Z` is retained. Source fingerprints matched before/after except previously allowed migration-status metadata versus the image build; original auth, package and lockfile stayed unchanged. Final Docker free space was 5,283,295,232 B. No new browser/UI or pnpm dev proof, Git commit/push, public release or production update was performed. The red LAG ownership notice and struck-through Reset label are deployed for manual acceptance.

Approved targeted space recovery — 2026-10-08: after read-only inventory, the user explicitly approved deleting only the unused intermediate images `sha256:2a56b5d33237a959239249541d18f82bbf61ad67cc20b7bf0586929dc012aeeb` and `sha256:da02b24682ee50504bbe74f05a5cbec8b6ac7be013077e9e81260a55add928d4`, then deploying only if capacity passed. One non-force `docker image rm` succeeded for both IDs; parent read the four-line removal log. Despite the estimated 1.37 GB unique reclaim, Docker filesystem free space increased only 36,864 B to 3,815,202,816 B and remained below 4,000,000,000 B; a second capacity read was unchanged. The estimate did not establish actual filesystem reclamation, and the cause remains uninvestigated. No further deletion, cache prune, threshold reduction, deployment-script invocation, live preflight, rollback-anchor tag, backup, stop or up occurred. No post-removal live health/resource snapshot was taken. Evidence: `/tmp/opencode/lag-notice-docker-0.42.0-20261008T175516Z/inv/{rm.log,df.pre-rm,df.post-rm}`. Further work is stopped pending approval for a distinct read-only storage diagnosis, not another speculative cleanup attempt.

Deployment request — 2026-10-08: the user authorized this visual follow-up on the test domain. A fresh dirty-source image `ezswm:lag-notice-0.42.0-uncommitted-20261008T175516Z` (`sha256:f29952c0035f939b4efc0127cc60d58533407c3044f36e430d16feaaf8e66f1a`) passed typecheck, one no-cache Docker build and one isolated migrated runtime; source manifests matched and owned runtime resources were removed. No new browser or pnpm dev check was performed. The deployment was blocked before invoking any live preflight, stop or backup: `/var/lib/docker` had 3,815,165,952 B free, below the 4,000,000,000 B guard, while `/` had 4,327,870,464 B. The preparation report mistakenly queried root capacity twice and falsely identified Docker as the same filesystem; that report is corrected here, and the build occurred without a valid separate Docker capacity precheck. No live deployment, retry, prune, threshold waiver or rollback-anchor creation occurred. The healthy existing eb8 test image and its 21-file Compose chain remain unchanged; no data or archive was removed. New image/runtime evidence: `/tmp/opencode/lag-notice-docker-0.42.0-20261008T175516Z/`; prepared but unexecuted release: `/tmp/opencode/ezswm-oidc-test/release-lag-notice-0.42.0-20261008T175516Z/`. Further progress requires explicitly approved, targeted space recovery; no automatic cleanup is authorized.

Date: 2026-10-08
Stage: User-acceptance follow-up — clearer LAG ownership notice (prepared 0.42.0, uncommitted, deployed on the test domain, NOT publicly released).
Scope: LAG-member ports show a red notice directly under LAG Group and a struck-through label on the already-disabled Reset button. The same membership predicate, reset guards, active Edit LAG action and responsive layout are preserved; no behavior, backend or persistence changes.
Evidence: the user reported Access connection/status/reset checks (1–3), public mobile QR (5), and Viewer Data Management/QR (6–7) passing on the preceding test image. This is scoped manual feedback, not exhaustive LAG cleanup acceptance. The follow-up passed targeted component ESLint, both locale JSON parses and whitespace checks once; parent inspected the notice, label-only styling and unchanged guards. The subsequent typecheck, fresh Docker build/runtime and separately authorized test-domain deployment are recorded above; no new browser/UI proof exists yet. No Git commit is authorized for this follow-up.

## Previous Stage (historical: mobile public QR map and LAG footer acceptance/deployment)

Date: 2026-10-08
Stage: LAG port footer polish, then mobile public switch QR map (branch `fix/viewer-data-qr`, HEAD `563da4938ffa3ee16d738a72491b5a4ba31c5954`, prepared version **0.42.0**, uncommitted on top of the previously verified changes, NOT released; last released 0.41.0) — **SCOPED LOCAL CHECKS COMPLETE**
Scope: the user approved this order (LAG footer first, then the mobile public map). Footer: LAG-member ports show a subdued disabled Reset button, a clear LAG-editor hint and an available, unchanged Edit LAG action. Public page: on phones the read-only port map is shown horizontally above the unchanged list; `publicMode` is forwarded to port items in all three render paths, and the public fallback does not wrap on phones but retains desktop wrapping. Authenticated and print layouts are unchanged in source, but not exhaustively browser-verified. No minimum-member, version, security, backend or data change, no token rotation or camera change, no issue closure.
State: Writers are reconciled; 15 tracked paths are modified and the index is empty. Whole lint, typecheck, the full unit suite (77 files / 1093 tests), production build and a fresh migrated dev startup passed in `/tmp/opencode/acs-final2-131724/`. Dev health reported 0.42.0 and `database_ok:true`; its owned process was stopped and port 3363 freed. Source fingerprints matched before and after. Changes remain uncommitted; the separately authorized test-domain deployment below now includes this change. Last public release remains 0.41.0; 0.42.0 is prepared/test-only.
Docker evidence: one no-cache build (315 seconds), one healthy isolated runtime and one owned-resource teardown passed. Retained dirty-source image `ezswm:public-mobile-0.42.0-uncommitted-20261008T131544Z`, full ID `sha256:eb8aae88fe3a72dc89f3329f99537695722271ce5e49fb4c0413662cb5e3f4f0`; evidence/data in `/tmp/opencode/public-mobile-docker-0.42.0-20261008T131544Z/`. Runtime reported 0.42.0, a healthy database, UID 1000, 11 finished migrations, zero rolled back and SQLite integrity `ok`. Parent read startup/teardown and independently compared source manifests. Other container/network/volume snapshots were unchanged except for the retained image. Nonfatal font-fetch, sourcemap, VueUse-comment and chunk-size warnings remain; owned cleanup freed port 3361.
Browser history: a fresh private migrated production instance and one synthetic seed succeeded, then the first seven-case command stopped with 0 complete passes, 1 failure and 6 not run. Evidence: `/tmp/opencode/acs-mobile-public-prep-131043/`. In the 320px case, map visibility, local horizontal scrolling without page overflow, placement above the list, numeric 1/1–1/48 ordering and absence of edit controls passed before the request assertion failed: it allowed only the token endpoint but also observed `GET /api/_nuxt_icon/heroicons.json?icons`. This is a candidate missing icon-asset allowance in the external test, not established application failure or completed acceptance. DTO secrecy assertions and the remaining public widths, fallback, invalid-token and admin-footer cases did not run. Parent read the failure log and viewed the screenshot. No retry or filter was applied. Owned production cleanup freed port 3362, temporary environment/auth files were deleted and source/package/lock/schema/original-auth fingerprints remained unchanged. A bounded test-contract correction needs separate approval; no real Safari/iPhone, German UI, native login, IdP or phone-scan proof is claimed.
Approved correction and second browser command: the user authorized a ten-minute external-test-only correction and one run. The new private `phase2/` spec allows only exact GETs to its own public token endpoint and the observed local Heroicons endpoint; all unexpected HTTP, request-failure, console and page errors still fail. Existing seeded data was copied, private API auth reminted and no token/entity reseeding performed. The command passed six public cases: 320/390/1280px template maps, real template-free fallback at 390 then 1280px, revoked token and missing token. Assertions cover map placement, local scrolling without page overflow, 48-card numeric ordering, read-only controls and safe public DTO fields. The seventh admin case passed the new member footer's disabled Reset, hint, available Edit LAG and in-viewport Save/Cancel checks, then failed immediately after opening Edit LAG: a button's right edge measured 697.67px against a 390px viewport. Parent read the log and both screenshots; the member footer is visibly compact, while the LAG editor is partially off-screen in the failure capture. Persistent layout overflow versus an in-progress slide transition is unresolved, not a confirmed product defect. Parent independently compared before/after fingerprints (equal) and seven unexpected-error arrays (all empty). No further retry, app change, build or deployment followed; owned cleanup freed port 3362. Full admin-editor acceptance remains open pending a separately approved focused diagnosis.
Focused geometry closure: the user separately approved a five-minute read-only source diagnosis and then one five-minute admin-only observation. Nuxt UI's generated right-side entry animation lasts 200ms; visibility alone did not establish settled geometry. The new external `phase3/` case records native animations and condition-polls their completion without a fixed delay or disabling animation. It passed once (1/1, 5.7 seconds), retaining the original member-footer and Save/Cancel viewport assertions. Before settling, the LAG dialog measured x=384.66px, width=390px, with a running `slide-in-from-right` transform; afterward x=0, width=390, right=390, transform `none` and no active animations. Parent read the passing log, settled geometry and screenshot. This observation establishes the earlier geometry failure as an entry-animation sampling issue for the tested flow, not persistent overflow. No application fix was needed. All seven intended browser cases are covered across the six-case successful public coverage in phase2 and the one successful admin-only command in phase3, not one seven-pass command. Source fingerprints matched; temporary private auth/environment and owned server were cleaned up, port 3362 freed. This remains English Chromium emulation/API-seeded auth, not real Safari/iPhone or exhaustive authenticated/print verification. Only evidence metadata changed after frozen checks. Local scope is complete; no commit, test-domain update or release is authorized by completion.
Separately authorized test-domain deployment — 2026-10-08: user requested the complete acceptance report and an update of `https://ezswm-test.saar-lan.de`. The first guarded image swap failed on an order-sensitive JWT/OIDC environment-line signature; automatic image-only rollback restored the healthy C1 image. Actual key values were unchanged. After explicit new approval, a reviewed external helper canonicalizes the two exact required environment keys, preserves complete values, rejects missing/duplicate/empty keys and compares full SHA-256 signatures before/after. Synthetic fixtures covered ordering, unrelated variables, changed values, equals/newlines/case/whitespace and invalid inputs; the secret check was not skipped. All old release scripts/evidence were preserved.
Final deployment passed once in 14 seconds, exit 0, without rebuild or database restore. Evidence and fresh verified stopped-container whole-data backup: `/tmp/opencode/ezswm-oidc-test/release-public-mobile-canonical-0.42.0-20261008T135050Z/`; marker `backup-verified 2026-10-08T13:53:27Z`. Current full container `c2a83ba15c2b283356fabc0e1ec55c6f330b2df224687a051beb7b47c532163e` has Image and Config.Image exactly `sha256:eb8aae88fe3a72dc89f3329f99537695722271ce5e49fb4c0413662cb5e3f4f0`, healthy UID1000, loopback/public health 0.42.0 with `database_ok:true`, 21 compose files and unchanged origin/3101/data mount. Canonical key signature, setup/OIDC status and image-independent configuration remained unchanged; 11 migrations, no pending and live SQLite integrity `ok`. All four raw pre-upgrade archives remained unchanged, with zero new archives or pruning because the version was already 0.42.0. The six-file whole-data backup passed hash/owner/mode/type and scratch integrity checks. Immutable C1 rollback anchor `ezswm:rollback-0.42.0-c1c23f68a8b4-20261008T135050Z` is retained. Source manifests matched before/after except intentional prior evidence metadata versus the image build; other full container identities were unchanged and resource-list delta was only the new rollback tag. Parent read actual PREFLIGHT_OK/VERIFY_OK/DEPLOY_OK log. No new live browser/login/IdP or physical-phone checks were performed by deployment. No commit, push, merge, public release or production update followed.

## Previous Stage (historical: Access connection status alignment modal — scoped complete)

Date: 2026-10-08
Stage: Access connection status alignment modal (branch `fix/viewer-data-qr`, HEAD `563da4938ffa3ee16d738a72491b5a4ba31c5954`, prepared version **0.42.0**, uncommitted follow-up, NOT released; last released 0.41.0) — **SCOPED LOCAL CHECKS COMPLETE**
Scope: user go 12:00:50 UTC (35 minutes, until 12:35:50 UTC). One shared modal for unequal known up/down statuses; alignment is NOT selected by default, so a normal save keeps the draft's status/link/VLAN changes; Cancel writes nothing and keeps the draft. Both down keeps the optional both-up choice; both up shows no modal. A new, unconfigured ordinary peer with a known status takes it without a forced mode or VLAN; the existing optional Access/VLAN sync and its best-effort outside-transaction limits are unchanged (no global VLAN atomicity promised). Trunk, LAG, unknown and disabled ports are not eligible. Status-only updates are atomic with identity/version guards, preserve metadata and reset nothing.
Root cause: a newly found case — a peer saved with a null mode — was missed by the earlier matrix, which only covered peers already in Access mode (20); a second source-open, configured-peer, no-modal case remains unproven live. The footer LAG polish is queued after this blocker and is neither implemented nor claimed.
State: All writer and validation lanes are reconciled. There are 13 modified tracked paths, with an empty index; package version remains 0.42.0 and dependencies/lockfile are unchanged. No automatic commit or deploy follows. The test domain still runs image C1 in container `58e0198e6b1d5f2274a822f4cdcf938a4b021c09e1fe7c6f349a20163b014e7e`; it does not include this follow-up. The footer LAG polish remains the next separate task.
Implementation and review: the additive target-status protocol supports Up and Down while retaining the legacy Up request. Protocol fields are removed before persistence/activity diffing. Source-version, peer identity/status/initial switch-version and final reciprocal-link checks protect the existing transaction; conflicts roll back its status changes. A bounded pristine unset-mode network-port branch supports fresh and already reciprocal peers without treating unknown/disabled status as Down. Existing optional best-effort VLAN copying is unchanged. The shared modal captures the draft/context and invalidates on permission, target or draft changes; late replies cannot affect a different editor. Both backend and UI received read-only review.
Current source evidence: targeted counterpart-status tests passed 19 cases. Final whole lint, typecheck, full suite (**77 files / 1093 tests**) and production build passed in `/tmp/opencode/current-src-checks-20261008T122338Z/`. The earlier specialist task returned only browser preparation and did not establish those global checks; the separate final source lane closed that gap before the browser ran. Successful h3 harness statuses are stubbed, not native HTTP proof. The dev lane first started directly without migrations and observed a missing-table error/version 0.0.0; contrary to the requested single-start discipline it then stopped, applied 11 migrations to the private database and started `pnpm dev`. The corrected dev run reported 0.42.0, `database_ok:true` and initial setup incomplete, then its owned process was stopped and port 3363 freed. This prerequisite/startup deviation is retained rather than described as a clean first attempt.
Docker evidence: one fresh no-cache build (319 seconds), one healthy isolated runtime and one owned-resource teardown passed. Retained dirty-source image `ezswm:status-align-0.42.0-uncommitted-20261008T120846Z`, full ID `sha256:fc60fc57ddff1b42ff8594e9d8c1d156e847309d6afb3f4f9b4ff793c8ef2fe4`, is not a HEAD-only build. Evidence/data: `/tmp/opencode/status-align-docker-0.42.0-20261008T120846Z/`. Health reported 0.42.0 and a healthy database, UID 1000, initial setup incomplete, 11 finished migrations, zero rolled back and SQLite integrity `ok`. The parent read startup/teardown and independently compared build-before/after manifests. Other container/network/volume snapshots remained unchanged except for the retained image; port 3361 is free. Nonfatal font-fetch, sourcemap, VueUse-comment and chunk-size warnings remain.
Native browser evidence: one command passed **8/8 cases** in 24.7 seconds, workers 1, retries 0, max failures 1. Evidence: `/tmp/opencode/acs-status-ui-prep-120905/`. Cases cover a first connection to an unset peer with automatic VLAN 20 copying and Both Up; an empty-VLAN first connection choosing Both Down while leaving the peer mode unset; an already configured reciprocal Down peer receiving a status-only update; opening the unset reciprocal endpoint in reverse and choosing Both Down; a deliberate local Down draft on an Up/Up pair; default Down/Down saving with no PUT followed by reopening and Both Up; Up/Up description-only saving without a modal; and Cancel preserving a new-link draft before default saving with ordinary VLAN copying. The parent read the full seed/spec/config, corrected omitted-null DTO and reverse-refresh assumptions before execution, read the passing log and independently verified eight real PUT HTTP 200 records with empty unexpected console/page/HTTP/request-failure arrays. The cases wait for a fresh GET of the switch addressed by the PUT and check selected/unrelated port metadata and configured VLAN preservation. No source fixes, retries or mocks were used during this browser command.
Integrity and limitations: the parent independently compared source and browser before/after fingerprints; both match. The original ignored test-auth file retained its trusted hash; the browser used private API-seeded auth and deleted its temporary auth/environment files. Owned production cleanup freed port 3362; data/fixtures/evidence are retained privately. Authentication was not native UI login; browser coverage is English Chromium only, with no new German, IdP, phone, LAG, reset or QR replay. The reported second-open failure on the user's live data was not directly inspected; controlled already-configured and reverse-endpoint cases passed. Completion was recorded before the approved 12:35:50 UTC deadline. Only this evidence metadata changed after the frozen checks; no commit, deployment or release occurred.

## Previous Stage (historical: unified UP confirmation, earlier capture)

Date: 2026-10-08
Stage: Unified Access connection status-up confirmation (branch `fix/viewer-data-qr`, prepared version **0.42.0**, uncommitted, NOT released/published; last actually released version is 0.41.0) — **SCOPED LOCAL CHECKS COMPLETE; TESTED SOURCE RESTORED**
Scope: user approved a unified modal at 10:38:49 UTC (35-minute limit, deadline 11:13:49 UTC) on baseline HEAD `8da1ba4` (the committed LAG-member guard). Saving an Access connection between known switch ports opens one shared ConfirmDialog by status combination: both down offers two independent unchecked source/peer up checkboxes; source up/peer down offers peer only; source down/peer up offers source only; both up shows no dialog. No opt-in changes no status; other edits save normally; Continue editing writes nothing and keeps the draft. Selected up-statuses are applied in the existing port PUT transaction with fresh identity/peer validation; disabled, unknown, free-text, Trunk and LAG ports are never auto-upped. No metadata, reset, LAG, auth, schema or dependency changes; the existing ordinary-Access counterpart-reset checkbox and LAG reset behavior are unchanged.
Implementation and review: the optional peer-UP protocol is extracted before persistence/activity diffing and validated inside the existing port transaction. Peer identity, Access mode, membership, eligibility, initial switch freshness and final reciprocal link are checked before the status change; conflicts roll back the transaction. Ordinary saves and separate best-effort VLAN copying retain their existing behavior. The modal captures the draft and source/peer context; role, target or draft changes invalidate it. Parent review added late-response context guards and corrected an optional-model boolean after the first typecheck failed. That failed result is retained, not counted as a pass.
Unit evidence: the intended targeted command accidentally ran the full suite and passed **77 files / 1086 tests**. Afterwards, a swallowed assertion was removed from the new test file; the final **12 counterpart-status cases** and targeted ESLint passed. The full-suite log therefore predates that test-only correction. Successful statuses in the h3 harness are stubbed, not native HTTP proof. Final whole lint, typecheck, production build and a fresh isolated `pnpm dev` startup passed after the UI guards and boolean correction. Dev health reported 0.42.0 and `database_ok:true`, with 11 fresh migrations. Evidence: `/tmp/opencode/acs-final-20261008T105643Z/`. Owned cleanup freed port 3363. Nonfatal font-fetch, sourcemap, VueUse-comment and chunk-size build warnings remain.
Docker evidence: one fresh no-cache build (340 seconds), one healthy isolated runtime and one owned-resource teardown passed. Retained image `ezswm:access-peer-up-0.42.0-uncommitted-20261008T105116Z`, full ID `sha256:c1c23f68a8b4d7fe23565c6268f3da08b5862910e27d257c2dada7b299dc416e`, includes the final code, not HEAD alone. Evidence/data: `/tmp/opencode/access-peer-up-docker-0.42.0-20261008T105116Z/`. Health reported 0.42.0 and a healthy database; UID 1000, initial setup incomplete, 11 finished migrations, zero rolled back and SQLite integrity `ok` were recorded. The parent read migration/startup and teardown logs and independently compared build-before/after source manifests. Port 3361 is free; other container/network/volume snapshots remained unchanged except for the retained image. The original ignored test-auth file exists and retains the trusted SHA256 `7643244ac77843a46a503c42b4a7f2030bc268f5bcf29676edb07be5e7749527`; an earlier relative-path claim that it was absent was incorrect.
Browser attempt: external scripts in `/tmp/opencode/acs-final-20261008T105643Z/b/` seeded two synthetic switches and five reciprocal Access pairs. A command-path typo exited 127 before a browser ran; the specialist restarted the owned server and recreated private API-login state without reseeding, contrary to the requested stop discipline. The subsequent single five-case browser command stopped after its first failed case (four not run). Observed before failure: named default-off local/peer checkboxes, Cancel retaining a draft with no PUT, and Save without status changes leaving both ports down with no PUT and a source refresh. The script then tried to use Save in the editor it had just closed, omitting the explicitly required port-reopen action. The parent read the script, failure log, DOM snapshot and modal screenshot: the final locator was absent; Save is disabled by baseline/loading guards, not by a clean-draft rule. The failure was not evidence of a product save defect. Owned cleanup freed port 3362; source/package/lock/auth fingerprints were reported unchanged for that first round.
Corrected browser round: user separately approved an eight-minute, test-only closure. One command in `/tmp/opencode/acs-final-20261008T105643Z/b/phase2/` passed **5/5 cases** (18.7 seconds): Down/Down both up, Up/Down peer only, Down/Up local only, Up/Up description-only without a modal, and Down/Down peer only with local remaining down. Cancel/draft retention and default-off request-free saving were retained. Native PUTs returned HTTP 200; exact request fields, peer freshness, full port snapshots apart from selected changes and unchanged configured VLAN lists passed. Reported per-case error arrays were empty. The parent read the passing log and independently diffed the scripts: only the private output path and three required reopen lines changed. The owned server was removed, port 3362 is free, and temporary private environment/auth state was deleted. No new build, source fix, fixture reseeding, commit or deployment was performed for that round.
Source-integrity incident and recovery: during the corrected browser round, `server/validators/switchSchemas.ts` lost its counterpart-UP validation edit and temporarily matched HEAD. The parent verified the missing fields and the before/after fingerprint discrepancy. The actor remains unknown; the specialist denies modifying it and the user reported making no change. After explicit user approval for a three-minute, one-file recovery, the specialist reconstructed the original patch in a private temporary file, verified the exact tested SHA256 before promotion, rechecked current-file stability, and restored only that validator while preserving mode/ownership. The parent independently confirmed the full restored hash `7fbfb28c858f2362873b957dfadc364ac1f5694e916b43ed38365c4c0fa0c7b5` and all **562 hashed source files** against the Docker build-before manifest; the only difference is this intentionally updated migration-status document. Package, lockfile, other code and the ignored auth file match. The tested build evidence therefore applies again to the restored source; no redundant rebuild or browser replay was needed. The unknown actor was not investigated or attributed. Worktree remains uncommitted at HEAD `8da1ba4`, index empty, with 13 changed/untracked paths. Test domain still runs the earlier `0e8737…` image; 0.42.0 remains prepared and unpublished. German, native UI login, IdP and new LAG/QR browser checks were not repeated. No commit, push, deployment or release occurred for this task.

## Previous Stage (historical: LAG-member reset guard)

Date: 2026-10-08
Stage: Direct reset of LAG-member ports blocked (branch `fix/viewer-data-qr`, prepared version **0.42.0**, uncommitted, NOT released/published) — **SCOPED LOCAL CHECKS COMPLETE**
Scope: `switchRepository.resetPort` rejects any port with a `lag_group_id` (mirrored or unsynced, any member count, with or without the counterpart option) with 409 `LAG member ports must be managed through the LAG editor`, `data.reason: lag_member_reset_forbidden`, before any write. Reset is visibly disabled with a LAG-editor hint; the port panel's membership action opens the associated LAG editor rather than removing a member immediately. Membership and peer mapping are managed in the LAG editor (>= 2 configured members); no automatic detach, dissolve or repair of already inconsistent mirrors. Known switch-version conflicts and other port/LAG assignment conflicts receive distinct localized messages. The local-only reset now uses the same dismissible confirmation dialog as the optional counterpart reset so a membership change can invalidate it. Non-LAG reset semantics, bulk, LAG update/delete flows and schema/auth/deps remain unchanged. The Access-UP prompt is not implemented.
Root cause evidence: the initial external script stopped on a missing VLAN 20 fixture (zero cases); the corrected six-case repro showed four fresh-version post-reset saves rejected by the mirror guard, a distinct stale-version control rejected by the version guard, and a healthy baseline save. Nine new isolated middleware/route tests cover reset rejection with unchanged raw ports, groups and switches, mirrored and unsynced two/three-member groups, SFP/Trunk members, payload variants, auth gates, ordinary reset preservation, healthy LAG save and the existing minimum-two restriction. The h3 harness stubs successful response statuses; its 200 is derived, not native HTTP.
Final automated evidence: one whole-project lint, typecheck, full unit suite (**76 files / 1074 tests**) and production build passed. Evidence: `/tmp/opencode/lag-reset-final-20261008T095211Z/`. An isolated `pnpm dev` start on port 3362 applied 11 fresh migrations and reported 0.42.0 with `database_ok:true`; the startup log has no errors. Owned server cleanup freed the port. Before/after source manifests were reported identical; the original ignored test-auth file was absent in both, not an existing file with a verified hash. The parent read the typecheck, unit summary and dev startup evidence. Nonfatal sourcemap, VueUse-comment and chunk-size build warnings remain.
Fresh Docker evidence: one no-cache build (333 seconds), one healthy isolated runtime and one owned-resource teardown passed. Image `ezswm:lag-member-guard-0.42.0-uncommitted-20261008T094740Z`, full ID `sha256:38245a86d81fc87877e45bb76d1fe981b1354f405f269c3185f1337b719abd48`, was built from the dirty working tree, not HEAD alone. Evidence and retained fresh data: `/tmp/opencode/lag-member-guard-docker-0.42.0-20261008T094740Z/`. Health reported 0.42.0 and a healthy database; UID 1000, 11 finished migrations with zero rolled back, SQLite integrity `ok` and initial setup incomplete were recorded. The parent read all migration/startup lines and teardown, independently compared source manifests and confirmed that resource snapshots differ only by the retained new image. Port 3361 is free; unrelated containers, networks and volumes remained unchanged. Nonfatal font-fetch, sourcemap, VueUse-comment and chunk-size build warnings remain. A source-path grep did not independently prove the guard in the bundled image; the frozen build context, source manifests and resolved image identity are the evidence.
Browser closure: the initial source-check lane stopped before browser preparation because the fixture contract was uncertain; no browser case failed. The parent then read the complete previously validated seed script, resolving that prerequisite within the original 35-minute approval. One copy of that script seeded fresh isolated fixtures, and one production-server browser command passed four tests (three interaction cases, with the conflict-copy case split into two), workers 1, retries 0, max failures 1. Evidence: `/tmp/opencode/lag-reset-final-20261008T095211Z/b/`. The parent read the full 98-line spec and passing run log. A two-member LAG port showed disabled Reset and the editor hint; Edit LAG opened its editor, a real healthy PUT returned HTTP 200, and reciprocal member-port mappings survived. A crafted bodyless member DELETE returned native HTTP 409 with `data.reason: lag_member_reset_forbidden`; before/after API snapshots of both switches and groups matched. Mocked version and mirror-conflict responses produced distinct visible localized titles; these are UI-copy tests, not backend concurrency proof. An ordinary unconnected port retained its enabled reset and checkbox-free confirmation; real DELETE and refresh returned 200, status became down and tested cleared fields were absent, while identity, PoE, helpers, unrelated ports and the configured VLAN list were preserved.
Browser limitations: three-member groups and the below-two restriction have backend regression coverage, not new browser coverage. Healthy save was exercised on one mirrored group; its member-count observation was logged, not an independent exact group-ID preservation assertion. The external error arrays accumulate across tests and classify collected LAG PUT 409/resource-console entries broadly as expected; the reported two entries correspond to the deliberate mocks, with no other collected errors. No German, phone, other-browser, native UI login, IdP, LAG deletion or bulk replay is claimed. Production startup, seeded authentication and owned cleanup were recorded; port 3362 is free and temporary auth/environment files were removed. Repository state and package/lock fingerprints were reported unchanged during the lane, with migration-status metadata excluded from that comparison; the original ignored test-auth file was absent. Test domain still runs the earlier image `0e87…` built before this fix; no new commit, deployment or release occurred. Last public release remains 0.41.0; 0.42.0 is prepared and untagged. Access peer-UP remains the next separate task.

## Previous Stage (historical: Optional counterpart port reset for reciprocal Access peers)

Date: 2026-10-07
Stage: Optional counterpart port reset for reciprocal Access peers (branch `fix/viewer-data-qr`, prepared version **0.42.0**, uncommitted, NOT released/published) — **SCOPED CHECKS COMPLETE; TESTDOMAIN UPDATED**
Scope: a new explicit optional capability is a feature, so the semver minor 0.42.0 is prepared from the last released 0.41.0. The earlier prepared 0.41.1 was never published; its QR/Viewer, Data Management and Issue #289 entries are folded into the 0.42.0 changelog heading (2026-10-07) with no phantom 0.41.1 release. Resetting a local Access non-LAG port connected to the exact reciprocal Access non-LAG peer: default resets only the local configuration and severs the link on both ends (peer config retained); an explicit checkbox naming the target switch and port fully resets the counterpart (status down; speed, mode, access/native/tagged VLANs, link, allocation, description, MAC cleared; port identity, PoE, helpers and the switch's configured VLAN list preserved). Trunk/LAG peers are never offered; missing, stale or invalid targets are rejected atomically without erasing unrelated rows. Optional strict request fields `reset_counterpart` and `expected_counterpart_port_id`; no token, user or identity-provider changes. Existing LAG and bulk flows are frozen; the LAG-checkbox cleanup is planned and not yet tested or claimed. No native-phone, SSO or harness-green claim.
Implementation is source-reviewed and frozen. User approval was time-bounded (2026-10-07, 21:43:04–22:23:04 UTC); no publication or deployment is authorized.
Final completion supersedes the earlier pending-dev and no-deployment remarks: the user subsequently authorized the test-domain update and a new 25-minute bounded workflow. One independent isolated `pnpm dev` start on port 3363 passed, with 11 fresh migrations, version 0.42.0, `database_ok:true` and no warnings/errors in the startup log. The parent read the health JSON and startup log at `/tmp/opencode/access-reset-dev-final-20261008T052541Z/`. The optional login probe redirected with HTTP 302; no new browser/login/IdP proof is claimed. Owned server cleanup freed port 3363 and source hashes remained unchanged.
The approved image-only test deployment ran once on 2026-10-08, 05:28:38–05:28:52 UTC, exit 0, without a rollback or retry. The parent read `PREFLIGHT_OK`, both scratch SQLite integrity results, `VERIFY_OK` and `DEPLOY_OK` in `/tmp/opencode/ezswm-oidc-test/release-access-reset-0.42.0-20261008T052552Z/evidence/deploy.log`. Test container `d898f7156fef496de53c1d9206636f38de8cf5065342fc996704fbaec6e0920e` runs exact image `sha256:0e8737d96f50721e38e42ddbf6a8f4f2031b74499b99e3cc015b150b94620b50`; loopback/public health report 0.42.0 and a healthy database. Compose chain is 18, user 1000:1000, binding remains 127.0.0.1:3101 and data mount is unchanged. A fresh stopped-container whole-data backup at that release's `data-backup/` passed hash/owner/mode/type and scratch-integrity checks before replacement; `state/BACKUP_OK` is retained. Exactly one archive `20261008T052841Z_from-0.41.0_to-0.42.0` was created, with the old three preserved, no retention pruning and 11 unchanged migration rows/no pending migrations. Setup, OIDC/SaarAuth, key fingerprints and the four other containers remained unchanged. Old-image rollback anchor `ezswm:rollback-0.41.0-279c80a9f4b5-20261008T052552Z` is retained. No rebuild, Git commit/push/PR/merge, public release, production deployment, account deletion, token change or provider change occurred. Final app/source image identity was checked against the retained 557-file manifest; only this migration-status evidence differed. Endpoint-level deployment evidence is not a new UI/login/provider check; earlier scoped browser limitations remain explicit. Awaiting user manual test feedback before separate Git/publication approval.
Latest separately approved closure (phase 12, 2026-10-07, 22:44:57–22:45:05 UTC): one browser case passed, exercising normal LAG deletion with both mirror deletion and member reset checked, exact request body `{reset_ports:true,delete_remote:true}` and HTTP 204. All four member ports passed strict reset checks; identity, PoE and helpers were preserved; non-member ports and both configured VLAN lists matched fresh pre-action snapshots. Follow-up switch/LAG GETs returned 200. The parent read the actual 86-line spec, result JSON, preflight and passing run log. The sole captured request-failure event was the exact DELETE's post-204 canceled ERR_ABORTED signature, classified and retained separately using same-CDP-request response/failure correlation and the independent comparison below; all other collected errors were empty. No `response.finished()` wait, reload, source change, reseed or repeated command was used. Evidence: `/tmp/opencode/access-reset-checks-20261007T215009Z/phase12/`.
The previous mirror-only deletion was checked read-only: both group collections empty, links/group IDs cleared, member configuration retained. Contrary to the planned stronger check, no saved pre-action snapshot existed for that fixture; preservation was compared with seeded field values and untouched sibling VLAN lists, a weaker baseline. The final case explicitly checked reset member group IDs were absent but did not separately assert that both post-action group collections were empty; do not overstate that assertion from the agent's report. Access default/opt-in acceptance and default LAG persistence evidence remain valid across their earlier runs, not a single five-case green browser command. Existing LAG implementation was unchanged. Owned server/browser cleanup left port 3362 free; repository, package, lockfile, original auth and non-ignored untracked files were reported unchanged during this lane. No commit, deployment, issue closure or release followed. Independent `pnpm dev` startup remains a required unverified check; full release readiness is not claimed.
Separately approved isolated transport comparison (2026-10-07, 22:41:23–22:41:24 UTC): a standalone loopback HTTP/1.1 server, with no application, database or auth code, returned the same empty 204 to native fetch and the installed ofetch 1.5.1 in the existing Playwright Chromium. Native fetch without body consumption and ofetch both resolved successfully but emitted CDP `loadingFailed`, `canceled:true`, `net::ERR_ABORTED` immediately after the 204. Native fetch with `await response.text()` returned an empty string and emitted `loadingFinished`; the ofetch JSON-200 control also finished normally. All terminal events occurred before context teardown, with no console or page errors. The parent read the complete result JSON and diagnostic script. This reproduces the transport signature independently of ezSWM and supports classifying the matching empty-204 notification in this tested environment; it does not certify other browsers/proxies or retroactively prove every historical abort. The actual evidence directory, resolved via its retained locator after the report named an incorrect timestamp, is `/tmp/opencode/204-fetch-comparison-20261007T224117Z/`. One diagnostic command ran; owned server/browser cleanup and unchanged repository/package/lock/auth were reported. No app change, LAG mutation or additional acceptance test followed. Remaining acceptance: read the already-deleted mirror-only fixture state, then exercise the untouched mirror-plus-member-reset case without the known hanging `response.finished()` observer; only the exact matching 204 cancellation signature may be classified separately from genuine errors. Independent dev startup also remains unverified.
Phase 11 (separately approved, 22:32:10–22:33:14 UTC) completed the default LAG deletion by read-only persisted-state checks: source group absent, mirror retained with exact members but no remote device fields, links cleared and member configuration retained. The two remaining browser cases stopped at the first failure (zero passed, one failed, one not run). Mirror deletion returned HTTP 204; the same CDP Fetch request then emitted `loadingFailed`, `canceled:true`, `net::ERR_ABORTED` six milliseconds later. The test waited on `response.finished()` until its 60-second timeout; no completed body/port-persistence assertion ran. The parent read the CDP request/response/failure identity and timestamps; subsequent switch/LAG GETs succeeded. This shows the abort also occurs without the earlier incorrect 200 assertion, so that assertion's failure alone does not explain it. The underlying transport/app cause remains unknown; the abort was not filtered or accepted as harmless. Mirror-plus-port-reset remains unexecuted, and the second LAG fixture may now be changed by the successful DELETE (not subsequently re-read). Evidence: `/tmp/opencode/access-reset-checks-20261007T215009Z/phase11/`. Own server PGID 1134160 was stopped, port 3362 was free, and source/package/lock/auth were reported unchanged. No automatic retry, reseed, source fix or deployment followed. Access acceptance and earlier automated/Docker checks remain valid; overall LAG acceptance remains incomplete.
Latest separately approved acceptance round (phase 10, 22:14:24–22:14:34 UTC): standard Access reset was completed by read-only persisted-state checks combined with its prior UI/HTTP evidence; counterpart Access reset passed its fresh browser case. Both full-reset ports retained identity, PoE and helpers, unrelated ports and switch VLAN lists matched their actual pre-action snapshots. The script initially assumed configured VLAN lists were `[20,30,40]`; a read-only preflight failed and was corrected to actual snapshot preservation before the one browser command. This was an external-script deviation, not a product change. The command then stopped with one passed, one failed and two not run: default LAG deletion returned the correct HTTP 204, but the script expected 200. The parent independently read the route's explicit 204 and actual failure log; the previous assertion audit missed that status contract. A subsequent `net::ERR_ABORTED` on that DELETE remains unexplained and must not be masked or declared harmless. The deleted source LAG must not be treated as an untouched fixture; its mirror/config persistence checks did not execute. Mirror-only deletion and mirror-plus-member-reset remain unrun. Evidence: `/tmp/opencode/access-reset-checks-20261007T215009Z/phase10/`. Access case error collection was empty; no whole LAG acceptance or clean overall command is claimed. Own server PGID 1124437 was stopped, port 3362 was free, and source/package/lock/original auth state were reported unchanged. Further investigation or execution requires explicit approval; no automatic retry, reseed, commit or deployment followed.
Subsequent separately approved browser command (phase 9, 22:08:18–22:08:27 UTC) stopped at its first failure: zero complete cases passed and four did not run. The corrected Description interaction, both default-unchecked checkbox checks, Cancel preserving the draft, bodyless reset DELETE with HTTP 200, and the post-mutation switch refresh completed. The final local-state assertion expected eleven cleared fields as literal JSON null, but the established `rowToPort` mapper converts them to undefined and JSON omits them. The parent independently read the failure log and mapper; this is a test DTO-contract mismatch, not evidence of failed reset. Status down and empty tagged VLANs matched. The peer-preservation assertion and all other cases remain unexecuted. The recorded error array was empty. The local test port is now reset and its peer link cleared, so it must not be treated as an untouched fixture. No automatic retry or reseed followed; own server PGID 1120962 was stopped and port 3362 was free. Evidence: `/tmp/opencode/access-reset-checks-20261007T215009Z/phase9/`. Full browser acceptance remains open; further work requires explicit approval and a complete remaining-assertion contract audit rather than another unchanged run.
Current automated evidence: whole-project lint, typecheck, full unit suite (75 files / 1065 tests) and production build passed. Logs: `/tmp/opencode/access-reset-checks-20261007T215009Z/source-final-215710/`; the parent read the typecheck log and test summary. Package, lockfile, source and original test-auth state were reported unchanged. A separate isolated dev startup remains unverified; the browser lane used the healthy production artifact at version 0.42.0 with `database_ok: true`.
Current Docker evidence: one no-cache build (316 s), one healthy fresh runtime and one owned-resource cleanup passed. SQLite integrity was `ok`, all 11 migrations finished with zero rolled back, UID was 1000, and initial setup was incomplete as expected. The parent read the migration/integrity, startup and cleanup logs. Retained dirty-working-tree image: `ezswm:access-reset-0.42.0-uncommitted-20261007T215536Z`, full ID `sha256:0e8737d96f50721e38e42ddbf6a8f4f2031b74499b99e3cc015b150b94620b50`; evidence/data: `/tmp/opencode/viewer-data-qr-docker-access-reset-0.42.0-20261007T215536Z`. Nonfatal font-fetch, sourcemap, VueUse-comment and chunk-size warnings remain. Own container/network were removed; other containers, networks and volumes were preserved, and port 3361 was free.
Browser acceptance remains open: one five-case command ran 22:04:43–22:05:48 UTC and stopped at its first failure (zero passed, four not run). Fresh isolated fixtures were seeded through asserted HTTP responses. The default Reset dialog and unchecked counterpart checkbox were reached, but the script then tried to fill the underlying Description field while the confirmation modal was already open. The parent read this ordering in the actual spec; this is a test-script interaction defect, not demonstrated application failure. A label-association defect is not established. No reset or Cancel/draft persistence assertion ran. The recorded error array was empty; no overall UI acceptance is claimed. Evidence: `/tmp/opencode/access-reset-checks-20261007T215009Z/run8.log` and `results/`. Own server PGID 1118171 was stopped, port 3362 was free, and no automatic retry followed. The fixtures were retained unchanged. Further browser work requires explicit approval; no source fix, commit or deployment followed.

---

## Previous Stage (historical: Issue #289 Access connection fix, prepared 0.41.1 scope)

Date: 2026-10-07
Stage: Issue #289 reciprocal Switch-port Access connection fix (branch `fix/viewer-data-qr`, prepared version 0.41.1, uncommitted, NOT released) — **IMPLEMENTED; AUTOMATED CHECKS PASS; Access and occupied-peer browser cases PASS; observed LAG save/reload assertions PASS without console errors; external browser command still FAILS on test-induced request aborts**
Scope: included in the prepared 0.41.1 (no new version, no new Unreleased entry). A reciprocal Switch-port **Access** connection now creates the peer link independently of the optional VLAN copy, and the overwrite warning now uses the correct counterpart port UUID so the false overwrite warning is gone. The originally commented LAG case is not claimed as verified, the issue is not claimed closed, and a manual-save server error is not attributed to this change (the images show only the warning; manual save works).
Implementation: backend — a reciprocal-link helper now runs inside the existing apply transaction; four connected-port assignments in the route were removed and the optional VLAN copy is kept. A designer-owned canonical-UUID change touches two files (written; its own shell ESLint/diff check exited 127 and was not executed). No schema, dependency, token or auth-policy changes.
Evidence so far: 10 new backend tests PASS (isolated route handlers, no literal HTTP): create with VLAN flag false and VLAN 20 copy, metadata, disconnect, clear, move, busy-LAG guard and same-switch cases, plus a positive healthy-LAG group repository fixture (not a full LAG UI/route test). Targeted ESLint on the 3 backend files passed.
Current verification: whole-project lint passed (27 s), typecheck passed (19 s), full unit suite passed (74 files / 1058 tests), production build passed, and the isolated dev instance reported 0.41.1 with `database_ok: true`. Evidence: `/tmp/opencode/bug289-final-source-20261007T202122Z` (the report initially named the directory with a one-second timestamp discrepancy; its retained locator supplied the actual path). The parent read the typecheck log and full-suite summary. This run includes the existing switch/LAG integrity controls, Viewer QR tests and all ten new connection regressions; no full LAG browser/route certification is claimed. Source diff, package, lockfile, both new test files and original test-auth state were unchanged during checks. No repository edits or test retries were made in this lane.
Current Docker verification: one fresh no-cache build passed (313 s), followed by a healthy fresh 0.41.1 runtime with UID 1000, SQLite integrity `ok`, all 11 migrations finished and zero rolled back. The parent read the migration/integrity output, startup and cleanup logs. Retained dirty-working-tree image: `ezswm:viewer-data-qr-289-0.41.1-uncommitted-20261007T202123Z`, full ID `sha256:6e42e9b6d18c9bb39a42bdd94e1d77032fd8dfc24e9422e8d8644f78a8745d0e`; evidence/data: `/tmp/opencode/viewer-data-qr-docker-289-0.41.1-20261007T202123Z`. Non-fatal font-fetch retries, sourcemap, VueUse-comment and chunk-size warnings remain. Own container/network were removed; image and data retained. Existing containers, networks, volumes and source files were preserved. The earlier `e5e6a0…` image is historical and predates this fix.
Open acceptance: neither planned Issue #289 browser scenario ran. The validation lane stopped rather than invent a generated-port fixture or uncertain drawer/selector contract within its budget. Native HTTP reciprocal-save/reload, the correct-counterpart warning suppression on a slug route, and the retained warning for a genuinely different occupied peer are therefore unverified in the browser. The UUID correction is source-reviewed and current lint/typecheck/build-covered, not browser-certified; backend authority is established by isolated real middleware/handler tests, not literal HTTP. No further generation or repeated build/test command was started to bypass the limit. The previous Viewer/QR scoped browser evidence remains historical and is not proof of these new port flows.
Subsequent user-approved combined browser round (Access save/reload, occupied-peer warning, and real LAG save/reload): synthetic fixtures were prepared through asserted real HTTP responses in the retained isolated database. Six switches each have eight generated RJ45 ports, all up; one occupied reciprocal pair and a two-member LAG group were seeded. These fixture calls are not acceptance of the UI flows. The one three-case command ran 2026-10-07T20:40:10Z–20:40:45Z and stopped at the first failure: zero cases passed, one failed, two did not run. The Access drawer opened and Switch connection mode was selected, but `getByRole('dialog').getByLabel('Switch', { exact: true })` never found the dropdown trigger. No save, reciprocal reload, warning assertion or LAG interaction occurred. The parent read the actual failure log and viewed the screenshot, which shows the Switch dropdown present; a selector/accessibility-association mismatch is the leading test-harness explanation, not a demonstrated application save defect. No retry or product change was made. Evidence: `/tmp/opencode/viewer-data-qr-val/phase4/run.log` and `phase4/results/pw/`. A read-only comparison against the Docker source manifest confirmed all 556 files unchanged except the parent's migration-status evidence update; the browser lane subsequently reported unchanged 18-path status, not a new full hash comparison. Own production server PGID 1069273 was stopped and port 3362 reported free. Isolated fixtures and private evidence are retained. Console cleanliness beyond the failed step, native UI linkage and LAG browser acceptance remain unproven. Further work requires a distinct user-approved gate; no automatic repeated attempt was launched.
Latest browser evidence supersedes the earlier open-acceptance remarks above: following user-approved browser cleanup and a complete read-only external-script audit, one corrected three-case command ran 2026-10-07T20:57:55Z–20:58:12Z: one case passed, one failed, one did not run. Access SW01 1/3 → SW03 1/4 saved through the real UI with HTTP 200; both reciprocal IDs and display names persisted after reload. The peer panel on the slug route showed no false occupied-port warning. The parent read the full 116-line external spec, run log and per-case console/API evidence. No console/page errors or HTTP errors were recorded for the executed cases. Evidence: `/tmp/opencode/viewer-data-qr-val/phase5/`.
The second case proved the visible warning for genuinely occupied SW02 1/3 ↔ SW04 1/3, but its final cancel/persistence check did not complete: the script expected all dialogs to disappear immediately and omitted the existing unsaved-changes confirmation. The saved snapshot explicitly shows `Unsaved changes` with `Cancel` and `Leave`; this is a test expectation failure, not a demonstrated application defect. No override was saved. The LAG case did not run. No retry or source change was made. The completed Access case is reusable; remaining checks can use the now-linked isolated Access fixture without resetting it. The owned production server was stopped and port 3362 reported free. Package, lockfile, both new tests, original auth state, diff and 18-path status were reported unchanged during validation. Further attempts require explicit approval; no complete three-case acceptance or full LAG browser certification is claimed.
A separately approved remaining-two-case command ran once on 2026-10-07T21:07:33Z–21:07:46Z, reusing the passed Access fixture without resetting it. The occupied-peer case passed: the warning remained correct, Cancel/Leave discarded the draft, and API checks confirmed both existing reciprocal pairs unchanged. The LAG test body completed all functional assertions: the real edit PUT returned HTTP 200, both groups had exact member sets and reciprocal remote device IDs, all four member ports had correct group IDs and reciprocal port links after reload, and the reopened editor showed the saved remote switch. However, its console guard failed on one unexplained `TypeError: Failed to fetch`; the command exited 1 (one case passed, one failed). There were no recorded HTTP errors, and the occupied-peer case had no console/page errors. This is not a clean LAG pass or stage completion. The parent read the actual spec, run log and case-console JSON. Evidence: `/tmp/opencode/viewer-data-qr-val/phase6/`. No investigation, retry, application change, fixture reset or error masking followed. Own server PGID 1085005 was stopped; port 3362 was free, and original auth/package/lock/both tests/18-path status were reported unchanged. Any request-abort explanation remains a hypothesis until independently evidenced.
The separately approved read-only console analysis found no demonstrated persistence/API defect, but did not establish the failed request. The test reloads immediately after the PUT response, while the UI still awaits its LAG refresh and then emits a saved event whose parent handler awaits switch and LAG GETs. The parent independently read these source paths (`LagGroupSlideover.vue:477–503,610–624`, switch detail `onLagSaved:741–745`). Navigation interrupting one of those requests is a source-supported hypothesis, not a confirmed cause. Saved console data contains no request-failure URL, timestamp, stack or location, so transient network failure cannot be excluded. No new runtime, test, fix or error suppression followed this analysis. A clean observed save after the UI refresh completes could establish the intended acceptance condition, but disappearance of the error alone would not retrospectively prove which request failed in the earlier run.

The separately approved instrumented phase7 command ran once on 2026-10-07T21:13:56Z–21:14:06Z and exited 1. All functional assertions completed: the existing linked LAG saved with HTTP 200; the slideover LAG refresh and both parent refresh GETs returned 200 before reload; exact group IDs, member sets and reciprocal links remained unchanged after reload; the reopened editor retained SW06 and both port mappings. The captured run had no console errors, page errors or HTTP 4xx/5xx. However, the external script then issued an unnecessary second `page.goto` immediately after reload and API checks, aborting requests from the freshly loading page. Its final `bad` assertion therefore failed. The parent read the entire 69-line spec, failure log and independently summarized `results/case7.json`: exactly 10 GET failures, all `net::ERR_ABORTED` at 4410–4413 ms, coincident with the second navigation at 4409 ms. The agent's reference to 72 flagged events was incorrect (it reflected expanded assertion-diff lines). Evidence: `/tmp/opencode/viewer-data-qr-val/phase7/`. This establishes the observed save/refresh/persistence behavior without console errors, not a green complete browser command, and does not retrospectively prove the cause of phase6's earlier `Failed to fetch`. No product fix, error suppression or further test retry followed. Owned server PGID 1088002 was stopped and port 3362 reported free; package, lockfile, original auth state, both new tests, diff and 18-path status were reported unchanged. No foreign browser/MCP process was touched. All three intended functional flows now have scoped evidence across separate commands; formal clean browser-command closure remains open, without certification of other LAG variants, native login or provider flows.
The test domain still runs the 0.41.0 image `sha256:279c80a9f4b5…`, unchanged. No commit, push, release or deploy is claimed.

---

## Previous Stage (historical: Viewer Data Management and QR access, scoped)

Date: 2026-10-07
Stage: Viewer Data Management and QR access correction (branch `fix/viewer-data-qr`, version 0.41.1 prepared) — **SCOPED LOCAL CHECKS COMPLETE; NOT committed, NOT released**
Scope: patch bugfix 0.41.0 → 0.41.1. The viewer UI hides the admin-only Data Management page (sidebar entry hidden, direct `/data-management` shows no content, content hidden on role loss) and lets viewers view/copy/download (SVG/PNG) the existing switch and patch panel QR code (external phone scan; no built-in camera scanner; neutral notice for missing/revoked links; no creation, regeneration or revocation by viewers). Backend policy, schema and dependencies are unchanged; ordinary exports/templates stay viewer-allowed at the API; public URLs `/p/<token>` and `/p/pp/<token>` are stable; the Patch Panels module toggle stays enforced.
Evidence so far: backend handler tests `tests/viewerQrAccess.test.ts` ran 7/7 passed (isolated DB, real auth middleware and route handlers; not HTTP integration; literal 201/204 statuses unproven because `setResponseStatus` is stubbed) on the first real execution after `nuxt prepare`. The earlier attempt ran 0 tests because the ignored `.nuxt/tsconfig.json` was missing in the new worktree (setup cause, not an application regression).
Implementation: Data Management has an admin route guard and role-loss content cleanup; QR read controls are available to resolved authenticated users while token mutation controls and handlers remain admin-only. Review also caught and corrected two Patch Panel header action gates and revoke/loading/confirmation cleanup during role loss. The existing layout and backend policy are unchanged.
Verification: one whole-project lint passed (34 s), current typecheck passed (19 s), full unit suite passed (73 files / 1048 tests, 98 s), and production build passed (156 s). An isolated dev instance reported 0.41.1 and `database_ok: true`. One isolated no-cache Docker build passed (304 s), its fresh runtime was healthy with SQLite integrity `ok`, all 11 migrations finished, zero rolled back, and UID 1000. The parent directly read the retained `.version` marker as 0.41.1. Retained image: `ezswm:viewer-data-qr-0.41.1-uncommitted-20261007T185603Z`, full ID `sha256:e5e6a082432ed8f22a6d295c532f5420286b2e9e73626111e8b87d29638949ad`; evidence/data: `/tmp/opencode/viewer-data-qr-docker-0.41.1-20261007T185603Z`. Non-fatal sourcemap, VueUse-comment and chunk-size warnings remain.
Browser history: the first four-case round stopped in case 1 because `getByRole('navigation').first()` found no element; zero cases passed and cases 2–4 did not run. A separately approved source-contract audit found a fixture bug: the initial-site response is `{site,migrated}`, but the external spec used `response.id`, producing undefined `site_id` and unasserted 400 responses for all synthetic entity creation. The corrected external script reuses the existing site and accounts, asserts every fixture response and token state, uses actual header structure rather than icon CSS, and leaves the app source unchanged. Evidence for the first failure remains `/tmp/opencode/viewer-data-qr-val/results/`.
Browser result (one corrected production round, 2026-10-07T19:22:51Z–19:23:14Z): three cases passed. The Viewer has no Data Management sidebar entry, cannot remain on its direct route and retains Settings Account access; active switch and patch panel QR codes show their expected public URLs and nonblank canvases, SVG/PNG downloads have valid content, and no Viewer token/entity write request occurs; all four missing/revoked fixture branches show the neutral notice without token-mutation controls or requests. Patch Panel header Edit/Delete are absent for Viewer and present for Admin. These are scoped functional results, not a clean-console acceptance.
Diagnosis and closure: the fourth case's text-count failure came from one visible toast title plus the accessibility live-region copy, not two visible notices. The parent reviewed the failure screenshot, and a read-only source audit mapped the null `collapsed`/`size` errors to Nuxt UI's persisted sidebar cookie being deleted by the external script's mid-session `clearCookies()` call. This pinned upstream behavior is unchanged from the baseline; it did not justify an application or dependency change. Evidence for that failed round remains in `/tmp/opencode/viewer-data-qr-val/phase2/results/` and `phase2/observed.log`.
Final targeted browser command (separately approved, 2026-10-07T19:34:57Z–19:35:10Z): only cases 2 and 4 ran, both passed (10.7 s). The external script used a fresh Admin browser context instead of deleting cookies on a mounted app, and checked the exact visible toast title rather than its hidden announcement copy. Active switch/patch panel QR display and SVG/PNG downloads passed with zero Viewer writes and zero console/page errors or error responses; the fresh Admin context retained its controls without errors. The mocked Patch Panel DELETE 403 caused one visible access-change notice, closed the confirmation, removed admin actions, cleared the spinner and issued exactly one DELETE with no retry. The only console/error response was that expected mocked 403; per-case logs contain zero unexpected errors. The parent read the actual assertions and `/tmp/opencode/viewer-data-qr-val/phase3/case-console.json`. All four intended functional cases are covered across successful cases in two commands, not a single four-case pass. Server authority is independently covered by the seven real middleware/handler tests; role loss in the browser remains mocked. QR triggers have a pre-existing missing accessible-name limitation and were located by unique header structure for normal clicks; no German browser round, real phone scan, native login-form or real IdP flow was tested.
Verification history and safety: the new-worktree first test invocation ran zero tests before `nuxt prepare`; the first actual seven-case execution passed. The dev launcher initially backgrounded a command chain that never started the server, then started the isolated server once. Docker required checks passed; an extra wrong-path setup probe returned 401 and an unnecessary follow-up table query failed from command quoting, neither retried. The correct setup endpoint reported a fresh instance. Both approved follow-up browser commands reused the current production artifact; only external scripts and migration-status metadata changed. The final command reused the existing synthetic fixtures without token creation or settings writes. Own dev/production/Docker processes and network were cleaned up, ports 3361/3362 are free, existing auth state and other containers were preserved, and no product source changed during validation. Package, lockfile, original test-auth file, repository QR test and tracked diff were unchanged across the final command. Completion is limited to the documented local scope, not exhaustive browser, locale or external-provider certification.
The test domain still runs the 0.41.0 image `sha256:279c80a9f4b5cd3836820f0b73401d14258e5fbf820024afc1197a040cf8accb`, unchanged. No commit, push, PR, merge, release or deploy is claimed. Released PR #295 and all earlier phase evidence below stay historical.

---

## Previous Stage (historical)

Date: 2026-10-07
Stage: CI correction for PR #295 (branch `fix/viewer-readonly-ui`, version 0.41.0 still prepared) — **LOCAL FIX VERIFIED; correction commit/push pending; NOT released**
Cause: the pull-request CI job `test` (run 37593537434, head `d629828`) failed once: `tests/dockerBuildContext.test.ts` > "keeps the documented example, with negations AFTER every exclusion" — `AssertionError: expected 10 to be greater than 12`, 1 failed / 1040 passed. An earlier branch commit had added `.slim/` after the `!.env.example` exceptions in `.dockerignore`. Earlier local checks on this branch were scoped and never ran the whole unit suite.
Fix: the existing `.slim/` line was moved above `.env` (after `.git`) so both negations are the last rules; the same 13 patterns remain, each once. The ignore semantics are unchanged: `.slim/` and the `.env*` files stay excluded and `.env.example` stays preserved. Tests, app code, docs guides, package version and lockfile are unchanged.
Verification (local, Node 22.23.2, pnpm 11.0.9): `pnpm test tests/dockerBuildContext.test.ts` — 1 file / 3 tests passed (8 s); full `pnpm test` once — 72 files / 1041 tests passed, 0 failed (92 s). No new Docker build was run for this reorder, and CI is not yet green: the earlier failure stays recorded here as history and CI must be re-run on the pushed fix.

---

## Previous Stage (historical)

Date: 2026-10-07
Stage: Mobile dashboard KPI layout (branch `fix/viewer-readonly-ui`, version 0.41.0 still prepared) — **LOCAL IMPLEMENTATION + SCOPED CHECKS COMPLETE; PR PREPARATION APPROVED, NOT released**
Scope (approved): on phones and compact widths below the `sm` breakpoint the four KPI cards at the top of the site dashboard (`app/pages/sites/[siteId]/index.vue`) are shown as a 2×2 grid; tablet and desktop layouts and the full-width dense panels stay unchanged. Documentation is included in the EN/DE 0.41.0 changelogs and the Dashboard Overview section of both user guides; implementation and verification are tracked separately below.
Implemented: only the four KPI cards were changed to a two-column phone grid, with compact padding, vertically arranged contents, 36px icons, 20px counters and 12px labels. At `sm` and above, the previous two/four-column breakpoints, spacing, horizontal contents, icon sizes, default icon shrink behavior and typography are restored. Other widgets, links, labels, counters, authorization and backend code were not changed. Targeted page ESLint and whitespace checks passed.
Scoped checks: one current `pnpm typecheck` passed (51 s); one isolated `pnpm dev` startup returned health 0.41.0 with `database_ok: true`. One Docker no-cache build, including the production build, passed; one isolated runtime passed health, UID 1000, all 11 finished migrations, SQLite integrity and the initially incomplete setup check. Non-fatal build warnings remain (font-provider fetch retry, module-preload sourcemap, VueUse PURE comments and large chunks). Evidence/data: `/tmp/opencode/mobile-dashboard-final-20261007T080732Z`; retained image `ezswm:mobile-dashboard-0.41.0-uncommitted-20261007T080732Z` = `sha256:91cc1722a63c3ed0e172c97841a8631f9ab530a89ed932f61256719d0aa3e8f6`, built from the dirty working tree, not from HEAD alone.
Browser evidence: actual Chromium rendering of that build with a complete mocked dashboard-statistics response. The final harness run passed seven measurements: EN at 320/390/430/768/1280 px and DE at 320/390 px. Phone cards were two columns/two rows with no KPI or text overflow, including a seven-digit count; 768 px retained two columns and 1280 px four, with the previous wider-screen computed styles. Existing link targets were checked using the site slug. Parent reviewed the DE 320px and EN 1280px screenshots and the recorded results. These are synthetic counts, not proof of server-derived authorization-dependent totals or a native login/SSO flow; no full suite or repeat Users programme was run.
Verification deviation: the browser harness was run three times despite the stop-on-first-failure instruction. The first failed on a site-ID lookup before layout checks, the second on an incorrect UUID-based link expectation (the page uses the site slug), and only the third completed the seven measurements. Only external scripts changed; no application fix or rebuild followed these harness failures. The repeated seed requests then returned expected 403 responses and the harness used API login. The final run recorded no console errors, warnings or page errors; four script requests aborted during navigation, with their cause not independently established. No further retry was authorized or performed by the parent.
Cleanup: only the isolated dev process group and Docker container/network were removed; ports 3361/3362 are free, private auth/JWT files were removed, and image/data/evidence were retained. The source fingerprint and original test-auth hash were unchanged during verification. Pre-existing containers/images/networks/volumes were unchanged except for the new retained image, including the test domain and tunnel.
Deployment: the test domain still runs the 0.41.0 image `sha256:279c80a9f4b5cd3836820f0b73401d14258e5fbf820024afc1197a040cf8accb` (container `7a757d2115acfdedb0eab5c137f0d6945f27aebcfcd05bd55a9aaf46f78f0dbe`); this layout change is NOT live there and no new test-domain update is approved. `package.json` stays at 0.41.0.
Git publication: the user approved committing the completed changes, pushing `fix/viewer-readonly-ui` and opening the 0.41.0 pull request. Merge, release/tagging, production deployment and another test-domain update remain separate approvals. Earlier stages below retain their historical commit/deployment status at the time of those checks.

---

## Previous Stage (historical)

Date: 2026-10-07
Stage: Admin Users management UI and Login icon fix (branch `fix/viewer-readonly-ui`, version 0.41.0) — **LOCAL IMPLEMENTATION + SCOPED CHECKS COMPLETE; PREPARED, NOT released, NOT committed**
Status: the 0.40.2 version was only prepared and never released (last actual release 0.40.1); its unreleased changes are folded into the 0.41.0 minor version. No commit, merge, push, release or deployment is claimed; `package.json` stays at 0.41.0.
Implemented locally (`app/pages/users/index.vue`, locales, `tests/usersManagementApi.test.ts`): Admin create of local accounts (role defaults to Viewer); edit of local display name, role and language (username immutable); confirmed delete of any other account; own-account delete blocked in the UI; the last local emergency admin cannot be deleted or demoted (backend 409). OIDC accounts: no edit affordance and no PUT from the UI (identity-provider managed, roles follow provider mapping), no issuer/subject rendered; delete warns that access at the identity provider is not revoked and the account may be recreated at the next permitted SSO login; activity history is kept and author attribution is removed (null author). A created-date column helps tell duplicate display names apart without exposing provider identity. Viewers get no Users nav entry, list, direct route or admin user list/management API access (own-profile PUT unaffected); default auth gates unchanged. Login page: the extra network icon above the title was removed (3 lines); the ezSWM logo is kept.
Fixes found during verification (also in the 0.41.0 changelog): the create endpoint (`server/api/users/index.post.ts`) now answers invalid requests with a generic HTTP 400, and the Role/Language dropdown options in the create and edit dialogs open above the modal overlay (`:ui="{ content: 'z-[210]' }"` on the four selects in `app/pages/users/index.vue`).
Final typecheck history: the first `pnpm typecheck` failed once with three TS2322 errors at `app/pages/users/index.vue:161,197,242` (log `/tmp/opencode/users-final-closure-20261007T072115Z/typecheck.log`): the three Cancel-button inline assignments (`showCreateDialog = false`, `showEditDialog = false`, `showDeleteDialog = false`) returned a boolean while the typed UButton click handler requires `void | Promise<void>`. They were changed mechanically to void arrow handlers (`() => { showXDialog = false }`; same close behaviour, no other change). After that, targeted ESLint of the page passed (3 s) and the one current `pnpm typecheck` PASSED (exit 0, 57 s); logs: `/tmp/opencode/users-final-closure2-20261007T072645Z/eslint.log`, `/tmp/opencode/users-final-closure2-20261007T072645Z/typecheck.log`. This is a scoped check, not a full lint or test suite.
Checks (separate scoped runs, NOT the whole project and NOT a full suite): 9 tests in `tests/usersManagementApi.test.ts` passed after the generic 400 change, plus 20 existing tests (usersOverviewApi, useAuthRefresh, viewerPermissions) passed = 29 unique targeted tests; targeted ESLint of the changed page/tests passed after the last changes. The unit harness uses a response-status stub, so HTTP 201/204 are not proven by unit tests; they were observed against a real isolated production server (phase 2: `/tmp/opencode/users-final-source-browser-20261006T222043Z/phase2`: 201, 400, 204).
Browser acceptance on an isolated production build (155 s, API 400 + dropdown fix included), API-seeded admin session, synthetic `e2e_um_*` accounts only: a focused scenario passed all four dropdowns (normal pointer clicks, menu content z-index 210, option hit-test OK, create 201, edit 200, values persisted after reload; `/tmp/opencode/users-dropdown-production-20261007T064119Z`). The 7 Users cases are covered across TWO successful runs, not one 7/7 run: the real create/edit case in `/tmp/opencode/users-seven-final-20261007T065555Z` and the other 6 in `/tmp/opencode/users-six-reviewed-final-20261007T071021Z` (18.7 s). The real parts exercised the real handlers (delete, own-account demotion rejected with 409 and persisted, viewer 403); OIDC rows and the mid-draft 403 are mocks and prove client behaviour only, not a provider flow. The tests' console observer saw no unexpected errors (expected 4xx annotated); this is not a claim of a globally clean console. Test-only readiness/locator corrections in `tests/e2e/users-management.spec.ts` followed earlier failed attempts; the application behaviour was not weakened.
Earlier Docker artifact (verified before the Cancel-handler type correction, superseded by the latest artifact below; its image and data are kept): `docker compose build --no-cache` PASSED (295 s; warnings non-fatal, not a clean build: font provider fetch retry, module-preload sourcemap, VueUse PURE comment removal, chunks > 500 kB) and the container became healthy: `/api/health` version 0.41.0, `database_ok: true`, 11 migrations applied to a fresh data dir, SQLite integrity ok, UID 1000. Image `ezswm:users-final-0.41.0-uncommitted-20261007T071259Z` = `sha256:da02b24682ee50504bbe74f05a5cbec8b6ac7be013077e9e81260a55add928d4`, built from the dirty working tree (no commit ID); evidence/data in `/tmp/opencode/users-final-docker-0.41.0-20261007T071259Z`. Cleanup used two `compose down` commands (the first failed on missing `JWT_SECRET` interpolation, the second with a dummy value; no build/runtime retry); only the own container and network were removed, all other containers, images, networks and volumes were unchanged. The setup-status probe used a wrong route (401) and is not claimed; no UI, provider or account acceptance was run in Docker.
Latest Docker artifact (isolated, not the live test domain; built from the dirty working tree after the three-line Cancel type correction, no commit ID): `docker compose build --no-cache` PASSED (298 s; non-fatal warnings: font provider fetch retry, module-preload sourcemap, VueUse PURE comment removal, chunks > 500 kB; not a clean build) and one runtime became healthy: `/api/health` version 0.41.0, `database_ok: true`, 11 migrations found and applied to a fresh data dir (11 finished, 0 rolled back), SQLite integrity ok, process UID 1000, data dir `1000:1000` mode 700, no error/fatal lines in the runtime log, `/api/setup/status` reported `setup_completed: false` on the fresh data. Image `ezswm:users-final-0.41.0-uncommitted-20261007T072754Z` = `sha256:279c80a9f4b5cd3836820f0b73401d14258e5fbf820024afc1197a040cf8accb` (supersedes `sha256:da02b246…`, which is kept with its data). Evidence/data: `/tmp/opencode/users-final-docker-0.41.0-cancel-types-20261007T072754Z`. The working-tree fingerprint was identical before the build and after the runtime. Cleanup: one `compose down` removed only the own container and network; snapshots of all other containers (including the live test domain `f4e6a500` on image `eb100c2e`, 0.40.2, and the tunnel), images, networks and volumes were unchanged except for the new image; port 3361 is free. This is HTTP health, migration and integrity evidence only, not UI acceptance in Docker.
Deployment (2026-10-07, explicitly approved): the test domain now runs 0.41.0 image `sha256:279c80a9f4b5cd3836820f0b73401d14258e5fbf820024afc1197a040cf8accb`, container `7a757d2115acfdedb0eab5c137f0d6945f27aebcfcd05bd55a9aaf46f78f0dbe`, built from the verified dirty working tree. One guarded image-only deployment passed (`DEPLOY_OK`, exit 0, 13 s; no rebuild or rollback): loopback/public health 0.41.0 with `database_ok: true`, 11 unchanged migration rows, unchanged setup/OIDC status, secrets signature and unrelated containers/tunnel. A fresh stopped-container whole-data backup was hash/owner/mode checked with scratch SQLite integrity; the automatic raw SQLite archive `20261007T074123Z_from-0.40.2_to-0.41.0` was also verified, and both previous archives were preserved. Evidence and backup: `/tmp/opencode/ezswm-oidc-test/release-users-0.41.0-20261007T073601Z`. The previous 0.40.2 image is retained under immutable rollback tag `ezswm:rollback-0.40.2-eb100c2e70ac-20261007T073601Z`. Deployment checks cover HTTP/status/filesystem only, not browser login or the provider flow. No existing accounts were edited or deleted, no Git publication or production update occurred; 0.41.0 remains uncommitted and not released.
Limitations: native UI login was not completed (an earlier harness setup failed; no product login defect was found and the programme is not repeated), real OIDC/SSO and a full test suite were not run, and historical Viewer variants not exercised here remain with their prior stage records.
Documentation: user guides (EN/DE) have Create Viewer / Edit / Delete procedures plus safety, SSO-return and author-loss notes; changelogs (EN/DE) have the 0.41.0 entry; `SPEC_FRONTEND.md` Users section updated.

The earlier phase records below are kept unchanged as historical evidence (they refer to the prepared 0.40.2).

---

## Previous Stage (historical)

Date: 2026-10-06
Stage: Viewer read-only UI — Switch, Sites/VLAN, Networks/IPAM, Patch panel/Layout template and Topology families (branch `fix/viewer-readonly-ui`, base main `617245fc`, prepared version 0.40.2) — **IMPLEMENTATION COMPLETE for the planned families; scoped final verification PASSED; local release preparation only (not released, not an exhaustive audit)**
Status: the Switch-family, Sites/VLAN, Networks/IPAM, Patch panel/Layout template and Topology UI work are implemented and were checked in scoped isolated runs; the planned Viewer UI families are complete for this stage and the scoped final verification passed (see the Final verification record). 0.40.2 in `package.json` is a prepared version only: nothing here claims a release, merge, push or deployment (last released: 0.40.1).
Auth forced role refresh follow-up (local, implemented, uncommitted and awaiting the local checkpoint with these docs; scoped checks PASS; stage in progress, not a new release): the original scoped source finding is kept below (a mutation 403 joined an older in-flight `auth/me` request that could have started before the role change and could still answer Admin). Change in `app/composables/useAuth.ts` only (25 insertions, 2 deletions; public API, server, middleware, utils, locales, initial auth, 401 vs 5xx handling and profile/logout/login behaviour unchanged): on an infrastructure 403 the handler no longer joins an older refresh; it invalidates that older refresh and starts one fresh `auth/me` request, published as an immutable `{promise, generation}` batch that each handler captures locally; concurrent 403s join the same batch (one `demoted`, the others `already-handled`, one notice), a normal refresh joins it, an auth transition (login, setup, logout) invalidates it, and a handler whose batch generation no longer matches returns `already-handled` without a notice; the batch cleanup is identity-checked so an old completion cannot clear a newer batch. There is no mutation retry. The older request keeps running but its answer is ignored; only the fresh post-403 `auth/me` resolves the UI role. Evidence: new `tests/useAuthRefresh.test.ts` (6 composable tests against the real composable with the Nuxt-resolved Vue package reused and a fresh app object and state per test and a deferred `$fetch` mock; client-side only, SSR not tested); the expected-red run before the app fix failed deterministically on the missing post-403 `auth/me` request (not on an import or harness error); all 6 passed after the fix, a strengthened case 4 (a third 403 joined after the old batch A completes, proving the old cleanup cannot clear the live batch B) also passed, and the earlier typecheck and scoped ESLint were clean. Independent security review: approved. Native isolated browser checks (own switch, Editor demoted in the database and restored, held routes released, own 3217 server stopped): Case A 11 checks PASS (an old normal background `auth/me` answered Admin 200 and was held; real database demotion; native Save PUT 403; a new `auth/me` issued after the 403 returned Viewer 200; read-only with one toast and no PUT retry; after releasing the old Admin 200 the state stayed Viewer; the switch and all ports, timestamps included, were unchanged). Case B first run FAILED only on my own assertion that expected zero toasts: the data-management page already showed its role-lost notice before the held reply was released (its watcher on edit rights, lines 540-551, raises it on logout; the toast origin was not instrumented, only source-consistent), so this was a wrong harness expectation and not a session resurrection; the failure is kept on record. The user-approved remaining-only Case B run then passed all 11 checks (a held forced Viewer 200 after a backup GET 403; native Logout POST 200; user null on `/login` before the release; after releasing the old reply still null, no new toast by element identity, one backup request and one logout request; a fresh protected `goto` redirected to `/login`). Only the expected 403 resource console errors were seen, no other browser errors; the browser monitor cannot see SSR. Limits: an `auth/me` network error or a 5xx does not give a fresh role (the last resolved role is kept), while a definitive 401/404 still ends the session as before; a 403 callback arriving after an already completed login cannot be told apart without caller changes and is out of scope; not all roles are guaranteed to refresh immediately; backend policy, own-profile handling and the provider are unchanged. The earlier statements about the joined stale auth refresh remain as history and are marked as addressed. Remaining known qualifiers (not changed here): clearing the helper role to Automatic is a server no-op, read-only to admin promotion needs a reopen, and empty-cache reuse is untested. All agreed rest-point tasks are now resolved at their stated scope; this is not a claim of all variants, a full provider run or a full suite. A fresh overall verification and a user-authorized test deployment are separate steps and are not automatic. The prepared 0.40.2 (not released, last release 0.40.1) is unchanged; the test domain still runs the old image for HEAD `0ac1633`, so the port metadata, Cancel, template, topology and auth fixes are local only and NOT deployed; there was no latest production build or Docker run.

Topology node identity follow-up (local, implemented, uncommitted and awaiting the local checkpoint with these docs; scoped checks PASS; stage in progress, not a new release): reproduction on the previous HEAD with two own legal, distinct switch names (`Topology-Collision-Alpha` / `-Bravo`) that both render the same visible `Topology-Collision…`: a native drag sent one PUT with one position key for two rendered nodes, because the node ID was read back from the visible, possibly truncated label (exact text, else prefix match). Change (3 source files, no server/composable/permission/reset/export change): the existing transparent interaction rect of each node carries an invisible `data-topology-node-id`; the drag-end reader takes a full snapshot of all rendered nodes and a new pure helper `collectTopologyNodePositions` keys each world translate by that ID (known IDs include ghost nodes as before; missing/unknown IDs and malformed or non-finite numbers are omitted; no name fallback) instead of merging a partial event map. Evidence: `tests/topologyNodePositions.test.ts` 6 cases; the first run was 5 of 6 (a `parseFloat` leniency accepted `1.2.3`), a bounded `Number()` correction then gave 6 of 6; typecheck and scoped ESLint for the three files passed earlier and the helper-only ESLint passed after the correction (not repeated). Native isolated browser rounds with own fixtures (deleted afterwards, HTTP 204, counts 0, own 3217 server stopped, roles unchanged): `topo-id-verify` Admin case 27 checks PASS (marker count 1 per real UUID; native drag of A gave one PUT 200 with both UUID keys, body equal to the DOM world positions, the layout GET and the raw row; a second drag of B gave one more PUT 200 with both keys, A retained and B changed; full switch entities unchanged; after a reload each marker rendered at its persisted position; the A inspector showed the full name and its own switch link); the Viewer part passed 11 positive checks (local and persisted positions unchanged after real drag attempts, timestamp unchanged, zero writes, Reset hidden) and then failed on a temporary harness predicate that wrongly treated the allowed `GET /api/settings` as admin-only, which is not an application defect; the user-approved remaining-only run `topo-id-viewer-inspect` passed 9 checks (full name `Topology-Collision-Bravo`, B's real UUID in the open-switch link, Close, an unchanged empty layout so no timestamp was involved, zero writes, no admin-prefix reads). Limits: one tested legal pair of identical visible names, not every possible name set; ghost-node handling is covered by a helper unit test and the server ownership filter is unchanged; no native browser export check; the browser monitor cannot see SSR; no provider, full suite, latest production build or Docker run for the latest source; the previous build applies to the old HEAD. The prepared 0.40.2 (not released, last release 0.40.1) is unchanged; the test domain still runs the old image for HEAD `0ac1633`, so the port metadata, Cancel, template and topology fixes are local only and NOT deployed. The joined stale auth refresh noted here as open was addressed by the later auth refresh follow-up above. Earlier qualifiers stay (helper-role null clear is a server no-op, read-only to admin promotion needs a reopen, empty-cache reuse untested).

Template block ID preservation follow-up (local, implemented, uncommitted; scoped checks PASS; not one full suite): the Admin template editor now sends the persisted block `id` (kept separate from the local `_uid`; blocks added in the session have none), the update schema accepts an optional non-empty string id (arbitrary historic ids, not UUID-only; empty means none) and rejects duplicate ids across units, and `layoutTemplateRepository.update` (units saves only, before any write) preserves a supplied id only if it belongs to the template's current blocks: unknown, stale or foreign ids give 409 with a reload message, duplicate supplied ids give 400, and blocks without an id get a fresh uuid; a payload where all blocks have no (or empty) ids intentionally re-mints every id (legacy behaviour). Currently stored duplicate ids give an explicit 400 on a units save only when any id is supplied (no automatic renumbering, no migration, no data repair); metadata-only updates without units are unaffected. Create (schema strips ids) and duplicate (fresh ids) are unchanged. Evidence: the layout template repository test file passes 13 of 13 (5 existing + 8 new: schema parse, id preservation across description/full units/reorder/unit move, new block fresh id, legacy no-id and empty-id remint, 409 foreign/unknown with the template unchanged, 400 duplicate with the template unchanged, stored duplicate behaviour, duplicate/create fresh ids); typecheck and scoped ESLint PASS. Native isolated browser rounds (own template, deleted afterwards; count 0, admin role unchanged, own 3217 server stopped and freed): C1 a native Description save sent the real block ids and no `_uid`, and the raw stored `units` were identical (ids included), with only the template's description and `updated_at` changing; the first C2 attempt FAILED on a temporary harness selector (the move-down locator also matched the select chevrons), a remaining-only run was then user-approved and passed: C2 a native move-down kept both ids and contents and only the order and timestamp changed; C3 a native Add Block with start index 10 kept the existing ids and content and the new block had no id in the request and a fresh unique id after saving; C4 (HTTP, not native UI) duplicate gave all fresh unique ids with equal content, and a foreign id and an unknown id gave 409 and a duplicate id gave 400, with the full template (GET and raw row, timestamps included) unchanged. This closes the earlier pp-templates30 block-id regeneration observation, which is kept below as historical evidence. Limits: unit-move and the schema create-strip behaviour are covered by the unit tests only (the new-block case also ran natively as C3); a native clone or import flow was not run; the browser monitor cannot see SSR; no production build or Docker run for the latest source (no reruns); no baseline proof. The prepared 0.40.2 (not released, last release 0.40.1) is unchanged; the test domain still runs the old image for HEAD `0ac1633`, so the port metadata, Cancel and template fixes are local only and NOT deployed. The topology node-name prefix mapping risk has since been addressed by the later topology node ID follow-up above. The joined stale auth refresh item has since been addressed by the later auth refresh follow-up above. No separate topology or auth item is pending from this list; previously known qualifiers stay (helper-role null clear is a server no-op, read-only to admin promotion needs a reopen, empty-cache reuse untested).

Port panel Cancel-during-loading follow-up (local, implemented; scoped checks PASS; not committed by this entry): one instrumented pre-fix probe showed an "Unsaved changes" prompt on a native Cancel with no edit only in the sequence earlier Save, close, reopen with the real options GET held (`baselineReady` false); a freshly loaded page with the GET held and a reopen with options loaded closed cleanly. The probe could not read the guard snapshot or dirty flag; the stale-guard lifecycle (a save closes the panel without resetting the snapshot, so the next open compared against the old snapshot until the options settled) is a source-consistent explanation, not an internal trace and not a historical baseline proof (the original code was not rerun). Change, in `SwitchPortSidePanel.vue` only: the guard reads a canonical state that represents an unresolved pending switch link by its pending IDs, a synchronous guard snapshot is taken from the frozen seed at the end of both rehydrate paths (open and port change) before any await, and stale selected switch/port IDs are cleared before the pending IDs are assigned; the shared guard, helpers, server, template and copy are unchanged. Affected typecheck and scoped ESLint PASS (one each). Native isolated browser round `cancel-fix-verify`, all 5 scoped cases PASS (separate from the 19 helper unit cases and earlier metadata rounds, which were not repeated): A fresh typed edit while options were held showed the Unsaved prompt, its Cancel (Stay) kept panel and draft, Leave closed with zero writes and unchanged raw rows; B after an earlier Save, reopen with the GET held and no edit, Cancel closed with no confirm and zero writes; C reopened-instance typed edit during the hold showed the prompt, Leave closed with zero writes; D draft typed while held, released, native Save sent only `description` and `expected_updated_at` with unset metadata preserved; E a switch-linked port closed cleanly with the GET held and with options loaded, link rows unchanged; a late GET after closing did not reopen or change anything. Limits: no pre-fix run of case A was done, so no before/after claim for typed edits; the native Cancel click call took about 4.7 s to return in the verification and about 4.2 s in the probe (unexplained, not claimed instantaneous); the browser monitor cannot see SSR; no production build, Docker, provider or new test-domain validation; the test domain still runs the old build for HEAD `0ac1633`, so neither the metadata fix (`55e7074`) nor this guard change is deployed. Unchanged limits and deferred items: read-only to admin promotion needs a reopen, empty-cache reuse is untested, clearing the helper role to Automatic remains a server no-op, and topology node-name prefix mapping and joined stale auth refresh were untouched at that time (template block ID churn, the topology node-name prefix mapping and the joined stale auth refresh were addressed by the later follow-ups above). No release is claimed; the prepared 0.40.2 entry (last release 0.40.1) is unchanged.

Port metadata save-preservation follow-up (local, implemented; separate scoped checks PASS, NOT one full suite; not committed by this entry): a native Description-only Save on a port with unset metadata reproduced five unrelated raw normalizations (`port_mode` NULL→`access`, `connected_device`/`connected_port`/`mac_address` NULL→`""`, `show_in_helper_list` NULL→1). The port side panel now builds a save candidate and a baseline from the rehydrated port (frozen seed, not the live form), sends only changed scalars, atomic VLAN groups (mode/access/native/tagged) and atomic connection groups, adds the unchanged link IDs plus the sync flag when a VLAN change is saved on a switch link, skips the PUT when nothing changed, and propagates only actually changed shared fields to LAG members (never description/MAC/link IDs, no bulk when none changed). Save is disabled until the baseline is ready. Evidence: 19 helper unit cases PASS (10 new + 9 existing); affected typecheck and scoped ESLint PASS. Native isolated rounds, each scoped and run separately: S1 text typed during held option load was kept and saved description-only, no-edit reopen sent zero writes; S2 stored empty strings/NULL mode/hidden visibility preserved, explicit description clear emitted `""`, status+MAC saved only those fields; S3 a reused editor opened on a fully loaded link saved description-only with link metadata and peer rows unchanged; S4 LAG description edit sent one PUT and no bulk (sibling row unchanged), shared status sent one PUT plus one bulk with only `status`; S5 explicit mode/VLAN change sent the atomic VLAN group with raw diff limited to those four fields; S6 VLAN change on an already linked port sent the full VLAN group plus unchanged connection IDs and flag, the peer port and both configured VLAN lists synchronized, and the following description save sent only description with no peer resync. Two harness defects (a wrong VLAN trigger selector in S5, and request IDs anonymized before assertion in S6) were recorded and corrected in the harness; no application failure was inferred from them. Open/deferred, not fixed: (historical observation, now addressed by the Cancel-during-loading follow-up above) a Cancel attempt while options were held open did not close the panel within the test timeout; a read-only to admin promotion needs the panel to be reopened; reuse with an empty cache was not tested; clearing the helper role to Automatic (null) is still a server no-op and out of scope; an intentional VLAN edit may normalize a previously unset mode. The browser monitor cannot see SSR; no production build, Docker or new test-domain validation of this change was done, and the previous build applies to old HEAD `0ac1633`, so this fix is NOT deployed to the test domain. Other deferred items at that time (template block ID churn, since addressed by the later template block ID follow-up above; topology node-name prefix mapping, since addressed by the later topology node ID follow-up above; joined stale auth refresh, since addressed by the later auth refresh follow-up above) — none of these remain untouched. No release is claimed and the prepared 0.40.2 entry (last release 0.40.1) is unchanged.

Public port list sort follow-up (local, implemented and scoped checks PASS; not committed by this entry): the public port list has a fixed default order (RJ45, SFP, SFP+, QSFP, management, console, then numeric unit/index) that uplink, tagged-VLAN and disabled-status badges no longer disturb, existing filters unchanged, LAG-filter grouping by LAG name then type/unit/index, physical grid and admin views unchanged. Four offline cases using the actual extracted comparator passed (mixed connector families and usage/status, numeric unit/index, unknown-family fallback, LAG grouping), and one isolated typecheck passed; rendering and filter-chip interaction were not exercised. The test domain was deployed just before this patch, so this sort change is NOT deployed there; it keeps the previously deployed 0.40.2 image (`8dfa`) with the old sorting until a new authorized build and deploy. The Final verification record below remains evidence for the earlier code; no new build, browser check, push or merge is claimed for this comparator.
Goal: align the UI with the existing server-enforced Viewer role. Kept for viewers: browsing, search, details, ordinary exports and print, local display preferences, own profile/language, local password change (current password required; OIDC accounts have no ezSWM password) and logout. Admin behaviour and public pages are unchanged. Server permissions are unchanged and no role permissions or export restrictions are added (current exports include public tokens). Client role state can be stale until navigation/refetch/denied action; the server enforces immediately.
Implemented (Switch family): switch list/detail/port/LAG/create/public-access/QR print gates and read-only inspectors; centralized `canEditInfrastructure` role state with a single-flight `auth/me` refresh (generation-guarded) and one-time demotion handling on 403; Viewer QR print uses an existing non-revoked token via GET only (never creates or reactivates); stored language applied on full page load; the UUID→slug middleware forwards the request cookie on SSR. Sites/VLAN family (six pages: sites list/create/dashboard, VLAN list/create/detail): `canEditInfrastructure` gates the header, hover and empty-state create/edit/delete controls; page-level mutations, entry-confirmed deletes and post-await generation guards; no shared `useSites`/`useVlans` changes; direct create pages resolve auth before mount and redirect to the nearest `list?access=readonly`; mixed VLAN detail/panel stay readable with associated network navigation; on the dashboard only the subnet-create hint and the empty-state switch-create action are hidden; on role loss the site editor closes and drafts are discarded, the VLAN panel stays read-only (draft and delete dialog dropped, snapshot reset, no dirty-close save), and the first stale admin 403 refreshes the role once with one notice and no retry. Settings and Data Management are now guarded: admin-only writes/secret reads (settings save, OIDC config/check, backup download/restore, import) use the central 403 handler (`handleInfrastructureForbidden`, single-flight refresh, one access-changed notice, no retry); late file/OIDC responses are ignored by a page-local admin generation plus permission and file-identity checks; role loss clears the selected file/import/dialog state and falls back to Account/Export, while the personal Account/password dirty guard is preserved (one dirty tracker with an admin baseline); the own-profile save refreshes the user through `fetchUser` instead of writing the read-only user. Topology has a view-only adaptation (gated drag, autosave and Reset, read-only detail panel) that passed the scoped native browser runs listed in the Topology follow-up and the scoped final verification recorded below.
Checks (scoped, this isolated environment): `nuxt typecheck` PASS (after the UUID→slug cookie fix); five pure helper unit cases passed earlier (`tests/viewerPermissions.test.ts`); isolated Chromium checks passed for Viewer mouse/keyboard port and LAG inspection, direct create-link redirect, Viewer QR print (existing valid token GET only; missing/revoked fallback, EN/DE), ordinary print with a stubbed `window.print`, mobile ordering/favorites read-only (no persisted change), Admin port description save (PUT 200, persisted), Admin→Viewer demotion with an editor open (one PUT 403, no retry, read-only with one notice, port unchanged), delayed `auth/me` vs UI logout (no user resurrection), and one switch-UUID navigation (301→200, no hydration warnings). Expected console entries include the browser's own 403/404 resource messages; no claim that the whole application console is clean.
Not covered / pending: topology paths not tested in a native browser (Reset while a drag save is queued or in flight and role loss before a queued save is dispatched are covered by the 6 `topologyAutosave` composable tests but not by a native browser run; a late authorized 200, mobile tap, PNG export, and whether Reset closes an already open selection are not covered); runtime-unexercised Patch panel/Layout template paths (ordinary patch panel print link, QuickCreateModal, delayed public-token operations, demote→repromote); runtime-unexercised Networks/IPAM paths (VLAN association display shows a dash only: no VLAN fixture; network move and the `loadNetwork` role-loss reload race are source/typecheck-covered only); runtime-unexercised Sites/VLAN paths (dashboard network hint and empty-state switch action, associated-network links: no fixture; source guards retained); site/network UUID redirect branches (source-reviewed only); full test suite, OIDC/provider and public QR branch baselines, full SSR browser coverage. Browser monitoring cannot see SSR requests.
Final verification record (2026-10-06, local only; no testdomain/production update or publication): lint `--max-warnings=0` PASS, `nuxt typecheck` PASS and the production build PASS (the build log has non-fatal font-fetch, sourcemap, VueUse and chunk-size warnings; no blanket-clean claim). Tests: `tests/authMiddleware.test.ts`, `tests/oidcAuthPolicy.test.ts` and `tests/usersOverviewApi.test.ts` PASS (35 cases); the new `tests/topologyAutosave.test.ts` PASS (6 cases: the actual `useTopology` composable with fake timers and deferred requests; its first run failed because the test imported `vue` directly, which pnpm only installs as a Nuxt transitive dependency, so it now loads the installed Nuxt Vue through `createRequire` with no dependency change); the earlier 5 pure `tests/viewerPermissions.test.ts` cases passed in a separate run and are not part of a combined-suite claim. A fresh isolated dev server on port 3318 (new data directory, the 11 existing migrations applied) answered `/api/health` with `database_ok` true, the exact data directory and version 0.40.2, and `setup/status` as uninitialised. One no-cache isolated Docker build and run (build about 299 s, healthy after about 15 s, 11 migrations applied, read-only SQLite integrity check ok) used only its own container and network, which were removed afterwards; the data, image and logs were retained and the five pre-existing containers were unchanged in id, name and image. Lint reported two mechanical errors that were fixed (a local computed in `LagGroupSlideover.vue` renamed to `isReadonly` to stop clashing with the `readonly` prop, and an unused middleware argument removed in `layout-templates/create.vue`); the Docker build context now excludes `.slim/`. Topology Reset now has a synchronous in-progress guard so no new save starts while a queued or in-flight save and the DELETE are running; this is covered by the new tests and a focused review, not by a native browser concurrent-reset test. Ordinary topology browser runs (topology35/36) passed except the previously recorded unexplained `GET …/topology-layout` abort, and a denied drag keeps its local coordinates until reload. Deferred issues and coverage limits (not resolved by this stage): nested template block-id churn on Admin template save, the pre-existing SVG node-name prefix mapping risk (since addressed by the later topology node ID follow-up above), a joined pre-demotion refresh that can leave stale UI (the server still returns 403 with no retry; since addressed by the later auth refresh follow-up above), and the untested variants listed above.
Follow-up checks (2026-10-06, isolated local fresh DB; not production/testdomain/provider): `nuxt typecheck` PASS after the settings/data-management/profile edits. settings19 (Viewer): own profile save PUT 200, wrong current password returned 400 (not 403) with the normal error and no access-changed notice, ordinary entity export and CSV template download PASS; it also showed four read-only `Object.assign(user.value…)` Vue warnings, which the profile fix removed. settings21: a strict readiness gate (`isHydrating === false`, auth resolved, role, tab/input) made a native file select succeed (the earlier failure was consistent with selecting before hydration). settings22 PASS: A held backup file read then role loss produced no restore/import POST after the held file read was released and one notice (the stale backup-download GET itself returned 403; that 403 refresh was triggered by a controlled DOM dispatch of the backup download, not a native click); B held OIDC config response with typed account/password kept, admin config UI gone and the leave confirmation cancelled; C native General Save after DB demotion gave one PUT 403, no retry, one notice and unchanged persisted settings. profile23 PASS: native Viewer name + German language save, one PUT 200 and one `auth/me` GET per save, header name/locale updated, restored to English via the UI, persisted readback agreed, zero console warnings. Not tested: demote→repromote during initial settings load, and the pre-save joined-refresh branch of the profile save; no full suite, build, Docker, new tests or whole-application console-clean claim. State: scoped follow-up prepared for the authorized local checkpoint; not pushed or released.
Topology follow-up (2026-10-06, isolated local fresh DB; own site, two switches and one link created and deleted; not production/testdomain/provider): source: `useTopology.ts`/`useTopologyGraphConfig.ts`/`TopologyGraph.vue`/`topology.vue` gate dragging, autosave and Reset with `canEditInfrastructure` and handle the first stale 403 through the central helper (one notice, queued saves cancelled, no retry); the Viewer detail panel is read-only. A narrow `TopologyGraph.vue` change (uncommitted at the time of this entry) replaced the rect `@click`/`isDragging` flag with the library `node:click` handler because source review confirmed that the node's native click handler bypassed the graph library's movement filter and that a one-shot drag flag could swallow the next click; earlier runs showed inconsistent panel outcomes and the exact event sequence was not traced (the later runs passed with the change). `nuxt typecheck` PASS (exit 0). topology35: Viewer plain native click opens the read-only detail panel (name, metadata, connections) with Close; a native drag attempt ending on the node opens no panel (0 dialogs immediately and after a 1.5 s window), moves no node and leaves the layout and entity rows unchanged, GET only; a following genuine click opens a stable panel; Admin native drag moved a node, produced one debounced `PUT` 200 with finite positions for the own node ids, the persisted position equals the local transform, other entities unchanged, the panel stayed closed after the drag, a following click opened a stable panel, and the reload positions matched. topology36 (baseline layouts seeded through the Setup Admin API as fixtures): Admin native Reset (no confirm dialog) made one `DELETE` 204, the layout refetch, no `PUT`, the layout GET returned an empty `node_positions` and the reload showed default positions with the layout still empty; the stale-role case (Editor demoted in the DB without client refresh) gave one `PUT` 403, one `auth/me`, one notice, a view-only page without Reset, a persisted layout deep-equal to the baseline including `updated_at`, and a second drag with no write; the denied first drag left the node at its unsaved local position until reload (the reload restored the baseline). Limits recorded: topology36 Reset logged one unexplained `GET …/topology-layout` `net::ERR_ABORTED` before the Reset click (not investigated; later GETs succeeded); the only console error in the stale-role case was the expected 403 resource message, and no claim is made that all requests or the whole console are clean; an already dispatched save cannot be cancelled. Browser request capture cannot see SSR. Known template block-id churn is a separate backend/schema matter and is not part of this item. Fixtures and layout were deleted (204), the Editor is admin, the Viewer is EN, servers stopped; artifacts under `/tmp/opencode/viewer-switch-browser-direct-20261005/topology32` to `topology36`.
Patch panel / Layout template follow-up (2026-10-06, isolated local fresh DB; own fixtures created and deleted; the patch panel flag was enabled temporarily and its original settings restored; not production/testdomain/provider): `nuxt typecheck` PASS (exit 0) for the eight app files. pp-templates29: Viewer patch panel list/detail (no create or public-link controls), native-click and keyboard socket inspection and a 390x844 tap opened labelled read-only inspectors with Close, a valid public link was readable without login, GET only, zero console warnings/errors; its case 2 failure was a temp locator defect. pp-templates30: Viewer template list/detail, direct `create?mode=import`, `create?clone=<id>` and `<id>/edit` redirects without forms, and mobile PASS; Admin socket native Save (L on, L off clearing the side, then R plus a unique location) PUT 200 with full snapshots differing only in the target side/location and `updated_at`, and the public-link management drawer GET 200; the Admin template Description native Save PUT 200 persisted, but the strict full-integrity comparison FAILED only on internal layout-block `id` values being regenerated on save (the template edit form drops block ids, the validator has no `id` key and the repository falls back to `randomUUID()`; these server and mapping sources are unchanged from base `617245fc` to HEAD, so this is a source observation, not a baseline runtime proof; not claimed harmless at that time; historical evidence kept, addressed afterwards by the template block ID preservation follow-up above). pp-templates31: a DB-demoted Editor with a socket editor open produced one PUT 403, one `auth/me`, one notice, a read-only inspector with no Save/Reset/inputs, no unsaved prompt and a fully deep-equal patch panel (sockets, ids, timestamps); the same for the template editor (one PUT 403, one notice, fallback to the read-only detail, no unsaved prompt, template including block ids and timestamps deep-equal); the template case made two `auth/me` GETs against one for the socket (no exact cause proven; the protected navigation to the read-only detail is the source-level explanation for the additional GET, not a mutation retry). Only the expected 403 resource console errors were seen, with no claim that the application console is otherwise clean; browser request capture cannot see SSR. Cleanup: fixtures deleted, flag and settings restored, Editor admin, Viewer EN, servers stopped. Artifacts under `/tmp/opencode/viewer-switch-browser-direct-20261005/pp-templates29`, `pp-templates30` and `pp-templates31`. Not tested: full OIDC/provider and public routes beyond the single valid public link, QuickCreateModal, delayed public-token races, demote→repromote, ordinary patch panel print, full suite and build/Docker.
Networks/IPAM follow-up (2026-10-06, isolated local fresh DB; own fixtures created and deleted with HTTP 204; not production/testdomain/provider): Networks/IPAM sources (`subnets/index|create|[id].vue`, `ip-addresses/index.vue`, `NetworkAllocationForm`, `IpAddressForm`) gate create/edit/delete/add/move controls with `canEditInfrastructure`; direct `/subnets/create` redirects to `/subnets?access=readonly` before form mount; allocation/range/IP rows open read-only inspectors; role loss discards drafts and delete state and keeps inspectors read-only; the first stale admin 403 refreshes the role once with one notice and no retry; the `loadNetwork` loading flag is cleared when its request settles (typecheck PASS, source-level). networks-ipam27 case 1 PASS: Viewer network list (no create/hover actions), filter and sort, detail read-only with subnet information, allocation and range inspectors with Close, `/subnets/create` redirect with notice and no form, GET only, zero console warnings/errors. An earlier case 2 failure in that run was a temp-harness defect (a non-exact `Add` button locator matched the sortable `IP Address` column header), not an app failure. networks-ipam28 (remaining cases only) PASS: IP address overview (no exact `Add` button, filter hide/show, read-only labelled inspector with no inputs/Save/Delete/Move, Close; 390x844 row and range inspection, GET only, zero console warnings/errors); Admin native Description saves for network, allocation and range (each PUT 200; full before/after GET snapshots differ only in `description` and `updated_at`, restored); stale Editor (DB-demoted without client refresh) allocation Save gave one PUT 403, one `auth/me`, one notice, no retry, a read-only original inspector whose Close showed no unsaved prompt, and an unchanged allocation row (one expected 403 resource console error). Browser request capture cannot see SSR. Cleanup: own fixtures deleted, Editor admin, Viewer EN, server stopped. Artifacts under `/tmp/opencode/viewer-switch-browser-direct-20261005/networks-ipam27` and `networks-ipam28`. No full-feature, build/Docker, provider or public-role audit claim.
Sites/VLAN follow-up checks (2026-10-06, isolated local fresh DB; not production/testdomain/provider): `nuxt typecheck` PASS (exit 0). sites-vlan24 PASS: Viewer sites list (no create/hover actions, card link kept), `/sites/create` redirect to `/sites?access=readonly` with notice and no form, site dashboard readable with read navigation, no create links, only GETs and no secret reads. sites-vlan25 PASS: Viewer VLAN list filter/sort, read-only panel (no inputs/Save/Delete, Close works), VLAN detail read-only, `/vlans/create` redirect with notice and no form, mobile 390x844 panel; zero warnings/errors. sites-vlan26 PASS: Admin site and VLAN description native saves (PUT 200; full before/after snapshots differ only in `description` and `updated_at`, `_counts` unchanged), and a stale Editor (DB-demoted without client refresh) native VLAN Save gave one PUT 403, one `auth/me`, one notice, no retry, a read-only panel whose Close showed no unsaved prompt, and an unchanged VLAN (one expected 403 console error only). Browser request capture cannot see SSR. Two earlier harness failures (a wrong filter locator and a snapshot taken before the test VLAN was created) were temp-harness defects, not app failures, and are not repeated. Cleanup: own VLAN deleted, site description restored to null, Editor admin, Viewer EN, server stopped. Artifacts retained under `/tmp/opencode/viewer-switch-browser-direct-20261005/sites-vlan24`, `sites-vlan25`, `sites-vlan26`. No full-feature, build/Docker, provider or public-role audit claim.
Known separate issue (historical finding, kept as written; it has since been addressed by the later port metadata save-preservation follow-up above): saving a port from the Admin side panel normalizes absent values (`port_mode` → `access`, connected device/port/MAC `null` → `''`). Its runtime impact was not established and it is not claimed harmless.
Documentation: user guides (EN/DE) and changelogs (EN/DE) cover the Switch, Sites/VLAN, Networks/IPAM, Patch panel/Layout template, Topology, Settings and Data Management work and its current limits; stale "future Viewer / all users admin" wording in `.ai/ARCHITECTURE.md` and the specs was updated earlier.

## Previous Stage

Date: 2026-10-05
Stage: Release status: PR #291 merged and v0.40.0 released; logo spacing and SSO login accepted by the user on the test domain; production update is performed by the user
Status (2026-10-05, per user report): PR #291 is merged and v0.40.0 is released. The user accepted the sidebar logo position and SSO login on the test domain. This is a user report only, not an independent all-provider or per-account security test. Production: the user updates production themselves; this document does not claim that production is updated. (Historical at release confirmation: no further task was active then.) The cancelled colour test run and the cancelled German closing report stay cancelled and are not revived. Historical context: the rest of this stage entry, the entries below and the log `.slim/deepwork/oidc-283.md` record the state at the time they were written (including the pre-merge wording "not yet published", pre-merge CI notes and testdomain deployment details) and are not an execution plan. Superseded: the "JSON only / no database" lines in `AGENTS.md` and parts of `.ai/ARCHITECTURE.md` are historical; the real stack is SQLite via Prisma in `/app/data`.

Historical pre-merge status text (kept for traceability): Acceptance (2026-10-05): the user reported the sidebar logo position satisfactory and that SSO login works on the latest testdomain image `b9f46263…`. This is a user report only, not an independent all-provider or per-account security test. The previously requested German final report was cancelled by the user; no report is pending. Documentation: the four synthetic screenshots are now described as examples captured before the final logo-spacing fix; the other 19 per-guide screenshots remain unverified legacy assets; no recapture. Version correction (2026-10-05, user-authorized): the earlier 0.40.1 bump was premature. 0.40.0 was never published (no `v0.40.0` or `v0.40.1` tag existed), so `package.json` is set back to 0.40.0 as the release version of PR #291; merging to `main` is intended to trigger the automatic `v0.40.0` tag, GitHub release and GHCR image via `release-tag.yml`. The testdomain runs the identical 0.40.0 version (image `b9f46263…`); production deployment was cancelled and is left to the user. Source and documentation changes belong to the user-authorized PR #291 follow-up; the earlier published-head CI (`029b016`) does not cover them. CI on head `824781e` passed all 7 applicable checks (lint, typecheck, test, e2e, app build, Docker build/push, docs build; docs deploy is skipped on PRs); the version-correction commit is checked separately before merge. The expensive colour full run (523/336) stays cancelled; no active blockers are claimed from it. Documentation build passed; its chunk-size warning is non-blocking.
Previous status (before publication): PR #291 remained OPEN (head `029b016`, published-head CI green; not merged or released). The testdomain ran `ezswm:logo-spacing-verified`, image `sha256:b9f46263d7e0e0cc2a2b77012088daca75f987420695e39ceaf8729d9ef36e36`, including the neutral UI, Settings introductions, measured sidebar logo spacing, Patch Panel backup repair and 22 page introductions. Source changes were uncommitted and unpushed; published-head CI did not cover them. The excessive colour-testing programme was cancelled by the user: the earlier full run recorded 179 passed, 8 failed and 336 dependency-not-executed; the corrected eight V14 cases later passed separately once. No clean full-523 run is claimed, and the 336 remaining cases were not executed.
Last released version: 0.40.0. Prepared package/test-domain version: 0.40.1 (`package.json` is the single source of truth for the prepared version).
Current follow-up (latest): the documentation work on branch `docs/sqlite-prisma-readme` (PR #294, OPEN) now also prepares patch version 0.40.1 in `package.json` (the last RELEASED version is still 0.40.0). The initial uncommitted Patch Panel socket side UI change was deployed to the test domain; its subsequent refinement (compact toggle buttons with click-again-to-clear) is deployed to the test domain only (uncommitted/unpushed) (see its phase below). The "documentation only" description applies to the original docs task, not to that UI change. Production is untouched. The UI change is not committed or pushed; PR #294 is not merged and 0.40.1 is not released.

### Phase: Patch Panel socket side selection (2026-10-05)

- Change (LOCAL, uncommitted, not pushed): in `app/pages/sites/[siteId]/patch-panels/[id].vue` the socket edit side dropdown is replaced by two compact, left-aligned toggle buttons in the switch-port status button style, L (green/primary) and R (blue/info), in a labelled group with `aria-pressed`; native Enter/Space toggle them as well. Only one can be selected; clicking the selected button again deselects it, so neither selected means side null. A visible hint reads English "Click again to clear the selection." / German "Erneut klicken, um die Auswahl aufzuheben." (locale strings owned by the designer lane). The null save mapping and dirty guard remain unchanged, so clearing changes only the side. The earlier separate "Not set" control (three-option variant) is gone. This version is now deployed to the test domain (see the toggle deployment record below); the earlier two-button/checkmark image `b2e45cc3…` was the previous test image.
- Documentation: EN/DE user guide (Patch Panels section) and the `[0.40.1]` changelog entries describe it. The version stays 0.40.1 (no further bump).
- User acceptance (2026-10-05, user report only): the user reported that the latest toggle/hint version looks right and that they tested it in the browser ("passt, habs im browser auch getestet"). This is a user report of that one feature, distinct from agent testing; it is not an automated, full-browser or OIDC verification claim. The deployment evidence below remains the original health/artifact record. The change is committed and pushed to PR #294 (open, not merged); 0.40.1 is not released until the PR is merged and the release workflow has run.
- Test-domain deployment of the toggle/hint version (2026-10-05, second user-authorized round, test instance only): one no-cache build from the working tree produced image `ezswm:patch-panel-toggle-20261005T094440Z` (`sha256:c6a10949…5823`, version 0.40.1, user node). The source manifest (8 modified files; no package/Prisma/infra change) was identical before and after the build. Artifact check: the page bundle containing `patchPanels.sideToggleHint` also contains `aria-pressed`, and both hint strings are in the built output; the previous image `b2e45cc3…` has none of these markers (only legacy `sideNone` references). Backup: container stopped, whole data directory (incl. WAL/SHM) copied offline into `/tmp/opencode/ezswm-oidc-test/release-patch-panel-toggle-20261005T094440Z/state/backup-20261005T095028Z` with hash/owner/SQLite-integrity verification and `BACKUP_VERIFIED`. The service was recreated with an image-only override (13-file compose chain). Same version: `.version` stays 0.40.1, backup entries unchanged (no new pre-upgrade backup), logs show 11 migrations with none pending. Loopback and public `/api/health` report ok, 0.40.1, database_ok true; setup completed, OIDC enabled; key/origin fingerprints and the previous releases' override files unchanged; tunnel/other containers unchanged. Rollback anchor `ezswm:rollback-anchor-20261005T094440Z` (= `b2e45cc3…`); no rollback needed. Health/artifact evidence only: no browser, login or UI interaction test was run, so the toggle/hint behaviour in the live UI is unverified until the user checks it. Still uncommitted/unpushed; not released. The earlier deployment record below stays as historical evidence.
- Test-domain deployment (2026-10-05, user-authorized, test instance only): one no-cache build from the working tree produced image `ezswm:patch-panel-side-20261005T084800Z` (`sha256:b2e45cc3…71d6`, version 0.40.1, user 1000). Static image checks: no `.env*`/`.slim` files; the compiled client bundle with `patchPanels.sideNone` contains radiogroup + aria-checked (the previous image's bundle does not). The container `ezswm-oidc-test` was stopped, the whole data directory was copied offline (hash/owner/SQLite-integrity verified, `BACKUP_VERIFIED`), and the service was recreated with an image-only override; `prisma migrate deploy` reported no pending migrations and the entrypoint wrote its expected pre-upgrade backup. Loopback and public `/api/health` report status ok, version 0.40.1, database_ok true; setup completed and OIDC enabled; JWT/OIDC-key/origin fingerprints unchanged; production/dev/tunnel containers unchanged. Rollback anchor `ezswm:rollback-anchor-20261005T084800Z` (= previous `b9f46263…`); no rollback needed. Evidence dir `/tmp/opencode/ezswm-oidc-test/release-patch-panel-side-20261005T084800Z/`. This is health/artifact evidence only: no browser, login, OIDC or UI interaction test was run, so the L/R behaviour in the live UI is unverified until the user checks it. Still uncommitted/unpushed; not released.
- Evidence scope: the initial implementation and intermediate three-button refinement were reviewed statically. The two separately authorized test-domain deployment rounds each added one Docker build, image-artifact checks, a fresh verified offline backup and runtime health/preservation checks as recorded above. The current toggle/hint source was compared with `app/components/switch/SwitchPortSidePanel.vue`, its `_none` to null save mapping and EN/DE copy were checked, and `git diff --check` passed. The second round's compiled markers and running image ID cover the current artifact, not browser interaction. Production/dev container names were absent from the recorded container list; no independent production/dev runtime verification or separate ID capture is claimed. The recorded other-container identities, including the tunnel, were unchanged. No test suite, browser interaction or login/OIDC flow test was run; no commit or push was performed for this UI change.

### Phase: Documentation — SQLite/Prisma alignment of instructions and specs (2026-10-05)

- Scope: documentation only (no code, `package.json`, lockfile, version, build, test, dev-server or deployment change). Included in this combined documentation change: a README hero/logo markup adjustment (the logo image is placed in a centered wrapper intended to balance horizontal and vertical centering; exact markup is owned by the README change). It is markup only; no browser rendering or pixel-exact alignment is claimed as verified.
- Corrected `AGENTS.md`, `.ai/ARCHITECTURE.md`, `.ai/specs/SPEC_DATA_MODEL.md`, `SPEC_BACKEND.md` and `SPEC_INFRASTRUCTURE.md`: primary persistence is SQLite via Prisma (`prisma/schema.prisma`, `prisma/migrations/`, `server/db/client.ts`, `DATABASE_URL`, `docker-entrypoint.sh` running `prisma migrate deploy`); the old "no database / JSON storage only" and "atomic JSON writes" rules are marked historical. The `/app/data` convention, repository boundary (with the documented direct-client exceptions), Nuxt 4 / Nuxt UI v4 / strict TypeScript stay.
- JSON files are now documented only as exchange/compatibility formats (separately, array/object fields are stored as JSON strings inside SQLite columns, which is column serialisation, not file storage): `sqlite-v1` full backup (`/api/backup/export|import`), inventory export, CSV/JSON entity import/export, layout-template JSON, and the one-shot legacy JSON → SQLite migration (`server/migrations/jsonToPrisma.ts`, originals archived in `_archive_<ISO>/`). `server/storage/jsonStorage.ts` is a legacy helper not used for primary persistence.
- FAQ follow-up (user-approved): `docs/guide/faq.md` and `docs/de/guide/faq.md` no longer claim JSON-file/"no database" storage or atomic JSON writes, and the obsolete "delete `data/users.json`" password advice was replaced. Documented limitation: no self-service recovery and no admin password reset exist (password change requires the current password; SSO accounts have no ezSWM password); no recovery command is invented. The reset-everything and file-copy backup answers now warn about data loss / stopping the container first. Static source reading only.
- Historical phase records below are intentionally unchanged. Not verified at runtime (static source reading only). Remaining stale statements outside this scope (for example the early-MVP authentication/role wording in `ARCHITECTURE.md` §10 and `SPEC_BACKEND.md`/`SPEC_DATA_MODEL.md` role notes, detailed entity field tables vs. newer columns) are not rewritten here.
- Release preparation (user-authorized): `package.json` is bumped 0.40.0 → 0.40.1 (PATCH, documentation/changelog only) in PR #294 and the former `[Unreleased]` entries now sit under `[0.40.1] — 2026-10-05`. v0.40.0 remains the last released version; 0.40.1 is only prepared and NOT released until PR #294 is merged to `main` (statically, `release-tag.yml` then tags `v0.40.1`, creates the GitHub release from the `## [0.40.1]` section of `CHANGELOG/en.md`, and pushes GHCR tags `latest`, `0.40.1`, `0.40`). No release, deployment or new image exists yet; no builds or tests were run.
- Changelog follow-up (docs only; now part of PR #294): `CHANGELOG/en.md` and `CHANGELOG/de.md` (the authoritative copies, included by `docs/release-notes.md` and `docs/de/release-notes.md`) were last documented at 0.33.0 although tags reach v0.40.0. Added an `[Unreleased]` section (this PR #294 documentation changes and the new changelog policy) and a `[0.40.0] — 2026-10-05` entry grounded in PR #291 (`9a716bd`, tag date) and the OIDC phase below. Historical backfill (user-requested): added 0.34.0, 0.34.2, 0.34.3, 0.35.0–0.35.4, 0.36.0, 0.37.0–0.37.2, 0.38.0, 0.39.0 using tag dates and the first-parent commits per `vX..vY` tag range (PRs #263–#284; one commit per release, 0.35.1 has two; 0.33.1 notes from #263 are folded into 0.34.0 because no v0.33.1 tag exists). Notes come from commit stats and the per-commit phase records; the 0.33.0 heading date (2026-08-02) differs from its tag date (2026-08-13) and was left unchanged. No older history was reconstructed. The 0.40.0 wording was re-checked against OIDC source (PKCE S256, asymmetric algorithms, encrypted client secret, env vars). `AGENTS.md` now requires an `[Unreleased]` entry before each push and moving entries under the version heading on a version bump. No version change, no CI enforcement.

### Phase: Measured logo spacing above the Site selector (2026-10-04)

- User clarified the intended center: between the sidebar top and the top edge of the Site selector, not the header alone. Designer browser measurements reported a 64 px header, selector top at 72 px and visible logo center at 31.8 px, versus the desired 36 px. SVG whitespace contributed only about 0.2 px; the selector's 8 px top padding was independently confirmed in source.
- Added conditional `pt-2` to the logo link only when expanded. A fresh isolated browser's in-memory class preview measured the visible center moving to 35.8 px, with header, click area, logo size and selector position unchanged; collapsed layout is unchanged. The preview reported eight synthetic API responses, five blocked unknown API requests and zero backend API forwarding. Single-file ESLint and parent source/diff checks passed. This was a preview on the preceding artifact, not a visual measurement of the newly built image.
- One no-cache production build and guarded deployment completed in approximately 5m43s. The specialist verified an unchanged 81-file source manifest, the compiled conditional `pt-2` and image environment-file exclusion. Fresh verified offline backup: `/tmp/opencode/ezswm-oidc-test/release-logo-spacing/state/backup-20261004T215515Z`; data-hash/SQLite checks and unchanged JWT/OIDC-key/origin fingerprints were reported. No restore, reseed, key rotation, per-account comparison or credentialed SSO check occurred.
- Parent independently confirmed the new immutable image, running/healthy state, public login/health HTTP 200, `status: ok`, `database_ok: true`, and private backup-directory/verification-marker ownership and modes. Current restart: `/tmp/opencode/ezswm-oidc-test/release-logo-spacing/dc-new.sh up -d --no-build --no-deps ezswm`; eleven effective Compose files are reported. Image-only rollback pins `5319ba4…`; no rollback was needed. Old helpers, images, backups and other services were reported preserved. Live visual acceptance remains a human check; no new test series, version bump, Git publication or merge.

### Phase: Sidebar logo vertical centering and testdomain deployment (2026-10-04)

- Replaced absolute logo-link positioning and the one-pixel optical offset with the existing header flex layout (`flex h-full flex-1 items-center justify-center`). Logo dimensions and the rest of the dashboard shell remain unchanged. Single-file ESLint and parent diff checks passed; visual confirmation on the new build remains a human check.
- One no-cache production Docker build passed in 4m47s. The deployment specialist verified an unchanged 81-file source manifest, the new class string in the built chunk and environment-file exclusion. No host lint, typecheck, unit/browser suite or dev-server checks were repeated; no source, version, Git publication or merge changes were made during deployment.
- Fresh verified offline backup: `/tmp/opencode/ezswm-oidc-test/release-logo-alignment/state/backup-20261004T213143Z`. The specialist reported successful SQLite integrity/data-hash checks and unchanged JWT/OIDC-key/origin fingerprints, without restore, reseed or rotation. Parent independently confirmed private directory/verification-marker modes and ownership. Individual accounts and credentialed SSO were not checked.
- At that stage, parent independently confirmed immutable image `5319ba4…`, running/healthy container state, public `/login` and `/api/health` HTTP 200, and health `status: ok` / `database_ok: true`. Its restart helper was `release-logo-alignment/dc-new.sh` with ten effective Compose files and rollback to `389941…`. This was superseded by the measured-spacing deployment above; older restart wrappers can revert the deployment and must not be used as current helpers.
- The interrupted first attempt had no completed build artifact to reuse. Replacement execution took approximately 12 minutes, exceeding its ten-minute budget; one transient startup connection reset was handled by the existing readiness helper. No deployment rollback was needed. Other services, old images/backups and retained failed datasets were reported untouched. No further test or repair loop was started.

### Phase: Short page introductions and testdomain deployment (2026-10-04)

- Status: English/German page-introduction copy built and deployed in image `389941…`, replacing `e12`. No version bump, Git publication or merge.
- Added concise, localized descriptions under the existing page titles for site overview/create/dashboard, switch list/create/detail, VLAN list/create/detail, subnet list/create/detail, IP addresses, Patch Panel list/detail, layout-template list/create/detail/edit, subnet calculator, and data management. The public Patch Panel view now identifies its panel/port information as read-only. Existing descriptions in Settings and Users remain unchanged.
- Login/setup already explain their purpose; the public switch map keeps its existing device context and port-use guidance. The topology view remains canvas-first and its existing empty states already explain their purpose. Print views and dialogs are unchanged; no token value is shown.
- User-guide EN/DE now describe localized page introductions, neutral page surfaces alongside preserved semantic VLAN/status colors, and per-entity import/export versus full administrator backup/restore; the stale 0.21.x disabled warning was removed. Both locale JSON files parse and all 22 new keys are translated and referenced. Final ESLint with zero warnings passed for app pages, layouts and layout components, including the public Patch Panel page; host typecheck and one no-cache Docker production build passed. Concurrent build-manifest changes were confined to the documentation lane, not app source. No full unit/browser suite or dev-server check was repeated.
- Deployment evidence: a fresh verified offline backup is retained at `/tmp/opencode/ezswm-oidc-test/release-page-descriptions/state/backup-20261004T202655Z`; helper manifest, unchanged-source and SQLite checks passed. Keys/origin fingerprints were unchanged; no reset, restore or rotation occurred. Parent independently confirmed the target image, running/healthy state, public login and health HTTP 200, `database_ok: true`, and private backup-directory/verification-marker modes. Restart uses `release-page-descriptions/dc-new.sh` with nine effective Compose files; rollback pins `e12`. Real credentialed login, full SSO and per-account comparisons were not performed.
- Screenshots: four synthetic screenshots (Sites list, site dashboard, Switches list, Layout Templates) were captured from the then-current `ezswm:page-descriptions-verified` image via an isolated Playwright browser with API requests intercepted and mocked or blocked; the capture reported zero backend API requests passed through. Icon requests were mocked using genuine SVG data from local packages/cache without backend or external forwarding, but parent visual review still found missing sidebar/toolbar icons; the captures are not fully representative of live icon rendering and do not establish a live-app icon defect. The assets are saved as `screenshot-{sites,dashboard,switches,templates}-synthetic-current.png` and referenced in both EN/DE user guides. The remaining 19 image references in each guide are legacy assets and have not been reverified. These captures predate the latest logo-centering deployment. A docs build was not run.
- Sidebar logo vertical centering was subsequently corrected and deployed as recorded in the phase above. Logo size, horizontal centering, site-selector position and overall dashboard shell layout are preserved.

### Phase: OIDC / SSO login (v0.40.0)

- Storage: existing SQLite/Prisma (user-approved; older "JSON only" lines in AGENTS/specs are stale and not realigned here). Migrations `20260930120000_oidc_sso` and `20261001120000_oidc_provider_name`: nullable `User.password_hash`, `auth_provider`, `oidc_issuer`/`oidc_subject` (unique pair), `oidc_session_version`, `OidcConfig` singleton (incl. observed groups, optional `provider_name`), `OidcLoginTxn`.
- Provider-independent standard OIDC Authorization Code + PKCE (openid-client 6.8.8, pinned), state, nonce, ID-token signature/JWKS/issuer/`sub` validation, single-use server-side login transactions with browser binding. No email auto-linking. An asymmetric signing algorithm (e.g. RS256) is REQUIRED; HS256 is unsupported and rejected.
- Admin GUI (Settings → Authentication): enabled, optional provider display name (trimmed, max 64, plaintext, cosmetic only — no logout/invalidation), issuer, client ID, client secret (AES-256-GCM, never returned; DTO only `client_secret_configured`), scopes, groups claim (name or dot path), admin/viewer groups (exact; admin wins), unmatched→viewer toggle (default off; ON also covers missing/empty/unmapped, malformed/overage still denied), explicit `allow_http_issuer` with warning. Check = read-only discovery of the saved config, not a login.
- Encryption key correction: a public client (no secret) needs NO `OIDC_ENCRYPTION_KEY`; a configured/new confidential secret requires a separate canonical 32-byte key (`OIDC_ENCRYPTION_KEY`, runtime `NUXT_OIDC_ENCRYPTION_KEY`; no JWT-secret fallback). Missing/wrong key disables only secret-dependent SSO; local recovery untouched. Key stays outside backups; same key restores the secret, a different key clears the SSO enabled flag on restore (warning shown); the local admin must re-enter the secret AND re-enable SSO. Public clients without a secret remain key-free.
- `PUBLIC_BASE_URL` (origin only; `NUXT_PUBLIC_BASE_URL` also): canonical https origin; exact callback `/api/auth/oidc/callback`. Blank = callback derived from the request origin; app starts normally. compose.yaml/compose.dev.yaml/.env.example updated (this closure edited `.env.example` comments only).
- Roles/groups: re-evaluated on each SSO login; stale JWT revisions rejected, DB authoritative; Viewer read-only for infrastructure data (no admin settings/users/backups/OIDC config; own profile/language/local-password/logout excepted); OIDC users cannot be promoted manually; local emergency admin protected. Observed groups are learned only from permitted, successful SSO logins (no directory API/live poll/push); suggestions are filtered against unsaved draft mappings reactively, hiding an assigned suggestion keeps observed history and removing the mapping restores it, manual unobserved entries allowed. Any meaningful security change bumps the revision/session policy.
- UI: new Admin-only read-only Users page (username, display name, role, local/OIDC; no create/edit/delete/password reset; the user API still has admin CRUD). Settings Basic + Optional features (Patch Panels/Switch Groups) saved with one Save action (`common.save`); Account page shows profile, local password and an OIDC-managed notice; login shows the local form first with SSO below.
- API: `GET/PUT /api/auth/oidc/config`, `POST /api/auth/oidc/check` (admin), `GET /status` (`{enabled}` plus `provider_name` only when enabled and non-blank), `/start`, `/callback` (public).
- Related items documented: Logo (PR #285, selective: fixed branding assets only, no wholesale merge) and QSFP 40G (#287: additive `40G` port speed, NetBox `40gbase-x-qsfpp` mapping, combo-dedup rank 40G between 10G and 100G; no XFP port type, no 25G speed, 40G not restricted to QSFP ports, no Prisma migration, stored speed arrays preserved with no startup backfill, new defaults include 40G). VM #290 was removed from the current batch in favor of a SEPARATE future configurable-IPAM-type-list feature; that feature is NOT implemented and not documented as released.
- Docs updated: EN/DE user guide, EN/DE installation, EN/DE API reference, `.env.example` comments.

### Phase: Patch Panel full JSON backup fix (2026-10-04, verified locally)

- Status: user-prioritized bug fix, verified locally and deployed first in `e12`, retained in subsequent images including the current `b9f4626…` image. The source files are not committed or pushed; green CI of head `029b016` does not cover this change. No version bump; release-version handling remains pending. Offline raw-SQLite whole-data-directory backups are unaffected.
- Bug: the full JSON backup (`GET /api/backup/export`) omitted Patch Panel data, so export → restore silently lost all panels, sockets and tokens.
- Fix: the export now adds `patchPanels`, `patchPanelSockets` and `patchPanelTokens` (19 arrays: 16 + 3, still `schema: "sqlite-v1"`). Restore deletes tokens/sockets/panels before sites and inserts panels after sites, then sockets and tokens, all inside the existing atomic transaction (timeouts unchanged).
- Restore rules: legacy backups with all three keys absent are accepted only if the current panel/socket/token tables are all empty; if any current Patch Panel data exists the restore is rejected with 400 before any write. If any of the three keys is present, all three must be arrays (partial/null/non-array → 400). Three explicit empty arrays are an intentional empty snapshot and delete existing panel data. UUID/FK/unique failures roll back atomically. Local-admin, OIDC revision/cache and key-warning behavior is unchanged.
- Security note: the full admin backup contains password hashes, the encrypted OIDC secret and Patch Panel public access token values; it never contains a plaintext OIDC client secret, the OIDC encryption key or pending login transactions. Public access tokens (Patch Panel and Switch public tokens) are stored as usable values, so treat the backup as secret and never make it public. Store it confidentially. The viewer inventory export is intentionally unchanged and is not a restorable whole backup.
- Evidence (parent-run, local): new regression test `tests/patchPanelBackupRoundTrip.test.ts` was confirmed red (0/0/0) before the fix and green after (1 panel / 12 sockets / 2 tokens with non-secret metadata intact, via the in-process h3 harness and an isolated test Prisma SQLite, not live-network). Full unit run: 67 files / 991 tests passed (including 20 new tests); legacy and OIDC restore tests pass. Browser/UI suites were not run for this fix; the pending broad UI/screenshot/docs work stays paused and queued separately.

### Phase: PR #291 review follow-up — algorithm negotiation + HTTP exception docs (verified locally)

- Status: implementation, independent security review, compiled browser checks and visual review accepted locally. History: these follow-ups were later published as three review follow-up commits on PR #291 (head `029b016`, CI green, PR still open, not merged or released) and the image `1953…` was deployed to the testdomain on 2026-10-03. (Earlier wording, "not deployed; testdomain on the final0067 image", described the state before that deployment.)
- Implemented behavior: missing ID-token algorithm advertisement defaults to RS256 (intentional compatibility, not standards-compliant discovery); present but malformed/empty/only-unsupported lists fail fast with admin connection-check code `unsupported_id_token_alg`; these negotiation failures map to `oidc_unavailable` for public login. The existing asymmetric allow-list and signature, issuer, state, nonce, PKCE and UserInfo-subject checks remain unchanged.
- `allow_http_issuer` documented as a deliberate trusted, isolated internal/lab exception; HTTPS stays the normal default including private-network IdPs; it also covers advertised token/JWKS/UserInfo endpoints; HTTP lacks confidentiality/authenticity and TLS remains recommended on a LAN. No address-range filter, no TLS-verification disable.
- Unit evidence (parent-run): 65 files / 971 tests passed. New real-HTTP tests use genuinely signed PS256 tokens and JWKS, reject wrong-key/tampered signatures without provisioning, and cover unsupported advertisements, missing/mismatched discovery issuers and upstream PKCE rejection. The earlier 943-test result below is historical.
- Compiled artifact: `ezswm:oidc-review-verified`, immutable `sha256:1953a644f5d03401bb212d7f1ed4cbf94db878db2ed2325893ba12ccdb640fd3`. Explicit synthetic-dotenv preparation/type-check/build, full lint and ordinary-root no-cache Docker build passed; image environment-file exclusion and guarded runtime/preservation checks passed. A separate fresh GET-only dev check passed and was stopped safely; 11 completed migration names match the source folders, with zero users/sites/login transactions.
- Browser/visual evidence: one 12-case run passed with zero failures, retries, flaky tests or skips (four EN/DE connection-check result cases plus eight existing palette cases). Strict console/page-error guards passed. All 20 actual screenshots were reviewed and accepted; some tall mobile Groups captures crop the lower card, while result captures show the complete notices. The check responses are synthetic UI mocks, not real-provider discovery/login proof; native signature evidence is supplied by the real-HTTP unit tests.
- Sidebar centering and neutral Authentication presentation were also verified locally before the review-follow-up deployment described above. Fixture baseline values and protected-container metadata were preserved; owned verification instances were stopped. Earlier language-menu/DEV timing and network-root-cause limitations remain recorded, not claimed fixed. This evidence does not establish the later local UI/backup changes or a published release.
- Docs touched: EN/DE user guide, installation and API reference. No version bump.

### Original-batch verification (historical, before the review-follow-up deployment)

- Verified (parent-run): full Vitest 64 files / 943 tests passed after the bounded API validation correction. Real h3 HTTP tests verify layout-template POST/PUT invalid-input 400 responses without validation details, template/activity writes or non-empty stacks, valid 40G persistence and the existing missing-template 404. The same generic 400 handling applies to single/bulk port updates; template import and unrelated API validation are outside this correction. Earlier targeted qsfp40g/deviceLibrary/logoAssets 98 tests passed; scoped ESLint on touched product files passed; type-check/lint and safe Docker checks from earlier phases passed. Earlier human Authentik admin login was user-reported as separate evidence and does not verify all providers or group mappings.
- Final artifact: `ezswm:oidc-final-validated`, immutable `sha256:0067651d81312681d5a0ba8cf85cd29cb23ce19ef054f445c182c7666b141f8e`, includes the API validation correction. Explicit synthetic-dotenv host preparation/type-check/build and full lint passed; ordinary-root-context Docker no-cache build and image environment-file exclusion checks passed. Guarded candidate runtime/healthcheck, existing-data preservation and all 11 applied migration names were verified. A separate fresh container of this same image verifies the compiled Setup path and fresh defaults including 40G, without creating users or sites.
- Browser gate accepted WITH LIMIT as equivalent per-case coverage: 262/263 strict-clean in the combined run (207 + 20 + 28 + 8); the remaining case strict-clean in two independent confirmations on the unchanged artifact, with unchanged error guards and zero console/page errors in both. The original case failed its console guard on `ERR_NETWORK_CHANGED`/dynamic-chunk loading, not a content assertion. The environment root cause remains unproven; this is NOT a clean single-run 263 result or a network-root-cause fix. Generic link notifications in both confirmations did not coincide with browser errors. Earlier language-menu intermittence, preferred-language-on-load and DEV ClientOnly timing remain recorded limitations, not repaired behavior.
- Supplemental visual captures: three additional cases passed once with zero retries/failures/skips: the fully scrolled OIDC-managed Account notice in DE/mobile320 and the open 40G selector at desktop1440/mobile320. Designer reviewed all three actual screenshots and accepted them without visual blockers. Earlier accepted screenshots and strict assertions are reused only where the final artifact preserves their relevant behavior.
- Fresh release dry-run passed: test-instance identity, old/new immutable image IDs, unchanged key/canonical-origin fingerprints, tunnel, health/setup/SSO readiness, available space and image-only Compose shape verified. One controlled execute then completed successfully after a fresh verified offline backup; no rollback was needed.
- At that stage, the isolated public test instance ran the approved final0067 image, healthy, version 0.40.0. Parent independently checked public health/database, completed setup and enabled SSO (all HTTP 200). Read-only backup/live comparison reported all 21 tables and their rows unchanged, all 11 migration names applied, and unchanged JWT/master-key/canonical-origin fingerprints. Other services and stopped verification instances were left unchanged. A real authenticated admin/Authentik login was not repeated during this deployment; earlier user-reported Authentik Admin login remains separate evidence. This was a testdomain update, not a published GitHub release; the current deployed image is recorded above.
- Documentation validation: targeted links/parity/markdown review of the edited docs only; no build, install or full checks were run for the documentation closure.

---

## Previous Stage

Date: 2026-09-29
Stage: Switch Groups toggle documentation update
Status: Complete
Version: 0.39.0

### Docs: Switch Groups default-on + disable/re-enable behavior clarified (v0.39.0)

- Updated EN/DE user guides to document that Switch Groups are enabled by default.
- Documented global Settings toggle behavior for Switch Groups (disable/re-enable).
- Clarified disabled-state behavior: group UI is hidden and group-management endpoints are gated, while stored groups and switch assignments are retained and restored on re-enable.
- Clarified assignment and group-manager behavior in the Switch Groups section (site-scoped grouping, ordering constraints, delete unassign behavior).
- Added screenshot references in both guides for settings toggle, grouped view, and assignment menu.
- Updated EN/DE API reference to document:
  - `/api/switch-groups/*` routes return 404 when Switch Groups are disabled.
  - Generic switch create/update routes remain available, but requests carrying `group_id` return 400 while disabled.

---

Date: 2026-09-25
Stage: Per-site switch groups documentation update
Status: Complete
Version: 0.39.0

### Feature docs: per-site switch groups behavior and ordering constraints (v0.39.0)

- Documented per-site switch group assignment and clarified that each switch can be assigned to a site-local group.
- Documented site-local display preference between grouped and flat list rendering.
- Documented that group collapse/expand state is stored locally per site.
- Documented ordering constraints: groups are reorderable, switches are reorderable only within their own group, and ungrouped switches stay fixed last.
- Documented delete behavior: removing a group unassigns its switches and does not delete switch records.
- Clarified that **All Sites** behavior remains unchanged.
- Updated both user guides (EN/DE) with matching content and bumped release version to 0.39.0.

---

Date: 2026-09-21
Stage: Dashboard subnet utilization exclusions feature
Status: Complete
Version: 0.38.0

### Feature: optional subnet exclusion from dashboard utilization widgets (v0.38.0)

- Added `exclude_from_utilization` to the Network data model (Prisma schema + migration), defaulting to `false`.
- Exposed the flag in domain typing, repository persistence, and network Zod schemas for create/update.
- Added an edit-only toggle in the subnet detail slideover to control dashboard exclusion.
- Updated dashboard stats so only `networkUtilization` and derived `highUsageNetworks` respect exclusion.
- Kept network counts, favorites, and per-subnet detail utilization unchanged.
- Added focused tests for schema/repository default + persistence and dashboard filtering behavior.

---

Date: 2026-09-10
Stage: Switch rename route sync after slug change
Status: Complete
Version: 0.37.2

### Fix: switch detail route now follows renamed slug (v0.37.2)

- Fixed switch-detail save flow so a successful rename immediately replaces the current URL with the returned new switch slug (`/sites/<site>/switches/<new-slug>`).
- This prevents stale-route follow-up edits from targeting the old slug and failing after rename.
- Preserved existing site-scoped route behavior and normal save/optimistic-concurrency handling.
- Added focused E2E regression coverage to verify URL transition to the new slug after rename.

---

Date: 2026-09-04
Stage: API reference parity and route/auth audit sync
Status: Complete
Version: 0.37.1

### Docs: API reference fully aligned with current routes and auth gates (v0.37.1)

- Rewrote EN/DE API reference pages to accurately enumerate current `server/api` routes and methods.
- Corrected auth/public behavior to match `server/middleware/auth.ts` (including public exceptions and dynamic `/api/p/*` routes).
- Added missing endpoint groups: Sites, Setup/System, Device Library, Admin allocation recovery, configured VLAN mutation route, switch/patch-panel public token lifecycle, patch-panel routes, and allocation references.
- Updated data-model section and full-backup payload notes to include Patch Panel entities as part of the live model and explicitly note current backup payload coverage.
- Scope is documentation-only; no runtime/API behavior changed.

---

Date: 2026-09-04
Stage: Public read-only Patch Panel links
Status: Complete
Version: 0.37.0

### Feature: revocable public Patch Panel links (v0.37.0)

- Added one signed/random, revocable public **read-only** link per Patch Panel.
- Authenticated users can generate, copy, and revoke the link from Patch Panel detail.
- Public view shows panel data plus per-port details: port number, outlet number, location, optional L/R remote-end marker, and tested state.
- Public view is intentionally limited: no editing, no app navigation, and no search.
- Patch Panels remain settings-gated: disabling Patch Panels makes public links unavailable while retaining stored Patch Panel data.
- Added Patch Panel list-level **Print All** for the current filtered set; print output stays compact (one row per port number) and includes status/outlet/location/optional L-R metadata with preserved visual state colors.

---

Date: 2026-09-04
Stage: Optional standalone Patch Panels
Status: Complete
Version: 0.36.0

### Feature: optional standalone Patch Panels with settings gate (v0.36.0)

- Added Patch Panels as an optional feature that is **disabled by default** and enabled from **Settings**.
- Added data model + migration for standalone patch panels and sockets, with data retained when the feature is later disabled.
- Added API + UI feature gate behavior: when disabled, Patch Panels are hidden from navigation/views/search; when enabled, data is visible again.
- Added site-scoped and all-sites listing for patch panels.
- Added standalone 12/24/48-port panel creation with immutable numeric panel ports; each port represents one physical patch-panel port and can store optional L/R remote-side information plus outlet number/location/tested status.
- V1 scope is standalone only: no relation to switches or topology.

---

Date: 2026-09-03
Stage: Dense switch print layout + VLAN/trunk markers
Status: Complete
Version: 0.35.4

### Fix: dense compact switch print keeps ports readable and unclipped (v0.35.4)

- Updated switch-port printing to a dense single-line compact landscape layout with physically ordered ports, reducing clipping on high port-count switches.
- In compact print, each access port shows VLAN ID + VLAN color, and each trunk port shows a **`T`** marker.
- The VLAN legend remains available with VLAN ID, name, and color.

---

Date: 2026-09-03
Stage: Compact switch print layout
Status: Complete
Version: 0.35.3

### Fix: switch-port print uses compact landscape layout for dense switches (v0.35.3)

- Updated switch-port print output to a compact landscape layout so high port-count switches remain fully visible on the printed page.
- Preserved existing visual cues: VLAN color tinting for access ports and trunk markers.
- For consistent physical scaling, print with **Actual size** in the browser print dialog.

---

Date: 2026-09-02
Stage: Fixed-size QR sticker print layout
Status: Complete
Version: 0.35.2

### Fix: QR sticker print uses fixed 70 × 37 mm layout with stable preview (v0.35.2)

- Updated QR sticker printing to a fixed-size layout: **70 × 37 mm** stickers in a **3 × 8 grid on A4**.
- Print preview now reflects that fixed layout, so on-screen preview and printed output stay consistent.
- Scope is print layout/preview consistency only; no backend behavior changes.

---

Date: 2026-09-02
Stage: Bulk port editor status control consistency
Status: Complete
Version: 0.35.1

### Fix: bulk port edit status uses segmented buttons with No change option (v0.35.1)

- Updated the bulk port editor status control to the same Up/Down/Disabled button style used in single-port editing.
- Kept a distinct **No change** state so bulk updates can leave status untouched unless one of the explicit status buttons is selected.
- This is a UI consistency bugfix only; backend behavior is unchanged.

---

Date: 2026-09-01
Stage: Port status segmented button group
Status: Complete
Version: 0.35.0

### Feature: port status selector as accessible button group (v0.35.0)

- Replaced the Up/Down/Disabled dropdown in the port edit slideover (`SwitchPortSidePanel.vue`) with an exclusive segmented button group matching the existing connection-type affordance.
- Colors: Up green, Down red, Disabled neutral gray; the selected option keeps a tinted background, idle options share the neutral connection-type styling.
- Accessibility: native `button` elements with `role="radiogroup"`/`role="radio"` + `aria-checked`, arrow-key navigation (left/up previous, right/down next, wrapping), full keyboard tab focus and visible focus ring, i18n labels via existing `legend.up/down/disabled` keys.
- Underlying `form.status` field, validation, save semantics and LAG set-up prompt unchanged; no backend or validator changes.
- User guides (EN/DE) updated; version bumped `0.34.3` → `0.35.0`.

---

Date: 2026-08-31
Stage: Switch edit optional-text clear payload fix
Status: Complete
Version: 0.34.3

### Fix: clearing optional switch text fields now persists as null (v0.34.3)

- Fixed switch edit payload normalization so clearing optional text metadata sends `null` instead of dropping the key.
- This now correctly persists explicit clears for fields like model/manufacturer/serial/location/rack position/management IP/firmware/notes.
- Preserved existing semantics: blank `layout_template_id` is still omitted (keep current template), empty `tags` still reaches API as "clear all", `stack_size` remains numeric.
- Added focused regression test coverage for `model: ''` -> `model: null` payload generation.

---

Date: 2026-08-31
Stage: Template/stack-change destructive-port confirmation dialog docs
Status: Complete
Version: 0.34.2

### Fix: documented confirmation before destructive template/stack changes (v0.34.2)

- Documented new switch-edit behavior (EN/DE guides): before applying a template change or stack-size change that would remove existing ports, ezSWM shows a confirmation dialog.
- Documented that the dialog lists affected ports scheduled for deletion.
- Documented that choosing Cancel keeps the current unsaved edits intact and returns the user to the form.
- Bumped app version from `0.34.1` to `0.34.2` in `package.json`.

---

Date: 2026-08-31
Stage: Non-destructive switch template-change port reconciliation
Status: Complete
Version: 0.34.1

### Hotfix: preserve matching port configuration on switch template change (v0.34.1)

- Replaced switch template-change full port delete/recreate behavior with bounded reconciliation in `switchRepository.update`.
- Matching generated ports are now preserved by `(unit, index, type)` so user configuration (VLAN fields, links, LAG membership, helper fields, PoE overrides, descriptions) remains intact.
- Added expected new-template ports that are missing and deleted only unmatched old ports.
- Unmatched-port deletion clears reciprocal peer links first via `clearPeerLinksForDeletedPorts`.
- Added regression coverage proving a 2-port→4-port template switch keeps shared-port config/VLAN state, adds new ports, and removes only unmatched ports.
- Updated user guides (EN/DE) to document non-destructive behavior and bumped version to `0.34.1`.

Date: 2026-08-31
Stage: Automated Docker pre-upgrade SQLite backup
Status: Complete
Version: 0.34.0

### Feature: fail-closed pre-migration backup with version marker (v0.34.0)

- Extended `docker-entrypoint.sh` to read runtime version from `package.json`, compare it to `/app/data/.version`, and create a pre-upgrade backup only when `db.sqlite` exists and versions differ (or marker is missing).
- Backup path is `/app/data/backups/<UTC>_from-<old>_to-<new>/` and includes `db.sqlite` plus optional `db.sqlite-wal` and `db.sqlite-shm` files.
- Backup flow is fail-closed: if backup create/copy/prune fails, startup exits before `prisma migrate deploy`.
- Retention is automatic: keep only the newest five backup directories.
- Version marker write is atomic and happens only after successful migrations.
- Updated installation and user guides (EN/DE) with behavior, retention, and recovery location.

---

Date: 2026-08-26
Stage: Switch/port/LAG integrity hardening
Status: Complete
Version: 0.33.1

### Fix: transactional switch/port/LAG integrity and conflict handling (v0.33.1)

- Added transactional optimistic-concurrency checks for switch update, bulk port updates, and LAG create/update using `expected_updated_at` with consistent 409 responses and `current_updated_at` payloads.
- Fixed switch stack/template regeneration behavior so `null` and `1` are treated as equivalent only when `stack_size` is explicitly changed; true size changes still regenerate ports.
- Added shared peer cleanup before port deletions and applied it to switch regeneration, template unmatched-port deletion, and switch deletion flows.
- On switch deletion, remote mirror LAG rows that reference the deleted switch are decoupled (`remote_device`/`remote_device_id` set to `null`) without touching unrelated LAGs.
- Hardened bulk port updates: validator now accepts required sync fields; repository now rejects missing/foreign targets atomically instead of skipping.
- Sidepanel LAG member sync now uses one bulk request after primary save with a safe payload (no `connected_port` / `connected_port_id`) and conflict errors bubble to outer handling.

---

## Previous Stage

Date: 2026-08-13
Stage: User guide and LAG/QR behavior completion
Status: Complete
Version: 0.33.0

### Feature: shipped PR #257 behavior set finalized (v0.33.0)

Delivered the documented behavior updates across LAG workflows, template creation, and QR output:

- LAG remote-link handling now surfaces duplication/mapping/conflict visibility clearly, including common member status.
- LAG deletion supports optional remote/reset behavior instead of forcing a single delete path.
- Public helper LAG presentation now uses the shared filter/color/sort behavior.
- Layout template creation flow keeps block reordering behavior during creation.
- QR stickers are unbranded, and single-switch sticker printing now uses the correct switch identity.

---

## Previous Stage

Date: 2026-08-01
Stage: ConfirmDialog close-button dismiss behavior fix
Status: Complete
Version: 0.32.2

### Fix: confirmation dialogs now dismiss consistently across close actions (v0.32.2)

Fixed inconsistent close handling in confirmation dialogs:

- Dialogs can now be dismissed consistently via Cancel, close button, Escape, or backdrop click (where enabled).
- Close-button behavior now matches the existing Cancel/Escape/backdrop dismiss flow.

### Fix: synchronized LAG display keeps target/peer switch names readable (v0.32.1)

Fixed a sync regression where display-only names could degrade after LAG member synchronization:

- LAG legend chips again show the target switch name for synchronized LAGs.
- Member-port conflict information retains readable peer switch names.
- Synchronization no longer degrades those names to `Unknown`.

### Feature: public/shared QR cards show LAG badge + full group name (v0.32.0)

The public helper/shared QR port list now shows LAG membership context without
revealing technical internals:

- Ports that are members of a LAG display a LAG pill on the public/shared card.
- The full LAG group name is shown on that card for clear identification.
- LAG internals (member composition, mappings, remote-link details) remain hidden.

### Feature: refined port configuration copy flow and save consistency (v0.32.1)

Completed the follow-up polish for port configuration copy and related editing flow:

- Source port selection is restricted to same-switch ports in single-port edit.
- Source picker uses a searchable menu with a capped option list for large switches.
- Copy prefill includes custom/helper field values in both single-port and bulk edit flows.
- Saving a LAG member applies the synced values consistently across that LAG's member ports.
- Save/apply persistence remains correctly site-scoped across port edits, including LAG-related updates.
- Slideover cancel actions now use standardized cancel styling for consistent UX.

### Feature: source-based port configuration prefill with normal save/apply (v0.32.0)

Port configuration copy now follows a prefill-first workflow:

- Single-port edit adds an optional source picker in the sidepanel footer next to
  Save. Selecting a source port on the same switch prefills the form only.
- Bulk edit source selection now supports all switch ports (including currently
  selected targets), prefills the bulk form, and still requires normal Apply.
- Source selection never performs direct persistence; users review/edit first,
  then use existing Save/Apply actions.
- Copy contract excludes description and LAG membership; for connections it copies
  only manual/freetext peer values (custom device name + peer port), while real
  switch links and IP/allocation links are never copied.

### Feature: safe LAG and port configuration copy/edit (v0.32.0)

Added safe local-only duplication and configuration-copy workflows:

- LAGs can be duplicated as memberless, local-only groups without copying remote
  devices, mappings, or links.
- Port configuration can be copied on the same switch with only manual/freetext
  peer values copied for connections (custom device name + peer port); real switch
  links, IP/allocation links, and LAG membership are not copied. LAG targets are
  restricted to prevent conflicts.
- For LAG members, manual device + peer-port values are synchronized identically
  across the whole LAG, and users can edit the shared manual device name afterward.
- LAG member and name integrity is preserved during editing and duplication.
- One delete dialog supports retaining the remote LAG by default or explicitly
  deleting it.
- Remote deletion is server-side transactional, and remote mirror edits stay
  synchronized with strict ownership and reciprocity checks. Conflicts return
  HTTP 409 without partial mutation.

Documentation and verification will be finalized by the orchestrator.

---

## Previous Stage

Date: 2026-06-28
Stage: IP allocation network move confirmation
Status: Complete
Version: 0.31.3

### Fix: confirm IP allocation moves between subnets (v0.31.3)

Editing an IP allocation now keeps normal saves strict, but guides intentional moves:

- If the new IP belongs to another subnet in the same site, the backend returns a
  structured move suggestion instead of only the old subnet range error.
- The IP address form shows a confirmation dialog with old/new IP, subnet, and VLAN
  preview; when several subnets match, the target subnet must be selected.
- Confirming the dialog sends the target `network_id` explicitly and records the
  allocation update in the activity log.

---

## Previous Stage

Date: 2026-06-27
Stage: Cascade site deletion
Status: Complete
Version: 0.31.2

### Fix: delete sites together with their scoped data (v0.31.2)

Deleting a site now removes the site and all scoped data in one action instead of
blocking with “Cannot delete site with existing entities”:

- Switches and their ports, LAG groups, and public tokens.
- VLANs, networks, IP allocations, IP ranges, and topology layout.
- Activity log entries for the deleted site and its scoped child entities.

No new delete activity entry is written for the removed site because the site-scoped
activity history is intentionally removed with the site.

---

## Previous Stage

Date: 2026-06-27
Stage: Typecheck cleanup for public pages and authenticated API routes
Status: Complete
Version: 0.31.1

### Fix: restore green Nuxt typecheck (v0.31.1)

Fixed TypeScript-only issues that left `pnpm typecheck` failing while runtime behavior
continued to work:

- Added explicit payload typing for the public switch map page and subnet calculator fetches.
- Added the H3 auth context declaration used by authenticated API handlers.
- Replaced optional auth access in protected API routes with the typed auth context.
- Added a typed import request body for data imports.

No user-facing behavior changed.

---

## Previous Stage

Date: 2026-06-26
Stage: Layout template block reordering (drag-and-drop + up/down buttons)
Status: Complete
Version: 0.31.0

### Feature: Port Block Reordering in Layout Template Editor (v0.31.0)

Added drag-and-drop reordering of port blocks within each unit in the layout template
editor (`app/pages/layout-templates/[id]/edit.vue`). Uses the already-present
`vuedraggable` dependency.

- **Drag handle** (bars icon, left of each block header) — grab to drag block to new position
- **Up / Down buttons** (chevron icons, right of block header) — keyboard-/touch-friendly alternative; disabled at list boundaries
- **`_uid` field** added to `FormBlock` (module-level counter, never serialised) — stable `item-key` for draggable reconciliation
- **`moveBlock(unitIndex, blockIndex, direction)`** — splice/insert helper shared by both buttons; draggable mutates the array directly via `:list`

Closes #216.

---

## Previous Stage

Date: 2026-06-19
Stage: LAG remote-port dropdown — group by type for a natural order
Status: Complete
Version: 0.30.1

### Fix: LAG remote-port dropdown grouped by type (v0.30.1)

`remotePortOptions` (`useRemoteConnection`) sorted only by `unit`/`index`. When a
switch's layout has several blocks that each restart their index at 1 (e.g. rj45,
sfp, qsfp, console all starting at 1), every block's "1/1" port clustered at the
top and the types interleaved. The sort now adds a type-rank tiebreaker
(rj45 → sfp → sfp+ → qsfp → console → management) between unit and index, so each
block's ports stay together and read in physical-panel order.

---

## Previous Stage

Date: 2026-06-16
Stage: Layout shell migrated to Nuxt UI v4 dashboard components
Status: Complete
Version: 0.30.0

### Refactor: hand-rolled shell → UDashboardGroup/Sidebar/Navbar (v0.30.0)

The custom flexbox layout (`default.vue` + bespoke `AppSidebar`/`AppHeader`, mobile
overlay, global Esc handler) is replaced by official Nuxt UI v4 dashboard components,
bringing the project into line with its own CLAUDE.md rule ("do not create a custom
dashboard shell"). `UDashboardGroup` (unit="rem") wraps `UDashboardSidebar` (collapse
persists via cookie, mobile slideover + route-close + Esc handled by the component) and
a content column whose top is `UDashboardNavbar`. Search stays inline and left-aligned
in the navbar (`#left` slot); breadcrumbs stay a separate bar. Sidebar width pinned to
16rem (=256px) with a 64px icon rail via `min-w-16`. All pages untouched. e2e selectors
updated (`mobile-sidebar-overlay` → slideover `role="dialog"`; `aside a` → `nav a`),
plus a route-smoke test covering every main page in the new shell.

---

## Previous Stage

Date: 2026-06-18
Stage: Fix LAG remote-port mapping (duplicate target, sort) + empty-name save feedback
Status: Complete
Version: 0.29.2

### Fix: LAG slideover bugs (v0.29.2)

Three issues in the LAG group slideover (`useRemoteConnection` + `LagGroupSlideover.vue`):
- The remote-port target dropdown shared one option list across all local ports with
  no dedup, so the same remote port could be mapped to two local ports. Added
  `availableRemotePortOptions(localPortId)`, which hides remote ports already taken by
  other local ports (keeping "None" and the row's own current selection).
- The remote-port options were unsorted; they are now ordered by `unit`/`index`.
- The Save button (in the footer, outside the `UForm`) called `onSubmit` directly,
  which `validate()`d and `return`ed silently on error — so saving with an empty name
  did nothing with no feedback. The button now calls `lagFormRef.submit()`, so the
  `UForm` runs validation and surfaces the required-field error (matching the
  switch-edit pattern).

---

## Previous Stage

Date: 2026-06-16
Stage: Fix favorite toggle 404 (per-site slug not resolvable)
Status: Complete
Version: 0.29.1

### Fix: favorite toggle hit 404 on per-site slugs (v0.29.1)

`toggleFavorite` in `switches/index.vue` sent `PUT /api/switches/<slug>` without a
`siteId`. Since switch slugs are unique per-site (not globally), the handler's
`getByIdOrSlug` falls back to a PK lookup which can't match a slug → 404, and the
star never toggled (the failure was swallowed silently). Fixed by sending the
switch **PK** (`sw.id`), which resolves directly regardless of site. Same class as
the earlier per-site-slug sub-resource fixes (#195/#196); this call was missed.

### Stage: unsaved-changes guard across all slideovers + header language switcher (v0.29.0)

Date: 2026-06-15
Status: Complete

### Feature: unsaved-changes guard made consistent across every slideover (v0.29.0)

Previously only the switch-detail edit slideover prompted before discarding
unsaved edits (bespoke logic in `useSwitchEditForm`). Full-page forms were
already covered by `useUnsavedChanges` (route-leave + `beforeunload`), but
**slideovers close without a route change**, so every other edit panel discarded
silently.

New `useSlideoverGuard(form, close)` composable (`app/composables/`) snapshots
the editable surface on open and confirms via the existing global `useConfirm()`
before closing a dirty panel — same copy/keys as the full-page guard
(`common.unsavedChangesTitle/Warning/leave`). `form` accepts a getter so panels
whose editable state spans multiple refs (port panel's VLAN/connection state,
LAG slideover's vlan/portMapping/remote refs) snapshot their **whole** surface,
not just the main `form`. Snapshots are taken after async rehydrate settles to
avoid phantom-dirty on open.

Wired into: `SwitchPortSidePanel`, `SwitchPortBulkEditor`, `LagGroupSlideover`,
`IpAddressForm`, the three slideovers on `subnets/[id].vue` (network edit, range
edit, allocation/range add via `NetworkAllocationForm`), the `sites/index.vue`
edit panel, and the `vlans/index.vue` in-panel edit. `useSwitchEditForm` was
refactored onto the shared composable so the whole app shares one implementation.
Pattern per slideover: `:open` + `@update:open="onOpenChange"`, cancel buttons →
`requestClose`, `takeSnapshot()` once the form is populated.

**Z-index fix (global):** Nuxt UI v4 gives both modals and slideovers `z-[100]`
content with an un-z-indexed overlay, so any modal opened over an open slideover
could render *behind* it (stacking fell back to DOM order — intermittent, cleared
by reload). This hit the unsaved-changes confirm and also `VlanRemoveConfirmDialog`
(rendered inside the configured-VLANs slideover). Fixed once in `app/app.config.ts`
by pinning `ui.modal.slots.overlay`/`content` to `z-[200]`, so every modal sits
above any slideover app-wide.

### Feature: header language switcher (v0.29.0)

DE/EN switcher (`UDropdownMenu`, `i-heroicons-language`) added top-right in
`AppHeader.vue` between the theme toggle and user menu. Mirrors the Settings →
Account flow: `setLocale(code)` + `updateUser({ language })` so the choice
persists to the user profile and survives reload (`auth.global.ts` re-applies
`user.language`). New i18n key `common.language` (EN/DE).

### Fix: port reset now actually clears the port and severs the link (v0.28.0)

`DELETE /api/switches/[id]/ports/[portId]` reset a port by calling
`updatePort()` with every field set to `undefined`. But `portUpdateInput()`
skips `undefined` fields (correct PATCH semantics), so on reset the local port's
connection (`connected_*`) and config (`speed`, `port_mode`, `access_vlan`,
`native_vlan`, `description`, `mac_address`) were **never written** — only
`status:'down'` and `tagged_vlans:[]` took effect. The peer's reciprocal link
was cleared, so the source switch lost its back-link while the reset port still
showed the cross-connection.

New dedicated `switchRepository.resetPort(idOrSlug, portId)` writes explicit
`null`s (type-safe at the Prisma column layer, unlike the optional `Port` type)
and severs the bidirectional link on both ends. The peer's own config is kept —
only the link is removed (NetBox cable-removal semantics). The single-port reset
in `SwitchPortSidePanel.vue` now also sends `?siteId` so per-site-ambiguous
slugs resolve. Covered by `tests/portReset.test.ts`.

### Feature: in-app confirmation dialogs replace native browser popups (v0.28.0)

All `window.confirm()` / `window.prompt()` calls are gone. A promise-based
`useConfirm()` composable backed by a single global `SharedConfirmHost` (mounted
in `app.vue`, rendering the existing `SharedConfirmDialog`) provides
`await confirm({ title, message, confirmLabel? })`. Migrated: port bulk-reset
(`switches/[id].vue`), the two LAG-slideover confirms, and the unsaved-changes
navigation guard (now an async `onBeforeRouteLeave`). The public-access copy
fallback (`window.prompt`) became an error toast since the link is already shown.

### LAG mirror: correct edit reconstruction + symmetric delete cleanup (v0.28.0)

- `syncRemoteLag` stored the local switch **slug** (`props.switchId`, the route
  param) into the mirror LAG's `remote_device_id` and the remote ports'
  `connected_device_id`, while the primary side (and all comparisons) used the
  switch **UUID**. Editing the mirror LAG on the target switch therefore failed
  to reconstruct: Remote Device showed "— None —" and the port mapping was empty.
  Now the mirror stores the local UUID; `useRemoteConnection` resolves any switch
  ref (slug or UUID) to the UUID (`resolveSwitchUuid`) and `existingRemoteLag` /
  `remotePortOptions` / `switchOptions` compare tolerantly, so both new and older
  (slug) data reconstruct. `openEdit` normalizes `selectedRemoteSwitchId` to the
  UUID after the switch list loads.
- Deleting a LAG only removed the group row; the member ports' and their peers'
  connection fields were never cleared, so the cross-connection survived (and the
  mirror match in the page used the route slug, missing the UUID-keyed source).
  `lagGroupRepository.delete` now severs the links on both ends in a transaction,
  and the page matches the mirror by UUID or slug. Covered by
  `tests/lagDelete.test.ts`.

### LAG remote-port selector: searchable + correct conflict label (v0.28.0)

- The "port already in LAG X on the remote switch" warning showed a raw port
  UUID. `remotePortLagConflicts` (`useRemoteConnection.ts`) resolved the label by
  re-looking-up the remote switch's ports and fell back to the UUID; it now uses
  `mapping.remotePortLabel` (the value already chosen for that mapping, same
  source as `getPortConflict`).
- The remote-port `USelectMenu` in `LagGroupSlideover` had `:search-input="false"`;
  re-enabled with a localized placeholder so users can filter the target port by
  typing (e.g. "45"), like the VLAN selectors.

### Fix: per-site-ambiguous switch slug in port/LAG/token endpoints (v0.27.2)

v0.27.1 made the switch sub-resource repositories resolve a slug to the PK via
`getById`, but `getById` returns `null` for a slug that exists on more than one
site (slugs are unique per-site, not globally). So a switch whose slug is shared
across sites (e.g. two "sw-core") still failed — port reset returned
**"Switch not found"**, etc.

Mirroring the canonical pattern from `/api/switches/[id]` GET/PUT, all switch
sub-resource handlers now resolve the switch via a shared
`resolveSwitchParam(event)` helper (`server/utils/resolveSwitchParam.ts`) that
honours a `?siteId=<uuid-or-slug>` query to disambiguate, then passes the real
PK to the repositories: `ports/[portId]` PUT+DELETE, `ports/bulk` PUT,
`configured-vlans` PUT, `lag-groups` GET+POST, `public-token` GET/POST/DELETE.
The frontend now sends `siteId` on these calls (`useSwitch` port methods,
`useLagGroups`, `usePublicToken`, the LAG slideover's local-switch calls, and the
bulk-reset DELETE), since the detail page addresses switches by slug.

### LAG mirror: surface why the mirror group is missing

When creating a LAG with a remote switch, the mirror LAG group is only created if
at least two member ports are mapped to concrete remote ports. Previously the
mirror step returned silently when ports were unmapped, so the user saw the
remote ports/VLANs configured (those are written by the port-connection sync) but
no LAG group, with no explanation. The slideover now shows a warning toast
(`lag.mirrorNotCreated` / `lag.mirrorNeedsPortMapping`) in that case.

### Fix: port & LAG mutations 500/404 when switch addressed by slug (v0.27.1)

The switch detail page addresses the switch by its slug (`/sites/<site>/switches/<slug>`),
so all port/LAG mutation endpoints receive the slug as `[id]`. Several repository
methods used that value directly in `prisma.…update({ where: { id } })` /
`findUnique({ where: { id } })`, which only matches the UUID primary key — so the
operations failed:

- **Bulk port edit** → HTTP 500 (`prisma.switch.update()` — record not found).
- **LAG create** → HTTP 404 "Switch not found".
- **Port reset/clear** (port DELETE → `updatePort`) → HTTP 404 "Port not found"
  (`oldPort.switch_id !== switchId`, UUID vs slug).
- **Clear configured VLANs** → HTTP 404 "Switch not found".

Fix: the affected repository methods now resolve the identifier (UUID **or**
globally-unique slug) to the real PK before any `where: { id }` use, matching the
existing pattern in `update()` / `getById()`:
`bulkUpdatePorts`, `applyPortVlanUpdate`, `updatePort`, `addVlansToSwitch`,
`applyConfiguredVlansRemoval` (switchRepository) and `create` (lagGroupRepository).
The single-port handler also now stores the resolved UUID (`existing.id`) as the
back-link `connected_device_id` on the connected target port instead of the slug.

A follow-up codebase audit found the same bug class in switch sub-resources that
query/write by `switch_id` foreign key (handlers validated the switch with a
slug-aware lookup but then passed the raw slug to the FK query):

- **Public access token** (`public-token` POST/GET/DELETE) — create stored
  `switch_id = <slug>` (orphaned token); GET/DELETE looked up by slug → 404 even
  when a token existed. Handlers now resolve `sw.id` first.
- **LAG group list** (`lag-groups` GET) — `list(<slug>)` filtered by `switch_id`
  → always returned `[]`. Handler now resolves `sw.id`.
- **Allocation references** (`networks/[id]/allocations/[allocId]/references`) —
  compared `allocation.network_id` (UUID) against the raw network slug → wrong
  404. Now compares against the resolved `network.id`.

Site, network, VLAN, IP-allocation and IP-range CRUD were audited and found
already safe (slug-aware repos / UUID-only params).

### Switch filter bar: site-scoped options, per-filter reset, icons (v0.27.0)

Three improvements to the switch list filter bar (`switches/index.vue`):

- **Site-scoped options** — location and tag dropdown options now derived from
  the already-loaded (site-scoped) switch list via computed sets, instead of a
  second API fetch that returned global values. Removed `availableLocations` /
  `availableTags` refs and the redundant `apiFetch` call from `loadData()`.
- **Resettable filters** — each dropdown now starts with a sentinel "All …" entry
  (`FILTER_ALL = '_all'`). Selecting it clears that filter. Composable
  `useSwitchListFilters.ts` treats `'_all'` as no-filter, defaulting all refs to
  `'_all'` instead of `undefined`.
- **Icons** — `USelectMenu` controls replaced with `USelect` (icon-capable,
  functionally identical without search). Leading icons: map-pin (location),
  rectangle-stack (roles), tag (tags) — matching the IP-addresses page pattern.

### Fix: duplicate / non-red asterisk in required-field labels (v0.26.1)

Some form labels rendered `Name **` (two asterisks, the first non-red) or a
single non-red asterisk. Cause: a literal `' *'` was concatenated onto
`:label` while Nuxt UI v4 `UFormField required` already renders its own red
asterisk. Removed all literal `' *'` (16 occurrences across 7 files) and moved
`required` onto the `UFormField` where it had been on the inner `UInput`
(`IpAddressForm.vue`, `NetworkAllocationForm.vue`, `subnets/[id].vue`). Now a
single red asterisk renders consistently. No i18n change (locale strings never
contained asterisks).

### NetBox Import in Quick-Create Modal + Auto-Fill Manufacturer/Model

- **Quick-Create Template Modal** (`app/components/template/QuickCreateModal.vue`) extended
  with a Manuell / Aus Bibliothek tab switcher using `UTabs`. The Library tab embeds the
  existing `TemplateLibraryImport` component — search, port preview, skipped-interface
  warning — and calls `create()` directly with the schema-valid template object emitted
  by `LibraryImport`. No duplicate import logic.
- **Auto-fill in switch create form** (`app/pages/sites/[siteId]/switches/create.vue`):
  a `watch` on `layout_template_id` copies `manufacturer` + `model` from the selected
  template into the switch form (if blank or previously auto-filled). Manual user edits
  lock the field so template switches don't overwrite intentional values.
- i18n: added `templates.quickCreate.tabManual` / `tabLibrary` keys (EN + DE).
- Version bumped 0.25.6 → 0.26.0 (new feature, minor bump).

### Previous: Changelog Assets Fix (v0.25.6)

### Setup Wizard Changes
- **First-run flow now has two steps:** Step 1 = admin account (existing), Step 2 = first site naming. Operator chooses the name instead of getting an opaque "Default" site
- **Migration scenario covered:** legacy installs without `sites.json` no longer silently get a "Default" site at startup — the same wizard is reused but only Step 2 is shown (banner reports how many orphan switches/VLANs/networks will be reassigned)
- **Settings:** new `sites_initialized: boolean` flag in `AppSettings`. Backfilled on startup for existing installs (`sites_initialized = sites.length > 0`) so returning users aren't bounced into the wizard
- **New endpoints:** `GET /api/setup/status` (public — returns setup/sites flags + orphan counts), `POST /api/setup/initial-site` (auth-required — creates the site, reassigns orphans, flips `sites_initialized=true`; locked once flipped)
- **`server/plugins/migrateSites.ts`:** rewritten as detection-only — counts orphans and logs them, never auto-creates a site
- **Middleware (`auth.global.ts`):** routes through `/setup` for both `!setup_completed` and `!sites_initialized` cases; allows login in between when only the site step is pending
- **`useAuth` composable:** adds `sitesInitialized`, `setupOrphans`, `createInitialSite()`; `checkSetup()` now reads `/api/setup/status` instead of `/api/settings`

### Docs Updated
docs/guide/user-guide.md, docs/de/guide/user-guide.md (i18n: `setup.*` keys added to EN+DE)

### Previous: Tooling — pnpm Migration + Compose Split + GHCR Volume Fix

Date: 2026-05-24
Stage: Tooling — pnpm Migration + Compose Split + GHCR Volume Fix
Status: Complete
Version: 0.18.1

### Tooling Migration Changes
- **Package manager:** npm → pnpm 11.0.9 (pinned via `packageManager` field, activated via `corepack enable`)
- **Workspace:** Root + `docs/` configured as pnpm workspace (`pnpm-workspace.yaml`, single root `pnpm-lock.yaml`)
- **Supply-chain guard:** `.npmrc` enforces `minimum-release-age=10080` (1 week) — fresh package versions younger than this won't resolve
- **Build-script approvals:** `allowBuilds` in `pnpm-workspace.yaml` whitelists `@parcel/watcher`, `esbuild`, `unrs-resolver`, `vue-demi` (pnpm 10+ blocks scripts by default)
- **Dockerfile:** Switched to `corepack enable` + `pnpm install --frozen-lockfile` with `ENV CI=true` (avoids interactive modules-purge prompt in non-TTY contexts)
- **CI workflows:** `ci.yml` + `docs.yml` use `pnpm/action-setup@v4` + `actions/setup-node@v6` with `cache: pnpm`
- **Root scripts:** `docs:*` scripts use `pnpm --filter ezswm-docs <cmd>` instead of `npm run --prefix docs`

### Compose Split + GHCR Volume Fix
- **`compose.yaml`:** Now pulls `ghcr.io/slgfire/ezswm:latest` (no `build:`) — end users can `curl` the file and run without a source checkout
- **`compose.dev.yaml`:** New file — `build: .` for local development / Dockerfile iteration
- **Volume strategy:** Kept the `./data` bind mount (transparent backup/inspect from host) but solved the original EACCES bug by combining with the uid 1000 default + `PUID`/`PGID` override (see below). Users with host uid ≠ 1000 chown `./data` once, or run as root via `PUID=0`
- **Verified:** `docker compose pull && docker compose up -d` works end-to-end against GHCR — `/api/health` returns `{"status":"ok","data_writable":true}` (tested earlier with a named-volume variant; same Dockerfile, same runtime)

### Container User UID Change (BREAKING for existing deployments)
- **Old:** custom `ezswm` user via `addgroup -S` / `adduser -S` → got Alpine system uid `100`, gid `101`
- **New:** reuse the existing `node` user (uid `1000`, gid `1000`) baked into `node:22-alpine` — standard user range, matches common Nuxt/Nitro Docker templates, more compatible with host UIDs
- **Configurable per deployment:** compose files now declare `user: "${PUID:-1000}:${PGID:-1000}"` — override via env (e.g. Synology `PUID=1026`, or `PUID=0 PGID=0` for root)
- **Migration for existing GHCR users on v0.18.0:** after pulling the new image, chown your `./data` directory once: `sudo chown -R 1000:1000 ./data` (or set `PUID=0 PGID=0` to run as root and skip)
- **Verified:** default (`uid=1000(node)`) and root override (`PUID=0 → uid=0(root)`) both serve `/api/health` ok

### Docs Updated
README, AGENTS.md, .ai/INSTALLATION.md, .ai/ARCHITECTURE.md, .ai/STRATEGY.md, .ai/specs/SPEC_INFRASTRUCTURE.md, docs/guide/installation.md, docs/de/guide/installation.md

### Previous: Phase 31 — Component Refactoring: Extract Composables & Sub-Components

### Phase 31 Changes
- **Goal:** Reduce 5 files >750 lines by extracting composables and sub-components — no feature changes, no UI changes
- **New utils (auto-imported):** `subnetCalculations.ts`, `roleColors.ts`, `topologyRoleColors.ts`, `topologyLayout.ts`, `exportGraphPng.ts`
- **New composables (auto-imported):** `useSwitchEditForm.ts`, `useTemplateUnits.ts`, `useActivityLog.ts`, `useSwitchListFilters.ts`, `useSelectionPopover.ts`, `useTopologyGraphConfig.ts`, `useRemoteConnection.ts`, `useLagVlanConfig.ts`
- **New components:** `network/NetworkInfoBar.vue`, `network/NetworkUtilizationBar.vue`, `network/NetworkAllocationForm.vue`, `switch/SwitchCard.vue`, `switch/SwitchInfoBar.vue`
- **New tests:** `tests/subnetCalculations.test.ts` (18 tests)
- **Line reductions:** `networks/[id].vue` 893→615, `switches/index.vue` 754→447, `switches/[id].vue` 940→680, `TopologyGraph.vue` 759→549, `LagGroupSlideover.vue` 757→542 — total ~1270 lines removed
- **Also:** Replaced raw `$fetch` CRUD in network detail with `useIpAllocations`/`useIpRanges` composables; fixed nested ref v-model bug in switch list

### Previous: Phase 30 — vitest Setup: Test Migration + Repository/Validator/JWT Coverage

### Phase 30 Changes
- **vitest installed:** Replaced Node.js built-in test runner with vitest (globals mode, setupFiles for Nuxt stubs)
- **5 existing tests migrated:** auth, ipv4, deviceLibrary, public-token, validators — from `node:test`/`node:assert` to vitest globals
- **Test helpers:** `tests/testHelpers.ts` (mutable runtime config per test) + `tests/vitest.setup.ts` (Nuxt auto-import stubs: `useRuntimeConfig`, `createError`)
- **Repository tests (new):** networkRepository (11), vlanRepository (8), ipRangeRepository (11), ipAllocationRepository (15) — CRUD + all validation logic
- **JWT tests (new):** signToken/verifyToken with fake timers for deterministic expiry assertions (7d/30d)
- **MAC validation tests (new):** 9 tests for `isValidMacAddress`
- **Update schema tests (new):** updateSwitchSchema, updateNetworkSchema, updateIpAllocationSchema, updateIpRangeSchema, updateSiteSchema, updateVlanSchema edge cases
- **CI updated:** `node --import tsx --test` → `npm run test`
- **Total: 9 test files, 381 tests, ~3.4s runtime**

### Previous: Phase 29 — Quick Wins: Copy-to-Clipboard, Device Types, Network List UX

### Phase 29 Changes
- **Copy-to-clipboard:** Klick auf IP/Subnet/MAC/Mask kopiert den Wert direkt. Kein Icon, `cursor-copy` als Hinweis, grüner Text-Flash + Toast als Feedback. Fallback für HTTP (non-secure context). Nur auf Detail-Seiten und Tools, nicht auf Listen (Navigation-Konflikt)
- **Device Types erweitert:** `router` und `firewall` als neue Device Types für IP Allocations (Type, Validator, i18n EN+DE, Frontend-Dropdown)
- **Numerische Subnet-Sortierung:** Networks-Liste sortiert Subnets jetzt numerisch (IP-Oktett-Vergleich) statt lexikografisch. Gateway-Sortierung ebenfalls numerisch
- **Listen-Zustand in URL:** Suchtext (`q`), VLAN-Filter (`vlan`), Sortierspalte (`sort`), Sortierrichtung (`dir`) werden als URL Query-Parameter gespeichert. Reload/Back/Forward behält Zustand

### Previous: Phase 28 — Data Management UX, Import Fixes, IPv4 Special Nets, Final Polish

### Phase 28 Changes (Data Management UX Cleanup)
- **Tab-Benennung:** "Backup" → "Backup & Restore" — klarere Semantik
- **Keine doppelten Überschriften:** Export/Import-Tabs zeigen Formular direkt ohne extra Card-Wrapper und redundante Titel
- **Backup-Tab Cards:** Überschriften von "EXPORT"/"IMPORT" → "CREATE BACKUP"/"RESTORE BACKUP" — eindeutig, keine Verwechslung mit Daten-Export/Import
- **Backup-Beschreibungen:** "ZIP file" → "JSON file" korrigiert (Backup exportiert JSON, nicht ZIP)
- **Import Entity-Type Label:** Nutzt eigenen i18n-Key `dataManagement.import.selectType` statt Export-Key
- **Drag & Drop:** Auch auf Backup-Restore Dropzone hinzugefügt (konsistent mit Import)
- **Weniger Verschachtelung:** Export/Import-Content direkt unter Tab statt in list-container Card — kompakter, weniger Leerraum
- **Erklärende Beschreibungstexte:** Export + Import haben jeweils einen kurzen Einleitungstext der erklärt was passiert
- **Import-Flow klarer:** Template-Download mit Hint-Text inline, Dropzone mit "Datei hierher ziehen oder klicken" + Format-/Size-Hint
- **Begriffe bereinigt:** DE durchgehend "Backup" statt gemischt "Sicherung"/"Backup", Template-Key von Export nach Import verschoben
- **i18n aktualisiert:** EN + DE mit neuen Keys (`backupRestoreTab`, `createTitle`, `restoreTitle`, `import.selectType`, `export.description`, `import.description`, `import.dropOrSelect`, `import.templateHint`, `import.downloadTemplate`)
- **Paginierung entfernt:** Alle 7 List-Endpoints (VLANs, Switches, Networks, Sites, Allocations, Ranges, Layout Templates) liefern jetzt alle Items — keine page/per_page-Logik mehr
- **Settings "Items per page" entfernt:** War toter Code, wurde nirgendwo im Frontend genutzt — Feld, Type, Validator, Default und i18n-Keys bereinigt
- **Frontend Paginierungs-Workarounds entfernt:** per_page-Parameter aus allen Frontend-Fetches entfernt, Paginierungs-Loops in SwitchPortSidePanel vereinfacht
- **IPv4-Sondernetze /31 und /32:** Network-Detailseite zeigt RFC-konforme Labels (Endpoint A/B für /31, Host Address für /32), Badges "Point-to-Point"/"Host Route", Subnet Calculator nutzt gleiche Logik, DHCP-Range-Erstellung für /31 und /32 im Backend blockiert, Range-Tab in Add-Panel bei Sondernetzen ausgeblendet
- **Import: IP Ranges als neuer Entity-Typ:** Import-Endpoint um `ranges` erweitert (network_id, start_ip, end_ip, type), DHCP-Ranges aus Allocations-Datei separiert
- **Settings-Seite Polish:** Seiten-Wrapper `p-6` wie alle Hauptseiten, Formularfelder innerhalb Cards auf `max-w-lg` begrenzt, Buttons linksbündig, Section-Titel "General" statt Feldname, Felder gestapelt statt breites Grid — Cards nutzen volle Breite, Felder darin bleiben kompakt

### Phase 27b Changes (Docs Audit & PR Prep)
- **Doku-Audit:** README, EN User Guide, DE User Guide gegen aktuellen UI-Stand geprüft — alle korrekt und aktuell
- **Screenshot-Audit:** Alle 17 referenzierten Screenshots geprüft — passen zum aktuellen UI, kein Update nötig
- **Globale Suche Audit:** Voll funktionsfähig mit 6 Entitätstypen, Keyboard-Navigation, Site-Scoping, Highlighting — in beiden Guides vollständig dokumentiert
- **Keine Doku-Lücken:** Create-Page-Vereinheitlichung war rein layout-bezogen, Feld-Beschreibungen in Guides bereits korrekt

### Phase 27 Changes (Create-Seiten vereinheitlicht)
- **Zentrierter Wrapper:** Alle 4 Create-Seiten nutzen `mx-auto w-full max-w-5xl px-6 py-6`
- **Einheitlicher Header:** `gap-3`, Back-Button mit `aria-label`, `text-2xl font-bold` Titel
- **Section-Titel i18n:** Alle hardcodierten Section-Titel durch i18n-Keys ersetzt (EN + DE)
  - Sites: `sites.sections.siteInfo`
  - Switches: `switches.sections.basicInfo`, `networkLocation`, `templateClassification`
  - Networks: `networks.sections.networkInfo`, `vlanDescription`
  - VLANs: Section-Titel "VLAN" bleibt (universal)
- **Max-Width `max-w-5xl`:** Einheitlich 64rem für alle — genug Platz für Switch-Grids, Site wirkt nicht verloren
- **Footer-Abstand optimiert:** Footer aus `space-y-6` herausgenommen, eigenes `mt-4` — kompakterer Abstand zur letzten Card, konsistent auf allen 4 Seiten
- **VLAN Color-Input poliert:** Nativer Color-Picker versteckt hinter gestyltem Label mit Farbvorschau-Dot, Hex-Input mit `font-mono`, VlanColorSwatch entfernt (redundant)
- **Keine fachlichen Änderungen:** Formulare, Felder und Logik unverändert

### Phase 26g Changes (Expanded Info-Bereich finalisiert)
- **Gleiche visuelle Sprache wie Header:** Expanded-Bereich nutzt `flex flex-wrap` mit vertikalen Dividern (`h-8 w-px`) — identisch zum oberen Summary-Header
- **Kompakte Info-Zeile:** Network, Broadcast, DNS als gleichwertige Info-Items mit Mono-Font und Dividern
- **DNS kompakt:** `formatDns()` kürzt bei >3 Einträgen auf `"1.1.1.1, 8.8.8.8 +2"`
- **Description als Subtext:** Nur wenn vorhanden, als `line-clamp-2 text-sm text-gray-500` unter der Info-Zeile — kein eigener Block
- **Kein Grid mehr:** Statt `grid grid-cols-2` jetzt `flex flex-wrap` mit Dividern wie der Header
- **Kein Card-in-Card:** Alles innerhalb desselben Containers, `border-t` als Trennung, gleicher `px-5`

### Phase 26f Changes (Edit → Slideover, Info-Bar finalisiert)
- **Inline-Edit komplett entfernt:** Der grüne Inline-Edit-Block auf der Hauptseite existiert nicht mehr
- **Neues Edit-Slideover:** Netzwerk-Bearbeitung findet jetzt in einem USlideover statt — konsistent zu VLAN/Allocation/Range-Panels
  - Header: "Netzwerk bearbeiten" Titel
  - Body: Name, Subnet, Gateway, DNS, VLAN, Description (UTextarea)
  - Footer: Cancel + Save
  - Schließt sich automatisch nach erfolgreichem Speichern
- **Edit-Button vereinfacht:** Kein Toggle mehr (war pencil/x-mark), nur noch pencil → öffnet Slideover
- **Seite jetzt ruhiger:** Ohne Inline-Edit-Block fokussiert die Seite klar auf Info-Bar + IP-Übersicht
- **editFormRef:** Verwendet ref für Form-Submit aus Footer heraus (wie VLAN-Panel)

### Phase 26e Changes (Info-Bar Inline-Expand wie Switch)
- **Info-Leiste als klickbarer Button:** Gesamte Summary-Leiste ist jetzt ein `<button>` mit Hover-State (wie Switch-Seite)
- **Chevron-Toggle:** Expand/Collapse-Chevron rechts in der Info-Leiste, rotiert bei Expand (identisch zu Switch)
- **Inline-Expand:** Zusätzliche Details (Netzwerkadresse, Broadcast, DNS, Description) klappen als `border-t` innerhalb desselben Containers auf — kein separater Block mehr
- **Info-Button aus Header entfernt:** Toggle-Logik ist jetzt vollständig in der Info-Leiste, nicht mehr im Header
- **Konsistenz zu Switch:** Exakt gleiches Interaktionsmuster wie auf der Switch-Detailseite

### Phase 26d Changes (Network Edit Polish)
- **Edit-Kontext klar abgesetzt:** Eigener Container mit `border-primary-500/30` und leichtem Primary-Hintergrund — visuell klar als Edit-Modus erkennbar
- **Edit-Header:** Pencil-Icon + "Netzwerk bearbeiten" Titel + Close-Button — klarer Kontextwechsel
- **Details und Edit getrennt:** `v-show` für Details nur ohne Edit, Edit hat eigenen Container — kein gemeinsamer Block mehr
- **Footer mit Separator:** Cancel/Save durch `border-t border-primary-500/20 pt-4` visuell abgesetzt
- **Description → UTextarea:** Einzeiliges UInput ersetzt durch UTextarea mit 2 Zeilen (konsistent mit VLAN-Panel)
- **Description volle Breite:** Aus dem 2-Spalten-Grid herausgenommen, steht jetzt als eigenes Feld auf voller Breite
- **Pflichtmarker bereinigt:** `+ ' *'` String-Concat entfernt, nutzt stattdessen UFormField `required` Prop

### Phase 26c Changes (Doku & Screenshots)
- **Screenshots aktualisiert:** `screenshot-vlans.png`, `screenshot-networks.png` auf aktuellen UI-Stand gebracht
- **Neue Screenshots:** `screenshot-vlans-detail.png` (VLAN-Sidepanel), `screenshot-network-detail.png` (IP-Übersicht)
- **User Guide EN:** VLAN-Sektion um Sidepanel-Beschreibung + Screenshot ergänzt. Netzwerk-Sektion komplett überarbeitet (IP-Übersicht, klickbare Zeilen, Badges, Ranges)
- **User Guide DE:** Identische Aktualisierungen in deutscher Fassung
- **Globale Suche:** Audit durchgeführt — vollständig funktional, Doku aktuell, kein Handlungsbedarf

### Previous: Phase 26b — Network Page Feinschliff & Konsistenz

### Phase 26b Changes (Feinschliff)
- **IP-Übersicht Header-Alignment:** Titel auf `text-base` angehoben und `mb-3` Spacing — saubere vertikale Ausrichtung mit dem Hinzufügen-Button
- **Host-Zeilen-Hierarchie:** IP-Adresse dezenter (text-xs Mono), Hostname als Primärinfo (text-sm font-medium). Ohne Hostname → IP-Adresse als Fallback-Haupttext
- **Description + MAC als Subtext:** Allocation-Description und MAC-Adresse als zweite Zeile (`text-[11px] text-gray-400`) statt nur MAC
- **Allocation-Edit-Titel:** Zeigt IP-Adresse + Hostname statt generischem "Zuweisung bearbeiten" — analog zum Range-Panel
- **Validierung i18n:** Alle Network-Edit-Fehlermeldungen (Name, Subnet CIDR, Gateway IPv4) über `networks.validation.*` Keys
- **Range IP-Count i18n:** `"123 IPs"` → `$t('networks.ranges.ipCount', { count })` 
- **Delete-Dialog i18n:** `"+ more"` → `$t('common.more')`
- **Sort-Header i18n:** Hardcoded "Name/Subnet/Gateway" → `$t('common.name')`, `$t('networks.infoBar.subnet/gateway')`
- **Sort-Header dezenter:** Von `text-[11px] py-2` auf `text-[10px] py-1.5 text-gray-500` mit Hover-Transition
- **Neue i18n-Keys:** `networks.validation.*`, `networks.ranges.ipCount`, `common.more` (EN + DE)

### Phase 26 Changes (Network Page IP Overview)
- **IP-Zeilen klickbar:** Ganze Allocation-/Range-Zeile ist jetzt klickbar und öffnet direkt das Edit-Sidepanel
- **Selection-State:** Aktive Zeile bekommt `bg-primary-500/10` Highlight — klare Master-Detail-Verbindung
- **Hover-States verbessert:** Range-Zeilen mit typ-spezifischem Hover, cursor-pointer für alle interaktiven Zeilen
- **Allocation-Zeilen:** Device-Type als UBadge, Status-Badge i18n
- **Range-Zeilen:** Start-IP prominent, End-IP dezenter getrennt dargestellt
- **Sidepanel Header:** Range-Edit mit Type-Badge + IP-Range im Titel, Add/Edit-Panel kontextabhängig
- **Tooltips → native title:** UTooltip ersetzt (verhindert Auto-Focus-Bug)
- **Sprachkonsistenz:** Alle hardcoded Strings i18n, Utilization-Legende i18n
- **Netzwerkliste:** Nicht-funktionaler Edit-Button entfernt

### Previous: Phase 25c — VLAN Sidepanel Switch-Konsistenz (v0.14.3)

### Phase 25c Changes (Switch-Sidepanel-Angleichung)
- **Fix: Tooltip-Auto-Focus-Bug:** `UTooltip` um Edit/Delete-Buttons entfernt — USlideover fokussiert beim Öffnen den ersten Button im `#actions`-Slot, was den Tooltip sofort auslöste. Ersetzt durch natives `title`-Attribut (kein Focus-Trigger)
- **Header vereinheitlicht:** Swatch + "VLAN {id} — {name}" als einfacher Titel-String wie beim Switch-Panel (kein überladenes Custom-Layout). Actions (Edit/Delete) rechts mit `title`-Attribut
- **Card-in-Card eliminiert:** `rounded-lg border p-4` Container um Properties und `rounded-lg border` um Netzwerke entfernt. Body ist jetzt flach mit `space-y-4` wie beim Switch-Panel
- **Status + Farbe als Badges:** Oben im Body als `flex gap-2` Badge-Zeile (wie Switch: type + status Badges). Farb-Badge enthält Swatch + Hex inline
- **Sections mit USeparator:** Netzwerk-Sektion durch `<USeparator />` vom Rest getrennt — gleicher Mechanismus wie im Switch-Panel
- **Labels vereinfacht:** Von `text-[10px] uppercase tracking-wider` zu `text-sm text-gray-400` — gleiche Label-Sprache wie Switch-Panel (`UFormField :label`)
- **Netzwerk-Links flach:** Einfache hover-fähige Liste ohne Border-Container. Leer-Zustand als schlichter `text-gray-500` Text (kein border-dashed)

### Phase 25b Changes (Sidepanel Polish)
- Header entzerrt, Redundanz entfernt, Properties-Sektion, Farbwert aufgewertet, Netzwerk-Sektion, Label-Farbe angepasst

### Phase 25 Changes
- **VLAN list selection state:** Active/selected row highlighted with `bg-primary-500/10` + color accent bar widens from `w-1` to `w-2` (animated) — clear master-detail connection
- **Sort header dezenter:** Reduced from `text-[11px] py-2` to `text-[10px] py-1.5`, softer color (`text-gray-500`), smoother hover transition
- **Metadata hierarchy ruhiger:** "No network" changed from yellow exclamation to italic neutral with minus-circle icon — recognized as empty state, not alarm. Network names get `font-medium` for slight emphasis
- **Sidepanel header redesigned:** VLAN ID in VLAN color (bold) + name baseline-aligned, status badge with `mt-1` spacing — less crammed, clearer priority
- **Sidepanel actions:** Edit + Delete buttons in header actions (consistent with switch panels), tooltips for both
- **Sidepanel info structure:** Sections separated with `border-t border-default` dividers — Description and Networks as own sections with clear visual breaks
- **Networks section with icon header:** Globe icon + uppercase label, hover links with `hover:bg-elevated`, empty state italic gray
- **Edit form color preview:** VlanColorSwatch added next to hex input for live preview
- **Panel close resets edit mode:** Watcher resets `panelEditing` when panel closes
- **Detail page (`[id].vue`) labels unified:** All field labels now use `text-[10px] uppercase tracking-wider text-gray-400` — matches sidepanel and switch page
- **Detail page network links:** Updated to same flex layout with `hover:bg-elevated` and `text-primary-500`
- **Detail page description:** Now in separate `border-t` section below grid

---

## Previous Stage

Date: 2026-04-24
Stage: Phase 24c — Toolbar Consistency & Info Inline Refactor (v0.14.2)
Status: Complete

### Phase 24c Changes
- **Info moved to inline expand/collapse:** Info-Karte ist jetzt klickbar mit Chevron-Toggle. Details klappen inline unter der Info-Karte auf/zu — kein Toolbar-Button, kein Slideover
- **Toolbar Action-Farben wiederhergestellt:** Edit zurück zu `color="primary"` (konsistent mit allen anderen Seiten: VLANs, Networks, Sites, Layout Templates)
- **Toolbar 3-Gruppen-Layout:** [VLANs | Details] | [PublicAccess | Edit | Duplicate] | [Delete] — mit visuellen Dividern
- **VLANs + Details farbig:** VLANs in violet (passend zum Dashboard-KPI), Details in blau — via Tailwind-Klassen (`text-violet-400`, `text-blue-400`) mit farbigem Hover-Hintergrund
- **Details-Slidepanel beibehalten:** Tabs "Ports" / "Activity", SwitchPortTable mit `embedded`-Prop (keine doppelte Ebene)
- **Utility-Actions (QR + Duplicate):** Von `variant="ghost"` zu `variant="soft"` — dezenter Hintergrund + deutlich sichtbarerer Hover-/Focus-State, konsistent als neutrale Utility-Familie
- **Utility-Actions (QR + Duplicate):** Von `variant="ghost"` zu `variant="soft"` — dezenter Hintergrund + sichtbarerer Hover-/Focus-State
- **Polish:** Redundante Tooltips bei VLANs/Details entfernt, `cursor-pointer` auf Info-Karte
- **Doku-Update:** User Guide (EN+DE) aktualisiert: Port Table/Activity jetzt als Details-Slideover beschrieben, Info-Leiste mit Expand-Toggle dokumentiert, Toolbar-Aktionen beschrieben. Screenshot `screenshot-switch-detail.png` erneuert. README Version-Badge auf 0.14.0, Roadmap ergänzt

### Phase 24b Changes
- **Labels shortened:** "More details" → "Details", tab "Port Table" → "Ports", tab "Recent Activity" → "Activity"
- **Details slideover inner structure simplified:** SwitchPortTable `embedded` prop removes collapsible header/card wrapper; shows compact summary bar + table directly under Ports tab
- **i18n updated:** Added `common.info`, `switches.detailsAction`, `switches.tabs.ports`, `switches.tabs.activity` (EN + DE)

### Phase 24a Changes (2026-04-23)
- **VLAN Selector simplified:** Removed override toggle, lock icons, "+Switch" badges. All site VLANs are now always selectable with informational grouping (configured / other site VLANs)
- **Override moved to Connected Switch selection:** When VLANs are selected, the connected switch list filters to only show switches with those VLANs configured. An override toggle allows showing all switches and auto-adding missing VLANs to the target switch on save
- **Backend: auto-add on current switch:** Port updates now automatically add unconfigured VLANs to the current switch's configured_vlans (no toggle needed)
- **Backend: target switch override:** New `add_vlans_to_target_switch` flag in port update API. When set, missing VLANs are atomically added to the connected target switch
- **Bulk editor simplified:** Override toggle removed (bulk has no connected switch selection)
- **LAG port rehydration:** Ports in LAGs now auto-detect connected switch from LAG remote_device_id
- **LAG VLAN config:** New optional VLAN configuration section in LAG slideover — applies port_mode/VLANs to all LAG member ports via bulk API
- **Site filter fix:** Switch dropdowns (port editor + LAG slideover) now filter by current site_id
- **i18n updated:** Old override keys replaced with target switch override keys + LAG VLAN keys (EN + DE)
- **Switch detail layout simplified:** Configured VLANs moved to action button + slideover; Port Table + Activity moved to "More details" slideover with tabs; Legend zone below port grid stripped of box/card styling; Helper section made collapsible

---

## Previous Stage

Date: 2026-04-20
Stage: Phase 24 — Secure VLAN Port Assignment (v0.14.0)
Status: Complete

---

## Changes

### Phase 1: Project Bootstrap
- Created package.json with all pinned dependencies (Nuxt 3.15.4, Nuxt UI 2.22.3, bcryptjs, nanoid v5, etc.)
- Created nuxt.config.ts with compatibilityVersion 4, i18n, colorMode
- Created Dockerfile (multi-stage, node:22-alpine, non-root user, healthcheck)
- Created compose.yaml with volume mounts and env vars
- Created app structure: pages, layouts, components, composables, middleware
- Created i18n locales (en.json, de.json) with full translations

### Phase 2: Storage & Data Foundation
- Created all TypeScript interfaces in types/ (13 files)
- Created server/storage/jsonStorage.ts with atomic writes (write tmp → rename)
- Created server/utils/ipv4.ts with subnet calculations
- Created server/plugins/initData.ts for data directory initialization
- Created all Zod validators in server/validators/ (9 files)
- Created all repositories in server/repositories/ (10 files)

### Phase 3: Authentication
- Created server/utils/auth.ts (bcryptjs hashing, JWT sign/verify, cookie management)
- Created server/middleware/auth.ts (JWT validation, public path exclusions)
- Created auth API routes (setup, login, logout, me)
- Created app/composables/useAuth.ts (login, logout, setup, user state)
- Created app/middleware/auth.global.ts (route guards, setup redirect)
- Created setup.vue and login.vue pages with auth layout

### Phase 4: Dashboard Shell
- Created AppSidebar.vue (collapsible, nav sections, active state, mobile responsive)
- Created AppHeader.vue (search, user menu, theme toggle, mobile sidebar toggle)
- Created AppBreadcrumbs.vue (dynamic from route)
- Created AppFooter.vue (version, GPL notice)
- Updated default.vue layout (sidebar + header + breadcrumbs + content + footer)
- Created shared components (EmptyState, ConfirmDialog)

### Phase 5: Core CRUD Pages
- Created all API routes: switches (8), VLANs (6), networks (12), layout-templates (7), users (6), settings (2)
- Created utility API routes: search, subnet-calculator, topology, dashboard/stats, activity (with undo)
- Created composables: useSwitches, useVlans, useNetworks, useIpAllocations, useIpRanges, useLayoutTemplates, useUsers, useSettings
- Created CRUD pages: switches (list/create/detail), VLANs (list/create/detail), networks (list/create/detail with IP allocations and ranges), layout-templates (list/create/detail/edit)
- Created settings page with General and Account tabs
- Created placeholder pages: topology, subnet-calculator, import-export, backup

### Phase 6: Switch Port Visualization
- Created SwitchPortGrid.vue (renders ports from layout template, organized by units/blocks)
- Created SwitchPortItem.vue (port shapes, VLAN colors, status indicators, trunk badges)
- Created SwitchUnitDivider.vue (visual separator between stacked units)
- Created SwitchPortSidePanel.vue (USlideover for editing individual ports)
- Created SwitchPortBulkEditor.vue (bulk VLAN/status assignment)
- Created SwitchInfoCard.vue (switch metadata card)
- Integrated port visualization into switch detail page

### Phase 7: Advanced Features
- Created dashboard with KPI widgets (counts, port status, IP utilization bars, warnings, activity feed)
- Created topology API (returns switch connection graph)
- Created subnet calculator page (real-time calculation from CIDR)
- Created activity API with undo support
- Created search API (global search across all entities)
- Created VLAN components (VlanColorSwatch, VlanBadge)

---

## Files Modified/Created

### Config
- package.json, package-lock.json, nuxt.config.ts, tsconfig.json, app.config.ts
- .gitignore, .env.example, Dockerfile, compose.yaml

### Types (types/)
- user.ts, switch.ts, port.ts, vlan.ts, network.ts, ipAllocation.ts, ipRange.ts
- layoutTemplate.ts, lagGroup.ts, activity.ts, settings.ts, api.ts, index.ts

### Server
- server/storage/jsonStorage.ts
- server/utils/ipv4.ts, server/utils/auth.ts
- server/plugins/initData.ts
- server/middleware/auth.ts
- server/validators/ (9 schema files)
- server/repositories/ (10 repository files)
- server/api/ (50+ API route files)

### App
- app/layouts/default.vue, app/layouts/auth.vue
- app/components/layout/ (4 components)
- app/components/shared/ (2 components)
- app/components/switch/ (6 components)
- app/components/vlan/ (2 components)
- app/composables/ (8 composables)
- app/middleware/auth.global.ts
- app/pages/ (20+ page files)

### i18n
- i18n/locales/en.json, i18n/locales/de.json

---

## Verification

npm run dev: Passes (starts on port 3000, serves dashboard)

npm run build: Passes (no errors)

docker build: Passes (multi-stage, ~5.6MB output)

docker run: Passes (healthcheck OK, API responds)

API Tests:
- /api/health returns status ok
- /api/auth/setup creates admin user
- /api/auth/login returns JWT
- CRUD operations work for all entities
- Subnet calculator returns correct results
- Data persists in JSON files

---

### Phase 8: Import/Export & Backup
- Created backup export API (full JSON backup of all data)
- Created backup import API (restore with pre-restore backup)
- Created entity export API (per-entity JSON download)
- Created entity import API (JSON array import with validation)
- Created import template API (downloadable templates per entity)

### Phase 9: Polish
- Full i18n translations (EN + DE) with 200+ keys
- Server-side Zod validation on all API routes
- Confirmation dialogs for all destructive actions
- Toast notifications for all CRUD operations
- Empty states on all list pages

### Phase 10: Docker & Production
- GPL v3 LICENSE file
- README.md with setup instructions
- Docker multi-stage build verified
- Docker compose with healthcheck verified
- End-to-end API testing passed (11 test scenarios)

---

## Verification

npm run dev: Passes

npm run build: Passes (no errors, 5.7MB output)

docker build: Passes (multi-stage, node:22-alpine)

docker run: Passes (healthcheck OK, API functional)

End-to-end tests: 11/11 passed
- Health endpoint
- Setup wizard (first admin creation)
- Layout template creation
- Switch creation with auto-port generation (26 ports from template)
- VLAN creation with color
- Network creation with CIDR validation
- IP allocation with subnet membership check
- Subnet calculator
- Dashboard statistics
- Global search
- Backup export

---

## Project Statistics

- 21 pages
- 15 components
- 8 composables
- 67 API routes
- 10 repositories
- 9 validators
- 13 type definitions
- 2 i18n locales (EN, DE)

---

### Phase 11: Switch Port Front-Panel Visualization (2026-03-17)

**Critical bug fix + visual enhancements:**

- Fixed `templateUnits` never being populated — port grid always fell back to flat 12-column layout
- Fixed component name resolution: `SwitchSwitchPortGrid` → `SwitchPortGrid` (SSR rendering issue)
- Added `watch([item, templates])` to populate `templateUnits` from layout template data
- Fetched and passed VLAN data through grid to port items for color-coded backgrounds
- Added VLAN color tinting (native_vlan color at 20% opacity as background)
- Added trunk port indicator (full-width yellow top stripe replacing tiny dot)
- Added SFP/SFP+ port type distinction (taller shape, rounded-t-lg, "SFP" micro-label)
- Added management port visual (teal border) and console port visual (amber border)
- Increased port size from 32x32px to 40x40px with larger font
- Moved port visualization above details card as primary content
- Made details card collapsible (collapsed by default) with chevron toggle
- Details grid now uses 3 columns on large screens
- Breadcrumb now shows switch name instead of ID (via useState override system)
- Fixed Docker healthcheck IPv6 issue (localhost → 127.0.0.1)
- Increased grid spacing between blocks and ports for better readability

**Files changed:**
- `app/pages/switches/[id].vue` — layout reorder, templateUnits fix, VLAN fetch, breadcrumb override, collapsible details
- `app/components/switch/SwitchPortGrid.vue` — vlans prop, improved spacing
- `app/components/switch/SwitchPortItem.vue` — VLAN colors, trunk stripe, port type shapes, larger size
- `app/components/layout/AppBreadcrumbs.vue` — useState-based label override system
- `compose.yaml` — healthcheck IPv4 fix

---

### Phase 13: Dark Theme & UI Polish (2026-03-24)

**Dark theme token overrides:**
- Overrode Nuxt UI v4 CSS custom properties for deep-dark industrial look
- `--ui-bg: #0e0e0e`, `--ui-bg-elevated: #161616`, `--ui-border: #222222`
- Restored consistent visual hierarchy: body (#0a0a0a) → bg-default (#0e0e0e) → bg-elevated (#161616)

**Hover visibility fix:**
- Created `.row-hover` CSS class with `rgba(255,255,255,0.10)` for dark mode
- Replaced invisible `hover:bg-elevated` on VLAN, Network, and IP allocation list rows
- Created `.list-container` CSS class with visible border for list containers

**Card border fix:**
- Replaced `ring ring-default` (thick, odd-looking) with `.card-glow` border styling
- `card-glow` now sets border via CSS (`rgba(255,255,255,0.08)` dark mode) with green glow on hover
- Applied to Switch cards, Template cards, Dashboard KPI cards

**Favicon and page titles:**
- Generated favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png from logo.png
- Added `titleTemplate: '%s — ezSWM'` to nuxt.config.ts
- Added `useHead()` with page-specific titles to all 20 pages
- Dynamic pages show entity names (e.g. "sw-core — ezSWM", "VLAN 100 — Server-VLAN — ezSWM")

**Files changed:**
- `app/assets/css/main.css` — dark theme tokens, .row-hover, .list-container, .card-glow border
- `nuxt.config.ts` — app.head with title, titleTemplate, favicon links
- `public/` — favicon.ico, apple-touch-icon.png, icon-192.png, icon-512.png
- All 20 page files in `app/pages/` — useHead() titles
- `app/pages/vlans/index.vue`, `app/pages/networks/index.vue` — row-hover, list-container
- `app/pages/switches/index.vue`, `app/pages/layout-templates/index.vue` — card-glow borders
- `app/pages/index.vue` — card-glow borders on KPI cards

**Verification:**
- `npm run build`: Passes (8.95 MB output)
- `docker compose build --no-cache`: Passes
- Zero console errors/warnings
- Dark theme visually consistent across all pages
- Hover effects clearly visible on list rows
- Card borders clean with green glow on hover

---

### Phase 14: LAG Groups UI (2026-03-31)

**LAG Group Management:**
- Upgraded useLagGroups composable with TypeScript types and precomputed lookup maps (lagById, lagByPortId)
- Created LagGroupSlideover component for create/edit LAG (dynamic title, port badges, validation)
- Added "Create LAG" button to port multi-select bulk action bar with inline validation hints
- Added LAG legend section to port grid with collapse/expand (≤3 inline, >3 collapsible)
- Added hover-highlight: hovering LAG in legend dims non-member ports (brightness filter)
- Added LAG group display in port side panel with "Remove from LAG" action
- Added LAG deep-link support (?lag=id opens edit slideover)

**Port Visualization Fixes:**
- Replaced LAG bottom-stripe indicator with diagonal stripe pattern (CSS class .lag-stripe)
- Added LAG hover tooltip on ports (name, port count, remote device)
- Fixed Access vs Trunk VLAN dot: Access = sharp square, Trunk = circle with outer ring

**Backend Improvements:**
- Added `metadata` field to ActivityEntry type for structured audit logging
- Added activity logging to all LAG API routes (create/update/delete) with port labels and diffs
- Added LAG cleanup on switch deletion (lagGroupRepository.deleteBySwitchId)
- Renamed route param [id] to [lagId] for LAG routes (disambiguation)
- Added LAG groups to global search API with deep-link URLs

**Shared Utilities:**
- Created app/utils/ports.ts with resolvePortLabel utility
- Added .lag-stripe, .lag-stripe-icon, .lag-dimmed CSS classes

**i18n:**
- Added full LAG translation keys (EN + DE) with pluralization and validation messages

**Files changed:**
- `types/activity.ts` — metadata field
- `server/repositories/activityRepository.ts` — metadata in log()
- `server/api/switches/[id].delete.ts` — LAG cleanup
- `server/api/switches/[id]/lag-groups/` — renamed to [lagId], added activity logging
- `server/api/search.get.ts` — LAG search
- `app/utils/ports.ts` — new utility
- `app/assets/css/main.css` — LAG CSS classes
- `app/composables/useLagGroups.ts` — typed with lookup maps
- `app/components/switch/SwitchPortItem.vue` — diagonal stripes, tooltip, dot fix
- `app/components/switch/SwitchPortGrid.vue` — LAG legend, hover-highlight
- `app/components/switch/SwitchPortSidePanel.vue` — LAG display + remove
- `app/components/switch/LagGroupSlideover.vue` — new component
- `app/components/layout/AppHeader.vue` — LAG in search results
- `app/pages/sites/[siteId]/switches/[id].vue` — LAG integration
- `i18n/locales/en.json`, `i18n/locales/de.json` — LAG translations

**Verification:**
- `npx nuxt typecheck`: 0 errors
- `npm run build`: Passes
- Unit tests: 105/105 passing

---

### Phase 15: Print CSS (2026-04-01)

**Print Feature:**
- Print CSS with scoped `.print-mode` class on body
- Dedicated `print.vue` layout (no sidebar/header)
- Multi-switch print page (`/sites/{siteId}/switches/print?ids=...`)
- Switch picker popover with checkboxes grouped by site
- Single switch print via hover icon on switch cards
- Access ports tinted with VLAN color (85% opacity) in print
- Trunk ports marked with black 16px dot in print
- `printMode` prop on SwitchPortItem/SwitchPortGrid for print-specific rendering
- Compact VLAN legend per switch in print output
- A4 landscape format with page breaks between switches
- Auto-opens in new tab via `window.open()`

**Files created:**
- `app/layouts/print.vue` — minimal print layout
- `app/pages/sites/[siteId]/switches/print.vue` — multi-switch print page
- `app/components/switch/SwitchPrintLegend.vue` — print VLAN legend

**Files changed:**
- `app/assets/css/main.css` — print CSS rules, `.print-preview` styles
- `app/components/switch/SwitchPortItem.vue` — `printMode` prop, VLAN tint, trunk dot
- `app/components/switch/SwitchPortGrid.vue` — `printMode` prop passthrough
- `app/pages/sites/[siteId]/switches/index.vue` — print picker popover, hover print icon
- `i18n/locales/en.json`, `i18n/locales/de.json` — print translations

**Version:** 0.6.0

**Verification:**
- `npx nuxt typecheck`: 0 errors
- `npm run build`: Passes
- Unit tests: 105/105 passing

---

### Phase 16: Activity Log Details (2026-04-02)

**Activity Log Improvements:**
- Port updates now log previous_state with field-by-field diff (only changed fields)
- Compact human-readable activity descriptions (e.g. "SFP+ 1/20: VLAN 100 assigned, activated")
- Dashboard: short summary (max 3 changes per entry)
- Switch detail: full summary (all changes) in collapsible "Recent Activity" section
- Activity API supports ?entity_id filter for per-entity activity
- All activity descriptions i18n-ready (EN + DE)
- Relative time strings i18n-ready ("just now" / "gerade eben")

**UI Fixes:**
- PoE option only shown for RJ45 ports
- Connection mode buttons renamed: Switch / Device / Custom

**Version:** 0.7.0

---

## Open Issues

- Topology page: interactive network diagram (Coming Soon placeholder in UI)
- Form validation is server-side only (no real-time client validation)
- Dashboard widget reordering not implemented
- IPv6 support not included (as per spec: post-MVP)

---

### Phase 17: Device Allocation Dropdown (2026-04-02)

**Device Connection Mode:**
- Replaced freetext "Device" mode with dropdown of IP allocations filtered by port's VLAN/network
- Access port: shows allocations from access_vlan network(s)
- Trunk port: shows allocations from all tagged + native VLAN networks
- No VLAN: shows hint "Assign a VLAN first"
- Dropdown with search, sorted by IP, grouped by network prefix for trunk ports
- "None" option to clear allocation
- Stale allocation handling (VLAN changed after assignment shows ⚠ marker)

**Backend:**
- Added `connected_allocation_id` to Port type
- New references endpoint: GET /api/networks/:id/allocations/:allocId/references
- Allocation delete clears connected_allocation_id on referencing ports
- Switch duplicate clears connected_allocation_id on all ports
- Port reset clears connected_allocation_id
- _createRemoteLink clears connected_allocation_id (prevents dual-state)
- connected_allocation_id in audit diff logging

**Frontend:**
- Rehydration: port with connected_allocation_id auto-selects Device mode
- Mode-switch clearing: switching modes clears previous mode's state
- Form state re-loaded on panel open (cancel discards changes)
- Port conflict detection includes allocation-occupied ports
- LAG sync includes connected_allocation_id
- Allocation delete warning shows affected ports via SharedConfirmDialog

**Version:** 0.8.0

---

### Phase 18: Keyboard Shortcuts (2026-04-09)

**Global keyboard shortcuts:**
- `/` focuses search input (existing, unchanged)
- `Esc` dismisses search results globally (even when input not focused), keeps query intact
- `Esc` closes mobile sidebar overlay
- Modals and slideovers already handle Esc natively via Reka UI
- Priority order: search results → mobile sidebar → native Nuxt UI

**Implementation:**
- `dismissSearch()` + `isSearchOpen` exposed from AppHeader via defineExpose
- Existing dismiss paths (`@keydown.escape`, click-outside overlay) deduplicated to use `dismissSearch()`
- Global keydown listener in default.vue layout with headerRef
- `data-testid` attributes added for search-input, search-results, mobile-menu-button, mobile-sidebar-overlay

**Files changed:**
- `app/components/layout/AppHeader.vue` — dismissSearch, defineExpose, data-testid attrs, dedup dismiss paths
- `app/layouts/default.vue` — global Esc listener with headerRef, data-testid on sidebar overlay

**Files created:**
- `tests/e2e/keyboard-shortcuts.spec.ts` — 4 E2E tests (/ focus, Esc input-scoped, Esc global, mobile sidebar)

**Verification:**
- `npm run typecheck`: Passes (exit 0)
- `npm run build`: Passes
- E2E tests: keyboard-shortcuts.spec.ts passing

---

### Phase 19: Public QR Switch View (2026-04-15)

**Public read-only switch view via QR code:**
- New `publicTokens.json` storage with dedicated repository
- Public API route `GET /api/p/:token` — returns sanitized switch data (no auth)
- Admin API routes for token lifecycle (create/get/revoke)
- QR code generation (SVG + PNG) via `qrcode` package
- Print sticker dialog (~62x29mm label format)
- Public mobile-first page at `/p/:token` — dark theme, port grid + port list
- Reuses `SwitchPortGrid`/`SwitchPortItem` with `publicMode` prop
- `PublicPortList` component with filter tabs (All/Occupied/Unused)
- `VlanDisplayInfo` interface for widened component props
- Auth bypass in both server and client middleware
- Backup/restore includes `publicTokens.json` (backwards compatible)
- Switch delete cascades to token deletion
- Security: 32-char tokens, `noindex`, `no-store`, no internal IDs leaked
- Full i18n (EN + DE)

**Files created:**
- `types/publicToken.ts`
- `server/repositories/publicTokenRepository.ts`
- `server/validators/publicTokenSchemas.ts`
- `server/api/p/[token].get.ts`
- `server/api/switches/[id]/public-token/` (3 routes)
- `app/composables/usePublicToken.ts`
- `app/layouts/public.vue`
- `app/pages/p/[token].vue`
- `app/components/public/PublicPortList.vue`
- `app/components/switch/SwitchPublicAccess.vue`
- `tests/public-token.test.ts`
- `tests/e2e/public-switch-view.spec.ts`

**Files changed:**
- `types/vlan.ts` — VlanDisplayInfo interface
- `types/index.ts` — barrel exports
- `server/middleware/auth.ts` — /api/p/ bypass
- `app/middleware/auth.global.ts` — /p/ bypass
- `server/plugins/initData.ts` — publicTokens.json init
- `server/api/switches/[id].delete.ts` — cascade delete
- `server/api/backup/export.get.ts` — include publicTokens
- `server/api/backup/import.post.ts` — restore publicTokens
- `app/components/switch/SwitchPortGrid.vue` — publicMode, VlanDisplayInfo
- `app/components/switch/SwitchPortItem.vue` — publicMode, VlanDisplayInfo
- `app/pages/sites/[siteId]/switches/[id].vue` — QR section
- `i18n/locales/en.json`, `i18n/locales/de.json` — public.* keys

**Version:** 0.10.0

**Verification:**
- `npm run build`: Passes
- Unit tests: public-token.test.ts passing (8/8)
- E2E tests: public-switch-view.spec.ts (5 tests)

---

### Phase 20: Port Helper Usage (2026-04-17)

**Explicit port classification for public helper view:**
- New `PortHelperUsage` type with 6 roles: participant, phone_passthrough, ap, printer, orga, uplink
- Three new optional fields on Port: `helper_usage`, `helper_label`, `show_in_helper_list`
- Side panel editor: "Public Helper View" section with role dropdown, custom label, visibility checkbox
- Bulk editor: three-state helper_usage dropdown (no change / automatic / explicit role)
- Public API passes through all three fields
- PublicPortList rewritten with centralized `getEffectiveUsage()` for both category and purpose
- Backwards-compatible fallback: legacy ports without helper_usage use inference (is_uplink → uplink, tagged_vlans → special, else → participant)
- `show_in_helper_list: false` hides port from helper list (still visible in desktop grid)
- `helper_label` overrides default role label in public view
- Activity logging tracks helper field changes; null→undefined normalization preserves clear-to-automatic in audit log
- Per-role filter chips in public view (Phone + PC, Orga, etc.)
- Full i18n (EN + DE)

**Files changed:**
- `types/port.ts` — PortHelperUsage type, 3 new Port fields
- `types/index.ts` — barrel export
- `server/validators/switchSchemas.ts` — Zod schemas for single + bulk update
- `server/api/p/[token].get.ts` — include helper fields in public response
- `server/api/switches/[id]/ports/[portId].put.ts` — diff allowlist, null normalization
- `server/api/switches/[id]/ports/bulk.put.ts` — null normalization
- `app/components/switch/SwitchPortSidePanel.vue` — helper view section
- `app/components/switch/SwitchPortBulkEditor.vue` — helper_usage dropdown
- `app/components/public/PublicPortList.vue` — rewritten classification logic
- `tests/e2e/public-switch-view.spec.ts` — helper_usage tests
- `i18n/locales/en.json`, `i18n/locales/de.json` — helperUsage.* keys

**Version:** 0.11.0

**Verification:**
- `npm run build`: Passes
- Unit tests: all passing
- E2E tests: public-switch-view.spec.ts updated

---

### Phase 21: Network Topology Visualization (2026-04-18)

**Site-scoped interactive topology:**
- v-network-graph (Vue 3 SVG library) with custom node rendering
- Site-scoped page at `/sites/[siteId]/topology`
- Custom SVG nodes: switch name, role badge, model, port status dots
- One edge per physical port connection (bidirectional dedup)
- LAG members as parallel edges with `edge.gap` spacing
- Cross-site links: ghost nodes with dashed borders
- Detail panel: switch info, port footer, connections grouped by LAG
- Hierarchical auto-layout (Core → Distribution → Access)
- Drag-to-reposition with persistent positions (topologyLayouts.json)
- Reset layout (DELETE endpoint), Fit to screen, PNG export (SVG→Canvas)
- Toolbar, role legend, stats badge
- Topology nav hidden in All Sites context
- Full i18n (EN + DE)

**Files created:**
- `types/topology.ts` — TopologyNode, TopologyLink, TopologyGhostNode, TopologyLayout
- `app/plugins/v-network-graph.ts` — Nuxt plugin
- `app/pages/sites/[siteId]/topology.vue` — main page
- `app/components/topology/TopologyGraph.vue` — graph component
- `app/components/topology/TopologyDetailPanel.vue` — detail panel
- `app/composables/useTopology.ts` — data fetching composable
- `server/api/sites/[siteId]/topology/` — 4 API endpoints (data, layout GET/PUT/DELETE)
- `server/repositories/topologyLayoutRepository.ts` — layout storage
- `server/validators/topologySchemas.ts` — Zod validation

**Files changed:**
- `server/plugins/initData.ts` — topologyLayouts.json init
- `server/api/backup/export.get.ts` — include in backup
- `server/api/backup/import.post.ts` — include in restore
- `server/api/sites/[id].delete.ts` — cleanup on site deletion
- `app/components/layout/AppSidebar.vue` — site-scoped nav
- `i18n/locales/en.json`, `de.json` — topology keys

**Files removed:**
- `app/pages/topology.vue` — replaced by site-scoped
- `server/api/topology.get.ts` — replaced by site-scoped

**Version:** 0.12.0

**Verification:**
- `npm run build`: Passes

---

### Phase 21b: Topology UI/UX Polish (2026-04-18)

**Visual improvements to topology graph:**
- Edge visibility: normal color `#555` (was `#2a2a2a`), hover `#999`, selected green with width 3.5
- Removed duplicate node labels (v-network-graph default label hidden via `label.visible: false`)
- Role-based node sizing: Core 164x80, Distribution 150x74, Access 140x68
- Role-colored node borders: subtle tint matching role color, stronger on hover
- Node hover state: border opacity increase + SVG glow filter in role color
- Port status symbols: ▲ up (green), — down (gray), ▼ disabled (red) instead of identical circles
- Auto-fit on page load (`fitToContents()` after 200ms mount delay)
- Compact icon toolbar: +/− zoom, fit, reset, export as icon-only buttons with dividers
- Improved legend: filled circles + port status symbol explanation in bottom bar
- Better auto-layout spacing: 220px horizontal, 250px vertical (was 200/200)

**Files changed:**
- `app/components/topology/TopologyGraph.vue` — complete UI overhaul
- `i18n/locales/en.json` — added zoomIn, zoomOut keys
- `i18n/locales/de.json` — added zoomIn, zoomOut keys

**Verification:**
- `npm run build`: Passes
- Zero console errors

---

### Phase 21c: Topology UI Polish Refinement (2026-04-18)

**Focused polish pass:**
- Native fit-to-view via `autoPanAndZoomOnLoad: 'fit-content'` with `fitContentMargin: 50` (replaces manual setTimeout)
- Node bounding box matches largest node (168x82) preventing right-edge clipping
- Slightly larger nodes: Access 148x72 (was 140x68), Dist 156x76 (was 150x74), Core 168x82 (was 164x80)
- Edge fanout: `gap: 12` + `margin: 8` for cleaner parallel link spacing
- Dist border opacity 0.25 vs Access 0.15 for stronger visual differentiation
- Model text left-aligned (matching name) instead of centered
- Port count label (`48p`) added for context next to status symbols
- Toolbar + bottom bar: `backdrop-blur-sm`, `shadow-md`, `bg-elevated/90` for cohesive floating look
- Stats merged into legend bar (single bottom element instead of two)
- Tier y-spacing 260 (was 250) for better vertical distribution

**Files changed:**
- `app/components/topology/TopologyGraph.vue`
- `.ai/MIGRATION_STATUS.md`

**Verification:**
- `npm run build`: Passes
- Zero console errors

---

### Phase 21d: Topology Final Layout + Edge Attachment Fix (2026-04-18)

**Layout polish:**
- Asymmetric fitContentMargin `{ top: 20, bottom: 60, left: 60, right: 60 }` — graph sits higher, less empty space above
- Bottom/side padding prevents node clipping near edges and legend bar
- Edge gap increased to 14 for cleaner parallel link fanout from core

**Edge-to-node attachment fix:**
- Root cause: node config `width/height` (168x82) was larger than actual SVG rects (148x72 for Access), causing edges to terminate at the config boundary instead of the visual card edge
- Fix: `edge.margin: null` — edges now extend to node center, visually clipped by the opaque node background rect drawn in the `#override-node` slot
- Edges attach flush to all node sizes regardless of role

**Minor:**
- Port count label font bumped to 9px (was 8px) for readability

**Files changed:**
- `app/components/topology/TopologyGraph.vue`
- `.ai/MIGRATION_STATUS.md`

**Verification:**
- `npm run build`: Passes
- Zero console errors

---

### Phase 21e: Selection Polish + Panel Re-fit (2026-04-18)

**Selection state:**
- Selected node uses role-colored border at 0.55 opacity (was uniform green 0.5)
- Dedicated `glow-selected` SVG filter with green glow (stdDeviation 4, opacity 0.2)
- Selection feels integrated with role colors instead of a disconnected overlay
- Guard against NaN SVG attributes when scale is briefly undefined during transitions

**Panel integration:**
- Graph auto-re-fits when detail panel opens or closes via `watch(panelOpen)`
- All nodes remain visible even with the 290px panel taking canvas space

**Files changed:**
- `app/components/topology/TopologyGraph.vue`
- `app/pages/sites/[siteId]/topology.vue`
- `.ai/MIGRATION_STATUS.md`

**Verification:**
- `npm run build`: Passes

---

### Phase 21f: Panel Reuse + Edge Highlighting + Node Differentiation (2026-04-18)

**Panel → USlideover:**
- Replaced custom `w-[290px]` div with `<USlideover>` matching the app's standard side panel
- Title/description props, `#body` + `#footer` slots, standard close behavior
- Graph gets full canvas width (panel overlays, no longer pushes)
- Connection cards emit `highlight-edge` on hover for edge highlighting

**Edge highlighting:**
- Panel connection hover → edge selected in graph via `setSelectedEdges()`
- Edge selection style: green `rgba(34,197,94,0.6)` width 3.5

**Node differentiation:**
- Role accent bar: 3px vertical stripe on left edge in role color (Core 0.7 opacity, others 0.4)
- Wider size gap: Core 176x86, Dist 160x78, Access 148x72 (was 168/156/148)
- Combined with role-colored borders → clear hierarchy at a glance

**Files changed:**
- `app/components/topology/TopologyDetailPanel.vue` — rewritten to USlideover
- `app/components/topology/TopologyGraph.vue` — accent bar, highlight-edge, size update
- `app/pages/sites/[siteId]/topology.vue` — new events, panel overlay layout
- `.ai/MIGRATION_STATUS.md`

**Verification:**
- `npm run build`: Passes

---

### Phase 21g: Side Panel UX Improvements (2026-04-18)

**Panel content restructuring:**
- Role badge moved into USlideover description ("Core · Juniper · QFX5100")
- Connections grouped by target switch — one card per switch instead of per link
- Port mappings as compact monospace rows (local ↔ remote) inside each card
- LAG sub-groups shown as labeled sections within switch cards
- VLANs deduplicated per target switch, shown once at bottom of card
- Port stats dots reduced from 2px to 1.5px, tighter spacing
- Overall vertical density significantly improved

**Files changed:**
- `app/components/topology/TopologyDetailPanel.vue`
- `.ai/MIGRATION_STATUS.md`

**Verification:**
- `npm run build`: Passes

---

### Phase 21h: Graph Layout + Node Readability (2026-04-18)

**Layout improvements:**
- Reduced ySpacing from 260 to 200 (was briefly 160, too aggressive)
- Empty tiers skipped so nodes don't float with unnecessary gaps
- Lower-tier nodes sorted by primary connected upper node to minimize edge crossings
- Edge margin set to 2 (edges stop at node boundary, no pass-through)
- fitContentMargin adjusted: top 30, bottom/left/right 50

**Node readability:**
- Wider nodes: Core 196x86 (was 176), Dist 176x78 (was 160), Access 164x72 (was 148)
- Increased truncation limits: Core 20 chars, Dist 17, Access 16 (were 16/14/14)
- Model text truncation: Core 30, others 24 (were 26/22)
- Subtle role-tinted background fill per node (Core red 3%, Dist blue 2%, Access green 1.5%)

**Node differentiation:**
- Core accent bar widened to 4px (was 3), opacity 0.8
- Distribution accent bar opacity 0.5 (was 0.4)
- Graduated opacity: Core 0.8 → Dist 0.5 → Access 0.35
- v-network-graph bounding box updated to 196x86 to match largest node

**Files changed:**
- `app/components/topology/TopologyGraph.vue`
- `.ai/MIGRATION_STATUS.md`

**Verification:**
- `npm run build`: Passes

---

### Phase 21i: Edge Type Differentiation + Card Design Alignment (2026-04-18)

**Node card design aligned with switch overview:**
- Identical structure: Name + Badge header, Model subtitle, port footer
- Port footer matches switch cards: "XX PORTS" left, colored dots right, border-t separator
- Removed accent bar and triangle port symbols
- Dynamic name truncation based on node width

**Edge type visual differentiation:**
- Normal links: thin (1.5px), solid, `#555`
- Trunk links (multiple VLANs): medium (2px), dashed `6,3`, `#666`
- LAG links: thick (3px), solid, `#7a8999` (blue-gray)
- Per-edge styling via v-network-graph function configs
- Custom edge data (`isLag`, `isTrunk`) passed to graphEdges
- Legend updated with edge type indicators (solid/dashed/thick lines)

**Files changed:**
- `app/components/topology/TopologyGraph.vue`
- `.ai/MIGRATION_STATUS.md`

**Verification:**
- `npm run build`: Passes

---

### Phase 21j: Mini Layout Polish (2026-04-18)

- fitContentMargin tightened: top 20, bottom 40, sides 40 (was 30/50/50)
- xSpacing 200 (was 210) — slightly denser horizontal layout

**Files changed:**
- `app/components/topology/TopologyGraph.vue`
- `.ai/MIGRATION_STATUS.md`

---

### Phase 21k: Documentation Audit + Release Readiness (2026-04-19)

**README.md:**
- Version badge updated: 0.8.0 → 0.12.0
- Roadmap: Topology, LAG Groups, Print View marked as completed with version tags
- Rack Planning and IPv6 remain as planned

**User Guide (EN + DE):**
- Added full "Network Topology" section (EN: ~60 lines, DE: ~60 lines)
- Covers: overview, graph layout, edge types (Link/Trunk/LAG), detail panel, toolbar, saved positions
- Two new topology screenshots added

**API Reference (EN + DE):**
- Removed stale `GET /api/topology` global endpoint
- Added 4 site-scoped topology endpoints: data, layout GET/PUT/DELETE

**Screenshots:**
- `screenshot-topology.png` — full topology graph view
- `screenshot-topology-detail.png` — topology with detail panel open

**Files changed:**
- `README.md`
- `docs/guide/user-guide.md`
- `docs/de/guide/user-guide.md`
- `docs/api/reference.md`
- `docs/de/api/reference.md`
- `docs/public/images/screenshot-topology.png` (new)
- `docs/public/images/screenshot-topology-detail.png` (new)
- `.ai/MIGRATION_STATUS.md`

---

## Feature Backlog

### Quick Wins
(all completed)

### Medium Effort
- VLAN matrix per switch — which VLANs on which switch, as grid/matrix
- Activity log per entity — "recent changes to this switch" in detail panel
- Bulk import — CSV/JSON upload for switches, VLANs, networks
- Real-time client-side form validation

### Larger Features
- Rack Planning — visual 19" rack view with height-unit positioning
- Dashboard widgets customizable — drag & drop reorder KPI cards
- PDF export — switch front panel as printable PDF
- IPv6 support

### Testing & Quality
- Phase 11: Testing (vitest, unit tests for repositories and IPv4 utils)
- Print view CSS

---

### Phase 12: Nuxt UI v4 Migration — Fixes (2026-03-22)

**USlideover accessibility fixes:**
- Replaced all 6 `#header` slot overrides with native `title`/`description` props
- Eliminates reka-ui `DialogTitle`/`DialogDescription` console warnings
- Files: SwitchPortSidePanel.vue, SwitchPortBulkEditor.vue, vlans/index.vue, networks/[id].vue (x2), switches/[id].vue

**UModal accessibility fix:**
- Added `title`/`description` props to ConfirmDialog.vue

**UTabs v4 slot API migration:**
- Migrated settings.vue from `#item` + `v-if="item.key"` to named slot properties (`#general`, `#account`)
- Migrated data-management.vue from `#item` to named slots (`#backup`, `#export`, `#import`)
- Fixed Settings and Data Management pages showing empty tab content

**USelect v4 empty value fix:**
- Removed `{ label: '---', value: '' }` items from USelect (v4 forbids empty string values)
- Added `placeholder` prop instead for optional fields
- Fixed 500 error on switches/create, networks/create, layout-templates/create/edit
- Files: switches/create.vue, networks/create.vue, networks/[id].vue, layout-templates/create.vue, layout-templates/[id]/edit.vue, SwitchPortBulkEditor.vue

**Form input full-width styling:**
- Added `class="w-full"` to ~60 UInput/USelect/USelectMenu/UTextarea components across 12 files
- All form fields inside UFormField now render full-width consistently
- Files: all create pages, edit slideovers, settings, data-management, port side panel, bulk editor

**Verification:**
- All pages tested: Dashboard, Switches, VLANs, Networks, Layout Templates, Settings, Data Management
- All create pages render correctly with full-width form fields
- Port edit slideover, VLAN detail slideover, switch edit slideover all working
- Zero console errors, zero warnings
- `npm run build`: Passes (8.95 MB output)
- `docker compose build --no-cache`: Passes

---

### Phase 23: Switch Detail Lower Section UX (2026-04-19)

**Visual consolidation of the lower section on switch detail page:**
- Legend (Status/Type/Mode), VLANs, LAG chips, and multi-select hint consolidated into one `list-container` card
- "Indicators" label renamed to "Mode" (`legend.mode` i18n key, `legend.access` for Access)
- VLANs moved to own row with VLAN ID + name display
- LAG chips get `truncate max-w-[150px]` on name spans for long names
- Multi-select hint as last row inside legend card, auto-hides when ports are selected
- Multi-select hint text updated: "Mehrfachauswahl: Strg/Cmd + Klick auf Ports"
- Port Table collapsible upgraded to card with status metadata (up/down/disabled counts in header)
- Recent Activity collapsible upgraded to card with entry count + latest timestamp in header
- Both collapsibles get `border-t` separator between header and content when expanded
- All three cards share `list-container rounded-lg bg-default` visual style
- Trunk box-shadow uses `var(--color-default)` for dark/light mode compatibility

**Bug fix:**
- `usedVlans` computed in `SwitchPortGrid.vue` now collects `access_vlan` and `tagged_vlans` in addition to `native_vlan`

**i18n:**
- New keys: `legend.mode`, `legend.access`, `switches.portTable.portsCount`, `switches.portTable.upCount/downCount/disabledCount`, `switches.activity.entriesCount`, `switches.activity.latest`
- Updated: `switches.ports.multiSelectHint`
- Pluralization support for port/entry counts

**Files changed:**
- `app/components/switch/SwitchPortGrid.vue` — legend card consolidation, usedVlans fix
- `app/components/switch/SwitchPortTable.vue` — card style, portStats, metadata header
- `app/pages/sites/[siteId]/switches/[id].vue` — activity card, spacing adjustments
- `i18n/locales/de.json`, `i18n/locales/en.json` — new and updated keys

**Verification:**
- `npm run build`: Passes (8.55 MB output)

---

### Phase 23b: Documentation Update (2026-04-20)

**VitePress documentation audit and refresh:**
- Updated 7 screenshots to reflect current UI (switch detail with card layout, LAG highlight, switches list with favorites, dashboard, sites, subnet calculator)
- Added missing documentation sections: Sites Management, Subnet Calculator, Favorite Switches
- Updated switch detail description to cover new legend card, port table card with status metadata, activity card with latest timestamp
- Fixed bulk port editing instruction: "Shift or Ctrl" → "Ctrl (or Cmd on Mac)"
- Updated LAG legend description to reflect card-based layout
- Referenced previously unused screenshots (sites, subnet-calculator) in user guide
- All changes applied to both EN and DE user guides

**Files changed:**
- `docs/guide/user-guide.md` — 3 text updates + 3 new sections
- `docs/de/guide/user-guide.md` — same changes in German
- `docs/public/images/screenshot-switch-detail.png` — replaced
- `docs/public/images/screenshot-lag-portgrid.png` — replaced
- `docs/public/images/screenshot-lag-highlight.png` — replaced
- `docs/public/images/screenshot-switches.png` — replaced
- `docs/public/images/screenshot-dashboard.png` — replaced
- `docs/public/images/screenshot-sites.png` — replaced
- `docs/public/images/screenshot-subnet-calculator.png` — replaced

**Verification:**
- All 13 referenced screenshots match current UI
- No broken image paths
- No console errors
- EN and DE content structurally identical

### Phase 24: Secure VLAN Port Assignment — Design (2026-04-20)

**Design/Planning phase — no code changes yet.**

Goal: Safer VLAN assignment to switch ports with explicit switch-VLAN configuration.

**Key design decisions:**
- New `configured_vlans: number[]` field on Switch type
- Grouped VLAN selector: "Configured on this switch" (selectable) + "Other site VLANs" (disabled by default)
- Override toggle "Add VLAN to switch" enables selecting unconfigured VLANs
- One-time Nitro server plugin for data migration (no lazy read side-effects)
- Atomic operations: switch config + port assignment in single write
- VLAN removal with port cleanup: full UI flow with per-port decisions for access_vlan/native_vlan
- Consistent HTTP error semantics (422/404/409)
- Direct switch-VLAN management API route

**Spec document:** `docs/superpowers/specs/2026-04-20-vlan-port-assignment-design.md`

**Status:** Spec v6 final (all reviews resolved), awaiting implementation.

**v6 additions (follow-up review 2026-04-22, pass 2):**
- Bulk-Port-Update: explicit `expected_updated_at` in schema, check once at start, all-or-nothing semantics
- Remove/remove_confirmed limited to single VLAN-ID for v1 (multi-VLAN as follow-up)
- Replacement VLAN validated against post-remove state of configured_vlans
- Activity action types (`add_configured_vlans`, `remove_configured_vlans`) + frontend formatting in implementation plan
- Bulk atomicity: all ports validated before any write, no partial updates

**v5 additions (follow-up review 2026-04-22):**
- All-or-nothing batch semantics for add/remove vlan_ids arrays
- Completeness invariant for remove_confirmed: port_cleanup must exactly match requires_decision
- 2-step remove bound to concurrency: 409 analysis returns current_updated_at, confirm sends expected_updated_at
- Migration normalizes existing but invalid configured_vlans arrays (duplicates, out-of-range, unsorted)

**v4 additions (review findings):**
- Optimistic concurrency sharpened: LAG-sync excluded, response returns `updated_at` for follow-up requests
- `configured_vlans` removed from generic switch schemas, only via dedicated routes/internal default
- 404/409 made consistent (deleted VLAN = 404 everywhere)
- Dedicated repository method `applyPortVlanUpdate(...)` instead of generic update
- `configured_vlans` invariant: deduplicated, sorted, valid IDs after every write
- Activity logging defined for all configured-vlans operations

**v3 additions:**
- Optimistic concurrency via `expected_updated_at` for clean 404/409 distinction
- Idempotent start migration with logging
- Explicit null-behavior rules for access_vlan/native_vlan
- LAG-Sync consciously deferred to follow-up feature

---

## History

### Phase 0 — Documentation & Planning (2026-03-16)
- Created all SPEC documents
- Updated CLAUDE.md, STRATEGY.md, ARCHITECTURE.md

### Security hygiene CI regression fix (2026-10-30)
- CI failed `tests/dockerBuildContext.test.ts` because the `!.env.example` exceptions preceded the new credential exclusions in `.dockerignore`. The two exception lines were moved to the end; pattern set unchanged. Validated with the Docker context tests, `tests/securityIgnore.test.ts` and the full unit suite.

### 0.47.1 CI-smoke rehearsal (2026-11-05)
- Ran the 10 official CI smoke specs once against the isolated 0.47.1 image (fresh DB, own network): 35 passed, 2 failed, 0 skipped, 78 s. Failures: `keyboard-shortcuts` "Esc closes mobile sidebar" and `api-tokens` (page closed at `waitForResponse`, 30 s timeout). No retries. This is the smoke subset only; the full E2E run (203 passed / 71 failed / 80 skipped) remains FAILED. Artifacts: `/tmp/opencode/int047/ci-smoke`.

### 0.47.1 E2E spec harness hardening (2026-11-09)
- Specs only: new `tests/e2e/helpers/ownedRun.ts` (exact owned-origin check against `E2E_BASE_URL`/`E2E_SETUP_URL` plus `owned-run.json` marker, `shotsDir`, `resetAdminLanguage`) with a self-check `tests/e2e/ownedRun.spec.ts`. Removed hard-coded 3105/3106 and `OIDC_E2E_REAL_BRANDING`/`*_SHOTS_DIR` skips; `public-switch-view.spec.ts` owns and cleans its fixtures. ESLint and a strict TypeScript check of the touched specs pass; no full E2E run was done in this lane, so the suite is not claimed green. Runner (lane 1) must write the marker file.
- Focused central runs (2026-11-09, no full suite): run A (loginTheme, logo, oidc, settingsCards; SIGTERM'd by parent at ~182/280, no report.json because `--reporter` overrode the config) showed the logo/login/oidc skip blockers gone (admin-language baseline now uses its own `E2E_AUTH_FILE` context) with 13 failures seen: 8 `logo` sidebar centering (4px vertical / horizontal off, product/layout, not a spec fix), 3 `oidc` (Check-connection button, Add-as-admin suggestion and Provider heading not found; unresolved, selector or product drift), 2 `settingsCards` de General (fixed afterwards). Run B (settingsCards, typography, users, crud-switches, edit-behavior; run dir `/tmp/opencode/ezswm-e2e-20261109211710-98ddaaa7`, `artifacts/report.json`): 134 passed, 0 failed, 0 skipped, 0 flaky, 3.5 min. Unverified: `logo` (8 sidebar failures open, rest of file not reached), `oidc` (only ~40 of 98 run, 3 failing), `loginTheme` (ran in run A without failures seen, no JSON), ESLint (pnpm wrapper unavailable offline). Full suite NOT run; not claimed green; version stays 0.47.1. Joint Logo+OIDC run (2026-11-09, central runner, config reporters, no retries): `logo.spec.ts` + `oidc.spec.ts` entire files, run dir `/tmp/opencode/ezswm-e2e-20261109212538-56c659f4`, `artifacts/report.json`: 127 passed, 0 failed, 0 skipped, 0 flaky (auth setup 1 + logo 28 incl. 7 setup-wizard + oidc 98), 3.8 min tests; the previously skipped logo/oidc cases now execute, the 8 sidebar tests (incl. collapsed 32px emblem) pass with the designer's updated `logo.spec.ts`, and the 3 OIDC failures pass after the hydration (`networkidle`) waits. Own servers/lock/ports 3105-3106 cleaned up. Still NOT run: the rest of the suite (full suite not claimed green). (Supersedes the open `logo`/`oidc` items above.)

### Spec Kit workflow tooling (2026-12-11)
- Configured GitHub Spec Kit v1.5.0 for OpenCode (`.specify/`, `.opencode/commands/`) with project rules, manual `/ralph.review`, and `.ai/SPEC_KIT_WORKFLOW.md`. No app, CI, or version change; IPv6 was not specified or implemented.
- Verified: pinned `specify check`, command discovery in OpenCode v2.5.1 (all ten project commands), shell script syntax, and sequential spec path generation in dry-run mode. Slash commands were not executed with a model. App and Docker checks were not rerun for this tooling-only change.
- Follow-up (2026-12-14): `/speckit.specify` and `/speckit.plan` setup resolved the IPv6 pilot directory. Verified command manifest hashes, template resolution, shell syntax, sequential dry-run numbering without file creation, and Git ignore boundaries for local state and project commands. No IPv6 application code was changed.
