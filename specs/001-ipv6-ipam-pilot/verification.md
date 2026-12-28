# Verification: IPv6 IPAM Pilot

Evidence log per `.ai/SPEC_KIT_WORKFLOW.md`. Append real results (command, date,
result) as they happen. Never mark a planned check as passed. **No IPv6 pilot
implementation or pilot runtime checks have been run.**

## Executed checks

| Date | Check | Result | Limits |
|------|-------|--------|--------|
| 2026-12-14 | `bash .specify/scripts/bash/setup-plan.sh --json` on `feat/spec-kit`; `bash .specify/scripts/bash/check-prerequisites.sh --json --paths-only` after switching to `feat/001-ipv6-ipam-pilot` | Template seeded, then feature directory and plan/spec paths confirmed on the pilot branch | Paths only, not a feature check. No `.specify/extensions.yml` was present after planning, so no post-plan hook ran. |
| 2026-12-14 | Source reading for contract grounding: `POST /api/networks` and `POST /api/networks/:id/allocations` set 201; allocation `status` enum is `active|reserved|inactive`; allocation DELETE returns 204; backup routes are `server/api/backup/{export.get,import.post}.ts`; `/api/data/export` and `/api/backup/export` share `sendInventoryExport` (`sqlite-v1`); `validatePayload` rejects non-`sqlite-v1` schema; auth middleware returns 401 unauthenticated and 403 `Insufficient permissions`; `/api/health` returns `database_ok`; `scripts/e2e.mjs` env/port patterns | Read in the repository | Static reading only; not executed |

The December 14 document checks also passed: eight planning files, branch metadata, local links,
unresolved placeholders and hook state (Python assertions); Quickstart Bash syntax
(`bash -n`); no tracked changes (`git diff --quiet HEAD`); only `specs/` untracked
(`git status --short --branch`). Quickstart commands were not executed at that point.

Not claimed by the checks above: that any IPv6 behavior works or that application tests pass.

### T001: pre-pilot baseline (recorded; setup stage still in progress)

- 2026-12-17 UTC: detached build at `1a5c98dd7e8624aec5639a22a068fca8fb615a15` under `/tmp/opencode/ezswm-t001-eVSrm3/pre-pilot`. Scratch `run.sh` and `logs/run2-superseded.out` record the baseline scenario over loopback on disposable SQLite databases, using `prisma migrate deploy` and the built server. `/api/health` reported `database_ok: true`.
- **Original build provenance (D1):** `logs/run1-failed-script-bug.out` starts at 2026-12-17 06:51:54 UTC, records `build-ok`, and records the scenario start at 06:54:32 UTC. The retained build output is logged in `logs/build.log`. The retained `run.sh` documents the build fallback as `env -i PATH="$PATH" HOME="$HOME" LANG="${LANG:-C}" npx nuxt build` from the detached worktree, without an `rtk` prefix. The retained logs do not independently establish the original invocation's exact command line or heavy-ticket claim; the later recorded replay is not proof of either. No rebuild or retroactive compliance claim.
- Retained evidence: `/tmp/opencode/ezswm-t001-eVSrm3/artifacts-superseded-count5/` contains IPv4 request fixtures, the admin/viewer role matrix, browser screenshots, `real-sqlite-copy.sqlite` (read-only `integrity_check`: `ok`), and `backup-sqlite-v1.json` (`schema: sqlite-v1`). The report records equal normalized snapshots before and after restore and a successful viewer read after restore. The next-free API returned 200 before and after assignments and range changes, and 400 for `count=0`.
- The pre-pilot UI allowed manual IPv4 assignment, but no next-free assignment control was observed in the subnet detail or site-wide allocation views. Source search found no UI caller of `/free-ips`. The runner interrupted the first expanded attempt; the completed replay below supersedes the earlier snapshot.
- 2026-12-17 07:03:19–07:03:58 UTC: `openchamber-heavy wait 'T001 IPv4 replay'`, then `openchamber-heavy claim <ticket> -- bash run.sh` under `/tmp/opencode/ezswm-t001-eVSrm3`; existing detached build reused, fresh disposable databases, exit 0 and all three loopback ports clear (`logs/run3-count100.out`). The `count=100` suggestions excluded `.10` after assignment, `.100` while reserved by a DHCP range (returned after deletion), `.20` after switch management-IP sync, and `.30` after manual assignment in the browser. No browser console errors. `database_ok: true`; restore returned 200, produced an identical normalized snapshot and retained viewer access. Fresh reimport returned 2 networks and 4 allocations. The role matrix records 49 observations; only `admin` and `viewer` were present.
- Use `/tmp/opencode/ezswm-t001-eVSrm3/artifacts/` for T077: `fixture-results.normalized.json`, `role-matrix.json`, `real-sqlite-copy.sqlite` (integrity check `ok`), `backup-sqlite-v1.json`, `report.json`, normalized snapshots and browser screenshots. The retained build is `pre-pilot/.output/` under the same scratch root. Keep the older count-5 evidence only for history.
- Existing baseline observations, not fixed here: empty subnet and empty allocation IP returned 500 with validation error traces; a switch with management IP `192.0.2.256` was accepted (201). This records pre-pilot behavior; it does not certify runtime stability or pass the setup stage. T002 was not started.

T001 audit findings and supplemental evidence:

- **C1 — no writes on rejection:** Each request was bracketed by logical row snapshots of all 23 SQLite tables, including activity, after startup and login. Invalid prefix `/33`, invalid allocation address `.256`, allocation outside the subnet, and invalid range end `.256` returned 400; duplicate allocation and duplicate subnet in the same site/VLAN scope returned 409. All six left every table unchanged. A valid allocation returned 201 and added one allocation and one activity entry, confirming the check detects writes.
- **C2 — measured, with an existing import limitation:** 2026-12-18 UTC, `openchamber-heavy wait` then `claim` running `node c2.mjs` on the retained build (loopback ports 3137–3138, clear before and after). See `/tmp/opencode/t001-c2-2J6GKZ/art/report.json`. Both disposable targets kept the source site. Target A kept VLAN 10 with its original UUID: unaltered JSON imported 2/2 networks but 0/4 allocations, because the new networks had new UUIDs. After explicitly mapping allocation parent UUIDs by subnet, 4/4 imported. Target B lacked the VLAN: unaltered JSON imported 1/2 networks. Importing the VLAN created a new UUID; retrying the old reference still failed. Mapping the VLAN UUID by site and tag let the second network import, then explicit network-ID mapping let 4/4 allocations import. Both final datasets matched the expected logical network scope and allocation parents and fields (1 VLAN, 2 networks, 4 allocations). The scratch script supplied the mappings, not the product. This is not an unaltered round trip, CSV/cross-site coverage, or a full database comparison of the separate backup restore; that restore was compared through normalized API snapshots.
- **C3 — role and restore results:** Admin and viewer got 200 and identical allocation/range detail and reference/list responses. Viewer allocation/range PUT and DELETE and viewer undo preview/confirm and legacy undo returned 403 with no writes. Admin range PUT returned 200. Admin undo preview returned 200 with a token and no writes; confirm without a token returned 400 with no writes; confirm with the token returned 200, removed the allocation and logged activity. Admin legacy undo and admin allocation/range DELETE were not tested.
- **C3 — valid import bodies:** Viewer backup/data import returned 403 without writes even with valid bodies. Admin data import returned 200 and added a row; admin `sqlite-v1` restore returned 200 and removed that extra row. Health was `database_ok: true` and viewer read access survived. After restore, 20 tables matched source row-order hashes; the other three matched by ID and value but had a different row order. This is logical equality, not byte equality. Empty-body admin 400/viewer 403 probes were separate.
- **C1/C3 run:** 2026-12-18 09:06:45–09:06:51 UTC, `openchamber-heavy wait` then foreground `claim` running the scratch `c1c3.mjs` scenario under a 115-second timeout. Evidence: `/tmp/opencode/t001-c1c3-Htdlkr/out/report.json`; loopback ports 3127–3128 cleared on exit. The retained SQLite copy, backup JSON and original scenario still match their pre-run SHA-256 checksums. No rebuild or pilot run.

### T002: unchanged-branch baseline (passed after preparation)

2026-12-18 UTC, `feat/001-ipv6-ipam-pilot` at `1a5c98dd7e8624aec5639a22a068fca8fb615a15`, with no tracked changes. The foreground job ran under an `openchamber-heavy` claim; commands and timings are in `/tmp/opencode/t002-baseline-qtJbuM/`.

| Command | Start (UTC) | Result |
|---|---|---|
| `rtk pnpm install --frozen-lockfile` | 09:23:07 | Passed (exit 0, 23 s) |
| `rtk pnpm lint` | 09:23:30 | Failed (exit 2, 2 s): `ERR_MODULE_NOT_FOUND` for `.nuxt/eslint.config.mjs`, imported by `eslint.config.mjs` |
| `rtk pnpm test` | — | Not run; stopped at the first failure |

The first attempt stopped at lint. On the same commit, the approved continuation reused the successful frozen install and ran under a separate foreground `openchamber-heavy` claim. Logs: `/tmp/opencode/t002-resume-76Kxqk/`.

| Command | Start (UTC, 2026-12-18) | Result |
|---|---|---|
| `rtk pnpm exec nuxt prepare` | 09:25:06 | Passed (exit 0, 10 s); generated ignored `.nuxt/` files |
| `rtk pnpm lint` | 09:25:16 | Passed (exit 0, 27 s) |
| `rtk pnpm test` | 09:25:43 | Passed (exit 0, 141 s); 98 test files, 1,414 tests |

T002 passed. No application, configuration, or lockfile changes. No pilot build, dev stand, or Compose checks in T002.

### T003: static design verification (completed)

2026-12-18, against the unchanged pre-pilot source at `1a5c98d`. No feature behavior was executed.

| Point | Result |
|---|---|
| 1. VLAN deletion conflict | `data-model.md:74` and `contracts/api.md:134–137` match the existing 409 and shared `data.code = VLAN_NETWORK_SUBNET_CONFLICT` and `data.conflicts` blocker list. The full payloads are **not identical**: preview also includes the preview body and `blocked: true` (`server/api/vlans/[id].delete.ts:26–33`); a guarded delete with a current token returns just `code` and `conflicts` in `data` (`server/repositories/vlanRepository.ts:233–246`). A stale confirmation token takes the separate confirmation-conflict path (`server/utils/deleteImpact.ts:59–64`). The legacy repository fallback can return an empty `conflicts` list (`server/repositories/vlanRepository.ts:210–216`). |
| 2. VLAN site validation | `data-model.md:11` and `research.md:137` limit the new same-site check to IPv6 creates. Today IPv4 create resolves the site, checks scoped subnet duplication, and stores the supplied VLAN ID or `null` (`server/repositories/networkRepository.ts:227–243`). Update retains an omitted VLAN, clears it on `null`, or stores the supplied ID; a changed scope is checked for duplicate subnets (`:280–301`). Neither checks VLAN ownership by site; the schema's foreign key references `Vlan.id` alone (`prisma/schema.prisma:199–210`). |
| 3. Range parent | `data-model.md:57–58` explicitly names `IpRange.network_id` in “IpRange (unchanged)”. |
| 4. Export routes | `plan.md:82,172`, `contracts/api.md:139–180`, and T058 agree: omission header only on `GET /api/export/:entity` (existing handler reads `type` and `format`, `server/api/export/[entity].get.ts:59–68`); no Data Management UI edit. The current button calls `/api/data/export` (`app/pages/data-management.vue:375`), which delegates to `sendInventoryExport(event, 'data')` (`server/api/data/export.get.ts:3`), not to the entity handler or full backup. |
| 5. Lengths and code | `research.md:39` states 39 ASCII characters for the IPv6 address and 43 for CIDR; `plan.md:75` specifies boundary pairs 39/40 and 43/44. Neither uses a superseded VLAN conflict code; `research.md:137` names the shipped one. |
| 6. UI error unwrap | `plan.md:170` and `contracts/api.md:12` specify `error.data?.data ?? error.data`, as used by the existing allocation-move handler (`app/pages/sites/[siteId]/ip-addresses/index.vue:555`). |

Only verification evidence and the T003 marker changed. No runtime checks, remediation, or T004 work; setup stage remains in progress.

### T004: IPv4-math caller inventory (completed)

2026-12-18, static scan against `1a5c98d`: `rtk proxy rg -n 'parseSubnet|isIPInSubnet|ipToLong|isValidCIDR|canonicalizeCIDR|utils/ipv4' server app types mcp`. Raw output: `/tmp/opencode/t004-ipv4-math-scan.raw` (105 matching lines across 19 files, no `types/` or `mcp/` hits). Source ranges below group the matching lines, including imports and helper definitions.

| Source path and matching line range | Owning task or unchanged boundary |
|---|---|
| `server/repositories/networkRepository.ts:5–282` | T021/T022: validate and write by family; IPv4 validation/canonicalization and scoped clash lookup stay on the IPv4 path. |
| `server/repositories/ipRangeRepository.ts:5–143` | T038 (T032 tests): guard the URL and actual range parent; either being IPv6 must stop PUT before IPv4 math. The known “and” in T038 is not a second condition required for rejection. |
| `server/repositories/ipAllocationRepository.ts:5–197` | T012 owns the move-candidate lookup; T036 owns create/update membership and IPv4 range checks, behind the early family/intent decision. |
| `server/repositories/activityUndoRepository.ts:18–423` | T040 (T032 tests): guard preview and confirm by live source and snapshot destination before applying IPv4 snapshot validation or reconstruction. |
| `server/repositories/vlanRepository.ts:5–71` | T024: use canonical IPv6 prefixes in the same-scope untag conflict check, keep IPv4 normalization. |
| `server/utils/recoverArchivedAllocations.ts:7–158` | T042: filter candidate networks in the query before containment math. |
| `server/repositories/switchRepository.ts:10–386` | T013: IPv4-only switch management matching and marker cleanup. |
| `server/utils/dataRestore.ts:8–298` | T054 (T051 tests): v2 IPv6 rows use IPv6 invariants; `normalizeNetworks`' IPv4 normalization stays on the IPv4 path. Reject mismarked data before any wipe. |
| `server/utils/ipv4.ts:1–168` | IPv4-only implementation, no edit planned. Move family decisions to the callers above and below, not into these helpers. |
| `server/utils/networkConflicts.ts:1–31` | T011: exclude IPv6 rows from the legacy IPv4 clash scan. |
| `app/utils/subnetCalculations.ts:3–132` | T026 owns prefix handling; T029 gates IPv4 detail math; T045 adds the mixed sort comparator (T048 consumes it); T047 filters input to `findNetworkForIP` before derivation. |
| `server/api/activity/[id]/undo.post.ts:6–106` | T041: guard the direct undo before IPv4 canonicalization. The direct route is one-step; only the MCP/repository path uses preview/confirm. |
| `server/api/dashboard/stats.get.ts:7–53` | T014: exclude IPv6 from IPv4 utilization only, not inventory totals. |
| `server/migrations/jsonToPrisma.ts:8–347` | T043: reject IPv6 markers first, preserve IPv4 legacy migration. |
| `server/api/subnet-calculator.get.ts:1–11` | IPv4-only, no edit: validates the query with `isValidCIDR` before `parseSubnet`; no stored network input. T029 hides this tool in the IPv6 detail flow. |
| `server/api/networks/[id]/free-ips.get.ts:4`; `server/api/networks/[id]/utilization.get.ts:4–19` | T039: reject IPv6 parents before dispatch to these IPv4 helpers. |
| `app/pages/sites/[siteId]/ip-addresses/index.vue:378` | T048: replace IPv4-only sorting with the T045 comparator. |
| `app/pages/sites/[siteId]/subnets/[id].vue:413–575` | T029 gates utilization, fixed rows, allocations, range and related sorting/math; T046 owns the manual allocation form. |

`app/components/switch/SwitchPortSidePanel.vue` has no direct match; T049 owns filtering its network choices and T034 checks the UI. No caller needs a new task. T004 did not change application code or run runtime checks.

### T005: IPv6 parser tests (expected red)

Added `tests/ipv6.test.ts`: canonical form, host-bit clearing, address membership including `/0` and `/128`, syntax rejection codes, and length boundaries. T008's test interface is `parseIpv6Address(input): string`, `parseIpv6Prefix(input): string`, and `isIpv6InPrefix(address, prefix): boolean` from `server/utils/ipv6.ts`. Parser errors expose `data.code`. These tests do not establish HTTP behavior or database uniqueness.

2026-12-18, `rtk pnpm test tests/ipv6.test.ts` under an `openchamber-heavy` claim: expected exit 1 during import (`Cannot find module '../server/utils/ipv6'`), one failed suite, zero assertions ran. T005 is complete as a test-writing task; the green run is pending the implementation in T008 and the focused check in T015. No T006 work, application change, or full suite run.

### T006: IPv6 SQLite migration tests (expected red)

Added `tests/ipv6Storage.test.ts` with ten cases using disposable in-memory SQLite and the real Prisma migration SQL. Coverage: family default and allowed values, scoped IPv6 insert/update conflicts including null VLANs, overlap and distinct scopes, unchanged updates, VLAN delete `SET NULL`, legacy IPv4 duplicates, coexistence of both families, and IPv6 allocation uniqueness. The dirty-legacy case inserts duplicate rows before the existing scoped-uniqueness migration, then applies the remaining shipped migrations before attempting the pilot migration.

2026-12-18, `rtk pnpm test tests/ipv6Storage.test.ts` under `openchamber-heavy` ticket `7cb92b30-a204-4c13-b052-64758950227b`: exit 1, all ten cases stopped before assertions at `ENOENT` for `prisma/migrations/20261214120000_ipv6_networks/migration.sql`. Expected red; the migration belongs to T009 and passing coverage remains pending T015. No app, migration, T007, or full-suite changes.

### T007: IPv4 isolation tests (expected red)

Added `tests/ipv6IsolationV4.test.ts`: compare equivalent IPv4 fixtures with and without a same-site `::/0` network. The storage fixture sets `address_family: 6` when the column exists; until T009, it inserts the subnet under the shipped schema to exercise the existing paths. A separate synthetic family-marked row tests the pure conflict helper. The switch case also seeds a marker-shaped allocation to check that cleanup leaves it alone after the guards land.

2026-12-18, `rtk pnpm test tests/ipv6IsolationV4.test.ts` under `openchamber-heavy` ticket `2abc93d8-08eb-4cd0-92fa-026c2184db0a`: exit 1, two passed and four expected assertion failures. The helper reported a synthetic IPv6-marked row as an IPv4 duplicate; allocation moves included `::/0` and changed the no-match outcome from 400 to 409; switch sync found two matches and skipped IPv4 marker creation; dashboard counts included the added rows as expected but utilization incorrectly included `::/0`. The switch case stopped at the first failing assertion, so IPv6 marker preservation is not established by this run. Green validation follows T009/T011–T014 at T015. No app, migration, T008, or full-suite changes.

### T008–T015: foundation (completed 2026-12-27)

Approved by the user as one block; worked in ID order. Run in a cloud container without
`rtk` and `openchamber-heavy`, so the commands ran without that prefix and gate.

- T007 follow-up (I2): the dashboard test passes a synthetic JWT context, as the existing dashboard tests do.
- T008: `server/utils/ipv6.ts`. `looksLikeIpv6` fixtures were added to `tests/ipv6.test.ts`.
- T009: the migration name still sorts last. SQLite accepts the `CHECK` on `ADD COLUMN`.
- T014: needs the family on listed networks, so `networkRepository` already emits `address_family: 6` for IPv6 rows (planned in T022). `counts.addresses` sums IPv4 networks only; network and allocation counts include IPv6.
- T015 focused run: `vitest run tests/ipv6 tests/scopedNetworkStorage.test.ts tests/scopedNetworkRepositories.test.ts tests/dashboardStatsUtilizationExclusions.test.ts`: 6 files, 111 tests passed.
- Extra, not the T075 gate: `pnpm lint` and `pnpm typecheck` passed; full `pnpm test`: 104 files, 1513 passed, 1 skipped.
- Not run: build, e2e, Compose, manual checks. No IPv6 network can be created through the app yet.

### T016–T030: User Story 1, create and view an IPv6 network

Tests first (T016–T020): 39 of 48 new assertions failed before the implementation, all for the missing behavior (`Invalid CIDR notation` for every IPv6 prefix, no VLAN conflict, no `unsupported` marker, no `networks.ipv6` keys). `tests/helpers/h3Harness.ts` gained the four existing network routes; no existing suite was changed.

Implementation notes and deviations:

- **T021:** the IPv6 create rules live in `server/repositories/networkRepository.ts` instead of `server/validators/networkSchemas.ts`. Entity import and undo call the repository without the Zod schema, so one place covers every caller. Zod already strips a client `address_family` and passes the forbidden update keys on, so the validator needed no change.
- **T022:** the 409 for a duplicate IPv6 prefix carries `data.code`; the IPv4 409 keeps its shipped shape without `data`.
- **T023:** the four route files needed no change.
- **T024:** the family is looked up separately, so the VLAN preview rows and the impact token keep their shipped shape.
- **T028:** `compareSubnets` sorts IPv4 numerically as before, then IPv6 numerically.
- **T029:** the "Add" button is hidden on IPv6 networks until US2.
- Server errors are shown in English until US3 localizes them by `data.code`.

| Check | Result |
|---|---|
| Full `vitest run` (includes the T030 focused suites) | 1594 passed, 1 skipped |
| `pnpm lint`, `pnpm typecheck` | exit 0 |
| Production build (web font providers disabled, fonts hosts are blocked here) | exit 0 |
| E2E `ipv6-pilot`, repeated twice against that build | 4 passed |
| E2E `crud-networks`, `crud-vlans`, `subnet-calculator`, `edit-behavior`, `saved-edit-guard`, `route-smoke` | all passed |
| Stand on 127.0.0.1 with throwaway data (quickstart §5 steps 1–5) | create, list, reload, restart, `::/0`, duplicate message, German viewer session: as expected, no browser errors |

Not run: the complete E2E suite, Compose, and the retained IPv4 data set of T001.

Existing defects found on the way, present for IPv4 too and not changed here:

- Create form: after a prefix error is corrected, the first click on Save is lost, because the vanishing error moves the button.
- Detail page opened by slug: renaming the network saves, then reloads the old slug and shows "Not found".

### T031–T050: User Story 2, assign individual IPv6 addresses

Tests first: 33 of 47 server tests and both comparator tests failed before the implementation. The new browser cases failed against a build of the previous commit, including the port panel case (it offered the IPv6 address).

Implementation notes and deviations:

- **T035:** `ipAllocationSchemas.ts` needed no change: `ip_address` is already a free string and `network_id` already reaches the repository.
- **T037:** both allocation routes pass `manualIpv6: true`; every other caller is refused by default.
- **T040/T041:** one shared guard, `assertUndoIpv4Only`, serves the one-step route and both MCP steps. It also refuses to undo a site or VLAN create that would remove or untag an IPv6 network.
- **T048:** the body is built in `IpAddressForm.vue`, so the address is left out there; the page only needed the sort order.
- **T049:** the port panel loads IPv4 networks only.
- An address typed into the site-wide form never replaces an explicitly chosen IPv6 network, also when it is an IPv4 address.

| Check | Result |
|---|---|
| Full `vitest run` (includes the T050 suites) | 1643 passed, 1 skipped |
| `pnpm lint`, `pnpm typecheck` | exit 0 |
| E2E `ipv6-pilot` against a production build | 6 passed |

### T051–T060: User Story 4, backup, export and import

Tests first: 88 of 138 new cases failed before the implementation; the passing ones describe behavior that must not change.

Implementation notes and deviations:

- **T054:** besides the listed rules, a `sqlite-v2` restore also refuses an IPv6 network with a gateway or DNS servers (network invariants in `data-model.md`).
- **T057:** the header always carries both counts of the snapshot. It is set on the `networks` export when IPv6 networks exist, and on the `allocations` export when IPv6 addresses exist.
- **T059:** malformed network text with a colon (`10.0.0.1:80/24`) keeps the message `Invalid CIDR notation`; without the added check it would have reached the IPv6 parser of the network repository.
- **T058 (read only):** `app/pages/data-management.vue` is unchanged against `main` and still calls `/api/data/export`. That route never sets the header (asserted in `ipv6EntityExport.test.ts`), its output without IPv6 has the former keys, and no Data Management warning key exists.

| Check | Result |
|---|---|
| Full `vitest run` (includes the T060 suites) | 1781 passed, 1 skipped |
| `pnpm lint`, `pnpm typecheck` | exit 0 |

### T061–T070: User Story 3, invalid input is rejected with a reason

Tests first: the seven text cases and the browser cases failed before the implementation. The server cases of T061 passed at once, so **T064 needed no change**.

Implementation notes and deviations:

- **T068:** `IpAddressForm.vue` already shows the message it receives; no change.
- The browser file now runs serially, because later cases use records of earlier ones.

| Check | Result |
|---|---|
| Full `vitest run` | 1810 passed, 1 skipped |
| `pnpm lint`, `pnpm typecheck` | exit 0 |
| E2E `ipv6-pilot` against a production build | 8 passed |

### T071–T074: documentation, version and drift check

- **T071–T073:** user guides (en/de), API references (`docs/`, `.ai/`), migration status, changelogs and version 0.50.0.
- **T074:** `data-model.md`, `contracts/api.md` and `quickstart.md` no longer describe the pilot as planned. Added what the code does beyond the plan: a `sqlite-v2` restore refuses an IPv6 network with a gateway, DNS servers, an unknown site or a foreign VLAN; the export header always carries both counts; the site-wide form asks for the IPv6 subnet when none is chosen. `spec.md` needed no change.

### T075: final automated gate

Run in a cloud container, not on the machine of the T001 baseline. Its network blocks the web font hosts that `nuxt build` contacts (`api.fontsource.org` and others). Builds here therefore used a disposable copy with one extra line, `ui: { fonts: false }`; an unmodified `pnpm build` and `docker compose build` fail here for that reason only. CI builds the unmodified tree once a pull request exists.

| Check | Result |
|---|---|
| `pnpm lint`, `pnpm typecheck` | exit 0 |
| Full `vitest run` | 1810 passed, 1 skipped; existing suites unmodified (only the shared `h3Harness.ts` helper was extended) |
| `pnpm build` (copy, see above) | exit 0 |
| `pnpm test:e2e` (copy; runner also passes the proxy variables to the browser) | 367 passed |
| `pnpm test:e2e:selfcheck` | fails in this container, also with the unchanged script of `main`: orphaned processes are not reaped here. With a parent that reaps them: exit 0 |

The first full e2e run failed in 273 cases because the browser did not trust the certificate of the container's proxy and could not load the web font stylesheet. With the proxy variables passed through, all cases passed without a change to the application or the tests.

### T076: runtime gate

| Check | Result |
|---|---|
| Dev server on 3107, isolated data | `/api/health` reports `database_ok: true`, setup page 200 |
| Compose scratch copy: `build`, `up`, health on 3108 | image builds (copy as in T075, plus the proxy certificate), version 0.50.0, `database_ok: true`, container healthy |
| `down`, then `up` with the same data | networks and addresses identical, no pending migrations |

### T077: IPv4 and backup comparison (substitute, task stays open)

The T001 evidence is on another machine, so the replay against it is **not run**. Instead, the same 55 requests ran against a build of `main` (0.49.0) and the pilot build:

| Check | Result |
|---|---|
| Responses after upgrading the old database (incl. rejections, exports, search, dashboard, free addresses, roles) | identical |
| After adding `::/0` and another IPv6 network | only the added IPv6 rows and counts, schema `sqlite-v2`, families in the backup and the export header differ |
| `sqlite-v1` backup of the old build into the pilot; `sqlite-v2` backup into the pilot | restored, identical content |
| `sqlite-v2` backup into the old build | 400 `Unsupported backup schema`, data unchanged |
| `sqlite-v1` backup of the pilot into the old build | restored, identical |

### T078: manual acceptance (quickstart §5)

Steps 1, 2, 5, 6, 11 and 13 were observed in the Compose container: IPv6 subnets are created in the UI and survive a new container, the duplicate message is localized, `::/0` is listed, an expanded address appears once in short form, deleting a VLAN whose IPv6 prefix would become a duplicate is refused with the reason, and IPv4 utilization and the address total stay the same while the subnet count includes IPv6. Steps 7, 9, 10 and 12 were observed by `ipv6-pilot.spec.ts` in English and German. The only browser console message was the 409 of the intended duplicate.

## Implementation review round 1

Scope: the complete diff against `main` after T073.

| Finding | Disposition |
|---|---|
| The site-wide form recognized an IPv6 entry only through the loaded subnet list. If that request failed, the address field was editable and saving sent the address, which the server refuses | fixed in `IpAddressForm.vue`; browser test failed first |
| Typing an IPv6 address there without a chosen subnet only disabled the button, without a reason | fixed with a message in both languages; browser test failed first |

## Implementation review round 2

Scope: the fixes of round 1, all remaining callers of IPv4 calculations, translation parity (1,223 keys, no difference), changes to existing tests. No finding.

## After merging `main` (0.49.1)

Conflicts only in the changelogs and the version. On the merged state: `pnpm lint`, `pnpm typecheck` exit 0; full `vitest run` 1810 passed, 1 skipped; full e2e (build copy as in T075, run as four shards with their own servers and data) 373 passed, including the new `form-save.spec.ts`.

## Walkthrough of the published pull request image

Image `ghcr.io/slgfire/ezswm:pr-388` (digest `sha256:f561b3fa…`, built from `9dc3c78`): first setup, all 31 page addresses in desktop dark, desktop light and phone size, IPv6 create, reject, edit and delete, viewer role, language switch, search, exports, full backup and restore, prints, public switch page, container restart. No horizontal page overflow, no missing translation keys, data identical after restore and restart.

| Finding | Disposition |
|---|---|
| On a phone, a prefix of full length ran out of the subnet list card and the subnet info bar | fixed; browser test failed first |
| On a phone, an address of full length covered the close button of the edit panel and pushed the delete button out of view | fixed in both address forms; browser test failed first |
| Deleting an address from its edit panel on the subnet page left the panel of the deleted address open (also in 0.49.1) | fixed; browser test failed first |

After the fixes: `pnpm lint` and `pnpm typecheck` exit 0; full `vitest run` 1811 passed; full e2e (four shards) 376 passed.

## Not run

| Check | Why |
|-------|-----|
| T077 replay against the retained T001 evidence | on another machine; substitute comparison above |
| T079: five-admin session (SC-003, SC-004) | human step |
| T079: translation review by a person, acceptance | human step |

## Requirement traceability

| Requirement | Evidence | Status |
|-------------|----------|--------|
| FR-005 | `ipv6Allocations.test.ts`, e2e | passed |
| SC-001 | `ipv6*.test.ts` with unchanged data after rejections | passed |
| FR-014, FR-015, SC-002 | unmodified IPv4 suites and e2e; comparison with `main` | passed; T001 replay not run |
| FR-012, SC-006 | key parity, e2e in both languages | passed; human translation review open |
| FR-013, SC-005 | API tests, e2e, comparison with `main` | passed |
| FR-016, FR-017 | `ipv6Allocations`, `ipv6Writers`, `ipv6Backup`, `ipv6EntityImport` | passed |
| SC-003, SC-004 | five-admin session | not run |

## Known limitations of evidence (restate when results exist)

- Vitest covers logic and SQLite triggers, not browser rendering.
- Translation parity is checked by key presence, not quality.
- The Compose check uses a scratch copy of `compose.dev.yaml` (name, port, data mount changed), so it validates the image and entrypoint, not the stock file's fixed settings.
- The `openchamber-heavy` gate is external to the repository and not verifiable here.

## Status rules

- Checkpoints are in-progress markers only. Mark a task `[X]` after its own checks pass
  and its evidence is recorded; for a designated test-writing task the expected red run completes it and the green run is pending the appropriate checkpoint. Stage completion separately requires all `AGENTS.md`
  gates, including dev/build, Compose build/up, stability, i18n, SQLite health and the
  `.ai/MIGRATION_STATUS.md` entry. Each implementation task needs explicit approval.
- Early demo evidence (loopback, disposable DB, create/list/assign only; no transfer, no undo)
  is recorded as a demo, not as acceptance.

## Ralph review round 1

Review only, on `feat/001-ipv6-ipam-pilot` at `1a5c98d`, before the T005 retry. T001–T004 were checked as task-level setup evidence, not stage acceptance. T005 was unchecked and its test file did not yet exist.

| Criterion | Evidence at review time |
|---|---|
| SC-001 — IPv6 create/assign/validation fixtures and no writes on rejection | Pilot not implemented; no fixture or persistence run. |
| SC-002 — IPv4 parity | T001/T002 baseline only; no T077 pilot replay, retained-DB upgrade, or mixed-family comparison. |
| SC-003 — five-admin timed create, assign and refind | Not run. |
| SC-004 — five-admin understanding of both rejection reasons | Not run. |
| SC-005 — unchanged roles and unavailable IPv6 range/automatic assignment | Partial IPv4 baseline only; no pilot role or unavailable-control/API evidence. |
| SC-006 — English/German coverage | No pilot translation, key-parity result, or browser evidence. |

Confirmed documentation gaps, not pilot regressions:

- `research.md:120–121` attributes a same-site VLAN check to IPv4; `research.md:137`, `data-model.md:11` and T003 correctly limit the new check to IPv6. Current `server/repositories/networkRepository.ts:225–243,277–301` does not enforce VLAN ownership.
- T032/T041 still describe preview and confirm on the direct undo route. `server/api/activity/[id]/undo.post.ts:196–205` is one-step; only the MCP path (`server/api/activity/mcp/[id]/undo.post.ts:25–50`) has both steps. T004 already records the distinction.
- `contracts/api.md:38,50–51` promises 400 for an empty prefix but routes colonless input to unchanged IPv4 validation. `server/validators/networkSchemas.ts:7` and `server/api/networks/index.post.ts:6–9` explain the existing rejection path; T001 observed 500 for the empty request. A pure-parser assertion in T005 does not resolve that HTTP contract conflict.
- `data-model.md:85–86,103–106` overstates IPv4 text preservation: the shipped restore normalizes valid IPv4 CIDRs (`server/utils/dataRestore.ts:295–299,363–370`). Keep the distinction between preserving malformed legacy text and normalizing valid IPv4.

Commands/results: `git status --short --branch` showed only untracked spec files, `git diff` and `git diff --cached` showed no application changes, and the static T004 scan (`rg -n 'parseSubnet|isIPInSubnet|ipToLong|isValidCIDR|canonicalizeCIDR|utils/ipv4' server app types mcp`) confirmed 105 hits in 19 files with no unowned caller. Reused the recorded T002 result of 1,414 baseline tests. No fixes, reruns, builds, or human acceptance; stopped after round 1.

## Ralph review round 2

Five separate task checks within the second and final Ralph round. The user confirmed that the colonless IPv4 API path must remain unchanged.

| Task | Finding and disposition |
|---|---|
| T001 | Baseline remains usable for T077. Build provenance, entity-import ID mapping and role-probe limits stay documented; no baseline rerun. |
| T002 | `nuxt prepare` resolved the initial lint failure; lint and 1,414 tests passed on the pre-T005 baseline, not the current tree. |
| T003 | Fixed the same-site VLAN wording (IPv6 only), the colonless API contract (existing IPv4 path, no new 400 promise), and restore wording (valid IPv4 CIDRs normalize as before, malformed legacy text stays untouched). |
| T004 | Fixed T032/T041: direct legacy undo has one step, MCP uses repository preview and confirm. Fixed T038: either the URL network or the actual PUT range parent being IPv6 is sufficient to block the write. |
| T005 | Added `/65` masking and membership-boundary assertions plus port-bearing input rejection for addresses and prefixes. The previous red run stopped at the missing parser import; it ran zero assertions. |

SC-001 has test source but no executed pilot assertions or no-write proof. SC-002 and SC-005 still have baseline evidence only; SC-003/004 are pending human sessions, and SC-006 has no pilot localization evidence. No criterion is accepted.

Commands/results: `rtk git status --short --branch` showed only untracked specs and `tests/ipv6.test.ts`; `rtk git diff --check` exited 0 (tracked diff only). A `rtk python3 -c` static check confirmed all 79 task IDs, only T001–T005 checked, undo/range wording, the `/65` expected values via Python's `ipaddress`, and the absence of `server/utils/ipv6.ts`. No test rerun: the missing import would still block the new assertions. Green validation remains pending T008/T015. No app, build, acceptance or T006 work.
