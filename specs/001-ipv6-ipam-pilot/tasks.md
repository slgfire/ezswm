# Tasks: IPv6 IPAM Pilot

**Input**: `/specs/001-ipv6-ipam-pilot/` (`spec.md`, `plan.md`, `research.md`, `data-model.md`, `contracts/api.md`, `quickstart.md`, `verification.md`) and `.specify/memory/constitution.md`.

**Prerequisites**: branch `feat/001-ipv6-ipam-pilot` (based on `main` squash `1a5c98d`); no hook configured. No commit/push unless the user asks.

**Tests**: Included, because the spec (SC-001/002/006) and the plan's Verification Matrix require acceptance and regression evidence. Existing suites are never edited, only run. All new tests go in new files. Fixture lists live in `spec.md` (US1-US4, Edge Cases) and `contracts/api.md`; tasks reference them instead of repeating them.

**Stage rule (AGENTS.md)**: every "Checkpoint" below marks a stage **in progress** only. A stage counts as *completed* only after the mandatory stability, health (`/api/health` `database_ok: true`), Docker build/run and status checks in T075-T076 and the `.ai/MIGRATION_STATUS.md` entry in T072. Work proceeds one approved task at a time in ID order; this list is not a blanket launch of everything.

**Evidence rule**: each story ends with a *focused* run of only the tests it added or the existing suites it touched. The full lint/typecheck/unit/build/e2e/Compose run and the IPv4 replay happen **once**, on the final state, in Polish (T075-T078).

## Format: `[ID] [P?] [Story] Description`

- **[P]**: documents disjoint work once its prerequisites are met: a `[P]` task touches files no other task in the same group touches, and every predecessor named in the group heading is done. It is dependency information only; it never authorizes or schedules parallel execution, even when several `[P]` tasks are approved. Exactly one individually approved implementation task runs at a time, in ID order. Evidence writes to `specs/001-ipv6-ipam-pilot/verification.md` are written only by the task that runs the check, which records its own result.
- **[USx]**: only in story phases.
- Implementing tasks cite constrained fields as `Entity.field` from `data-model.md` (tables "Network (changed)", "IpAllocation (unchanged schema)", "IpRange (unchanged)", "Validation outcomes", "Backup envelope").
- **Heavy jobs** (`pnpm build`, `pnpm typecheck`, full `pnpm test`, `pnpm test:e2e`, Compose, stands) need the `openchamber-heavy wait` + `claim` gate and isolated scratch state from `quickstart.md` §0. Prefix shell commands with `rtk`.

## Phase 1: Setup

- [X] T001 Build the **pre-pilot isolated baseline** (heavy gate; `quickstart.md` §0/§6): `git worktree add --detach "$S/pre-pilot" 1a5c98d` with `$S` under `/tmp/opencode`; build it; `prisma migrate deploy` on a fresh scratch DB; seed and record the IPv4 fixture from `quickstart.md` §6 (every US4 baseline scenario in `spec.md`), including IPv4 free-address suggestions (`GET /api/networks/:id/free-ips`), a separate **manual** IPv4 assignment in the UI, and an admin-vs-viewer **role matrix** (status code of each read/write endpoint family per role); keep outside the repo (a) a **real SQLite copy** (WAL checkpointed or `.backup`), (b) a **`sqlite-v1` backup** from `GET /api/backup/export`, (c) the pre-pilot build for the old-build-rejection check. Record command/date/result in `verification.md`.
- [X] T002 Baseline on the **unchanged** branch (heavy gate): `rtk pnpm install --frozen-lockfile`, `rtk pnpm exec nuxt prepare` (generate the clean checkout's `.nuxt/eslint.config.mjs`), `rtk pnpm lint`, `rtk pnpm test`; record in `verification.md` so later failures are attributable. This is the only full run before T075.
- [X] T003 (after T002; alone, writes `verification.md`) **Verify, do not remediate**, that the design docs (already aligned by the docs lane) state: (1) `data-model.md` "Validation outcomes" uses the shipped `VLAN_NETWORK_SUBNET_CONFLICT` (`server/repositories/vlanRepository.ts` ~203/215/245, `server/api/vlans/[id].delete.ts:32`, `{ code, conflicts }`, 409) with preview and delete keeping that shape; (2) `Network.vlan_id` same-site validation is IPv6-only and IPv4 stays as shipped (read `server/repositories/networkRepository.ts` and record what IPv4 does today); (3) the "IpRange (unchanged)" section names `IpRange.network_id`; (4) per-entity omission header only on `/api/export/:entity`, no Data Management change, `/api/data/export` stays the inventory export (T058); (5) `plan.md`/`research.md` use no old code name and the 39/43-character limits (T005); (6) the UI convention `error.data?.data ?? error.data` (`app/pages/sites/[siteId]/ip-addresses/index.vue` ~555). Record each result in `verification.md`; a mismatch is reported to the user, not silently edited.
- [X] T004 (after T003; alone, writes `verification.md`) Enumerate IPv4-math callers once: `rg "parseSubnet|isIPInSubnet|ipToLong|isValidCIDR|canonicalizeCIDR|utils/ipv4" server app types mcp`; record in `verification.md` each hit with its owning task. Starting set: `server/utils/{networkConflicts,dataRestore,recoverArchivedAllocations}.ts`, `server/repositories/{ipAllocation,ipRange,switch,vlan,network,activityUndo}Repository.ts`, `server/migrations/jsonToPrisma.ts`, `server/api/dashboard/stats.get.ts`, `server/api/networks/[id]/{free-ips,utilization}.get.ts`, `server/api/subnet-calculator.get.ts`, `app/utils/subnetCalculations.ts`, `app/pages/sites/[siteId]/{subnets/[id].vue,ip-addresses/index.vue}`, `app/components/switch/SwitchPortSidePanel.vue`. Any uncovered hit gets a task before US1 starts.

---

## Phase 2: Foundational (blocks all stories)

**Purpose**: IPv6 primitives, additive migration, IPv4-math guards (an IPv6 network such as `::/0` must not change IPv4 behavior from the moment it can exist).

### Tests first (must fail)

- [X] T005 [P] `tests/ipv6.test.ts` (pure logic): canonical form, host-bit clearing, membership (`::/0`, `/128`, first/last address), every invalid prefix/address fixture from `spec.md` Edge Cases and `contracts/api.md` (FR-003 as narrowed in `spec.md`), and the strict limits: an address is at most **39** ASCII characters and a CIDR at most **43** (39 + `/` + up to 3 decimal digits); prefix length is decimal `0..128` with no leading zero except `0` (`/064`, `/00`, `+64`, `-1` rejected). Boundaries: the longest valid address and the longest valid prefix in both canonical and non-canonical (e.g. uppercase, full-form) spelling are accepted; the first rejected boundaries (40-character address, 44-character prefix such as `…/0128`) and a 5000-character input are rejected. Codes `IPV6_INVALID_PREFIX`/`IPV6_INVALID_ADDRESS`.
- [X] T006 [P] `tests/ipv6Storage.test.ts` on real SQLite migrations (pattern of `tests/scopedNetworkStorage.test.ts`, unmodified): default `Network.address_family` 4 and never inferred; 4|6 constraint; IPv6 insert/update triggers abort `NETWORK_SUBNET_CONFLICT` for same `(site_id, vlan_id IS-equal, subnet)`; NULL-safe `vlan_id`; overlap allowed; other VLAN/site allowed; unrelated updates unaffected; VLAN-delete `SET NULL` collision aborted; fresh full sorted chain vs upgraded DB (all released migrations through `20261222120000_dashboard_overview` applied, then only the pilot; dashboard-backfilled `ActivityEntry.site_id` and `DismissedWarning` rows survive), legacy IPv4 duplicates untouched and IPv4 trigger inert on IPv6 rows; existing allocation uniqueness trigger correct for canonical IPv6 text.
- [X] T007 [P] `tests/ipv6IsolationV4.test.ts`: with an IPv6 `::/0` network in the same site, IPv4 results equal the same fixture without it for `networkConflicts`, allocation move candidates, switch management-IP match **and** marker cleanup (nothing created in or removed from IPv6), and dashboard IPv4 utilization (counts include IPv6, utilization excludes it).

### Implementation

- [ ] T008 [P] (after T005-T007) Create `server/utils/ipv6.ts` (`node:net` + bounded `BigInt`; no new dependency): pre-reject `%`, `.`, brackets, whitespace, empty, input over 39 characters (address) / 43 (CIDR) and non-canonical prefix-length digits before `isIPv6`; parse/canonicalize prefix and address, membership, `looksLikeIpv6` (true when the part before the first `/` passes `node:net` `isIPv6`, including zone-id/embedded-IPv4 spellings; recognition only, never validity; used by restore, migration and entity import), and a `createError` helper setting `data: { code }`. Fields: `Network.subnet` (canonical `<addr>/<len>`, host bits cleared, 0..128), `IpAllocation.ip_address` (canonical lowercase compressed); codes `IPV6_INVALID_PREFIX`, `IPV6_INVALID_ADDRESS`. Makes T005 pass.
- [ ] T009 [P] (after T005-T007) Add `prisma/migrations/20261223120000_ipv6_networks/migration.sql` and `prisma/schema.prisma` (`Network.address_family Int @default(4)`), then `rtk pnpm exec prisma generate`: follow `data-model.md` "Migration" steps 1-4 for `Network.address_family` (`INTEGER NOT NULL DEFAULT 4`, 4|6; use CHECK only if SQLite accepts it on ADD COLUMN, otherwise enforce in the triggers and record in `data-model.md`), and the `Network_v6_subnet_conflict_insert/update` triggers over `Network.subnet`, `Network.site_id`, `Network.vlan_id` (`IS` NULL-safe), abort token `NETWORK_SUBNET_CONFLICT`. Do not edit `20261024120000_scoped_network_uniqueness`. Makes T006 pass. Re-verify at execution that the name still sorts after the latest shipping migration (currently `20261222120000_dashboard_overview`); rename if newer ones landed.
- [ ] T010 [P] (after T005-T007) `types/network.ts`: optional read-only `address_family?: 6` (`Network.address_family`, emitted only for IPv6). No allocation type change (`IpAllocation` schema unchanged).

Guards below: **[P] after T008-T010 are done**; each is a separate file.

- [ ] T011 [P] `server/utils/networkConflicts.ts`: skip rows with `Network.address_family = 6` (fields `Network.subnet`, `Network.site_id`, `Network.vlan_id`); IPv4 key logic untouched.
- [ ] T012 [P] `server/repositories/ipAllocationRepository.ts`, only the move-candidate search (`IP_NETWORK_MOVE_REQUIRED`, ~lines 176-230): consider `Network.address_family = 4` networks only (`IpAllocation.network_id`, `IpAllocation.ip_address`). Manual IPv6 create/update is US2.
- [ ] T013 [P] `server/repositories/switchRepository.ts`: management-IP network match (`isIPInSubnet` ~386) and marker cleanup (~368 `syncManagementIpAllocation`, update ~653-690) use `Network.address_family = 4` only; `Network.subnet`, `IpAllocation.network_id`, `IpAllocation.ip_address`; IPv6 networks are never matched, written or cleaned.
- [ ] T014 [P] `server/api/dashboard/stats.get.ts`: IPv4 utilization excludes `Network.address_family = 6` (`Network.subnet`, `Network.exclude_from_utilization` has no effect on IPv6); counts still include IPv6.
- [ ] T015 Focused run: T005-T007 plus the existing suites these guards touch (`tests/scopedNetworkStorage.test.ts`, `tests/scopedNetworkRepositories.test.ts`, `tests/dashboardStatsUtilizationExclusions.test.ts`); record.

**Checkpoint (stage in progress, not completed)**: foundation ready for US1.

---

## Phase 3: User Story 1 - Create and view an IPv6 network (P1) 🎯 MVP

**Goal / independent test**: `spec.md` US1.

**MVP boundary**: end of US1 is a **local demo only**; no release, tag, version bump or merge before the Polish gates pass.

### Tests (write first, must fail)

- [ ] T016 [P] [US1] (FR-016) `tests/ipv6Networks.test.ts` (routes/repository, DB reopen): US1 scenarios 1-3, 6, 7 and the Edge Case network fixtures, including all invalid-prefix fixtures with before/after DB equality (owner of the prefix fixtures); `contracts/api.md` POST/GET/PUT rules (201; gateway/DNS rejected on create; a descriptive-only PUT (`name`, `description`, `is_favorite`, `exclude_from_utilization`) on an IPv6 network succeeds, while a PUT that includes `subnet`, `site_id`, `vlan_id`, `gateway` or `dns_servers` — even with unchanged values — → `IPV6_NOT_SUPPORTED` with nothing written; client `address_family` ignored; IPv4 objects omit `address_family`); IPv6 VLAN from another site rejected; viewer 403, unauthenticated 401.
- [ ] T017 [P] [US1] `tests/ipv6Vlan.test.ts`: VLAN delete preview and delete blocked with `VLAN_NETWORK_SUBNET_CONFLICT`, shipped `{ code, conflicts }` shape, preview and delete agree, blocked delete changes nothing, non-conflicting delete untags; IPv4 payload equals the expectations in unmodified `tests/scopedNetworkRepositories.test.ts`.
- [ ] T018 [P] [US1] `tests/ipv6Frontend.test.ts`: `app/utils/subnetCalculations.ts` returns an explicit not-supported result for an IPv6 prefix; IPv4 results equal those in unmodified `tests/subnetCalculations.test.ts`.
- [ ] T019 [P] [US1] `tests/ipv6I18n.test.ts`: `i18n/locales/en.json` and `de.json` have identical keys under the pilot's IPv6 namespace (parity only; quality is human-reviewed).
- [ ] T020 [P] [US1] `tests/e2e/ipv6-pilot.spec.ts` (new file): admin creates `2001:db8:10::/64`, reload shows it in list and detail; viewer sees it without create/edit controls; en and de render. Browser confirmation only.

### Implementation

- [ ] T021 [P] [US1] (after T008-T010) `server/validators/networkSchemas.ts`: apply `data-model.md` “Network (changed)”: reject non-empty `Network.gateway` or `Network.dns_servers` on IPv6 (`IPV6_NOT_SUPPORTED`); allow `Network.exclude_from_utilization` to be edited, with no effect on IPv6 utilization. Keep the IPv4 `Network.subnet` path unchanged; validate prefixes containing `:` as IPv6 (`IPV6_INVALID_PREFIX`); never accept client `Network.address_family`. Preserve forbidden update keys `Network.subnet`, `Network.site_id`, `Network.vlan_id`, `Network.gateway`, `Network.dns_servers` for T022 to reject on IPv6; `name`, `description` and `is_favorite` stay editable.
- [ ] T022 [US1] `server/repositories/networkRepository.ts` (after T021): create sets `Network.address_family` from the parsed prefix and stores canonical `Network.subnet`; pre-check duplicate on `(Network.site_id, Network.vlan_id, Network.subnet)` and map the trigger via existing `mapNetworkConflict`/`hasConflictToken` to 409 `NETWORK_SUBNET_CONFLICT`; IPv6-only same-site check of `Network.vlan_id` against `Network.site_id` (per T003); on update of an IPv6 network reject the **presence** of `Network.subnet`, `Network.site_id`, `Network.vlan_id`, `Network.gateway` or `Network.dns_servers` with `IPV6_NOT_SUPPORTED` (descriptive edits `name`, `description`, `is_favorite`, `Network.exclude_from_utilization` still succeed); serializers emit `address_family: 6` only for IPv6. Makes T016 pass.
- [ ] T023 [US1] Verify `server/api/networks/{index.post,index.get,[id].get,[id].put}.ts` (`Network.subnet`, `Network.address_family`); change only what `contracts/api.md` requires.
- [ ] T024 [P] [US1] (after T009) `server/repositories/vlanRepository.ts` (preview ~44-68, delete ~190-250): include IPv6 canonical `Network.subnet` in the untag collision check over `Network.site_id` and `Network.vlan_id` (`Network.address_family = 6`); keep `VLAN_NETWORK_SUBNET_CONFLICT` and the blocker shape; edit `server/api/vlans/[id].delete.ts` only if the payload needs it. Makes T017 pass.
- [ ] T025 [US1] Add en/de keys for IPv6 network create/detail to `i18n/locales/en.json` and `i18n/locales/de.json` (shared files, so one task). Makes T019 pass.
- [ ] T026 [P] [US1] `app/utils/subnetCalculations.ts`: IPv6 prefix → not-supported result; IPv4 unchanged. Makes T018 pass.

Pages below: **[P] after T022, T025 are done**; separate files.

- [ ] T027 [P] [US1] `app/pages/sites/[siteId]/subnets/create.vue`: one prefix field for either family (no family selector, no empty-string `USelect` values); gateway/DNS (`Network.gateway`, `Network.dns_servers`) not sent for IPv6; show `error.data?.message` on rejection.
- [ ] T028 [P] [US1] `app/pages/sites/[siteId]/subnets/index.vue`: list IPv6 canonical `Network.subnet` and scope; no utilization or IPv4 math for `Network.address_family` 6 (`Network.exclude_from_utilization` has no effect there).
- [ ] T029 [P] [US1] `app/pages/sites/[siteId]/subnets/[id].vue`: for IPv6 show prefix and scope (`Network.subnet`, `Network.vlan_id`) and the allocation list; skip `ipToLong`/`parseSubnetInfo` paths (~413-512, ~466); hide range, next-free, utilization, calculator, gateway and DNS (`Network.gateway`, `Network.dns_servers`) and `Network.exclude_from_utilization` utilization effects. The existing network edit resends the prefix and scope, so for IPv6 the edit request **omits** `Network.subnet`, `Network.site_id`, `Network.vlan_id`, `Network.gateway`, `Network.dns_servers` and sends only descriptive fields (T022 rejects their presence). Add-address form is US2.
- [ ] T030 [US1] Focused run: T016-T019 and the existing suites touched (`tests/scopedNetworkRepositories.test.ts`, `tests/vlanRepository.test.ts`, `tests/networkRepository.test.ts`, `tests/subnetCalculations.test.ts`); then local verification on a **loopback-only throwaway stand** with throwaway data (`quickstart.md` §5 steps 1-5, heavy gate; no allocation transfer or undo is exercised, those paths are guarded only in US2): create/list/reload in the browser, a viewer session confirming read-only, and a language switch showing the en/de IPv6 labels and messages. Record. Throwaway local demo only, **no release**, not a completed stage.

### Independence example: US1 (not an instruction to run together; one approved task at a time, in ID order)
Independent once prerequisites are done: T016-T020; T021, T024, T026; T027-T029.

---

## Phase 4: User Story 2 - Manually assign an individual IPv6 address (P1)

**Goal / independent test**: `spec.md` US2.

### Tests (write first, must fail)

- [ ] T031 [P] [US2] `tests/ipv6Allocations.test.ts`: US2 scenarios 1-5 and Edge Cases for addresses (first/last, `/128`, overlap), descriptive fields and `status` as IPv4, persistence after DB reopen, 10-way concurrent duplicate → one 201 and one row, viewer 403, FR-016 descriptive `PUT` (`hostname`, `mac_address`, `device_type`, `description`, `status`) on an IPv6 allocation succeeds via the existing route; a `PUT` on an existing allocation covers three rejected cases, each with the allocation row and activity log unchanged: IPv4 current parent + valid IPv6 `IpAllocation.ip_address` only → 400 `ADDRESS_FAMILY_MISMATCH`; IPv4 source + `IpAllocation.network_id` of an IPv6 network → 400 `IPV6_NOT_SUPPORTED` (also when the body carries an IPv6 address too: target IPv6 takes precedence); current IPv6 allocation + `IpAllocation.ip_address` and/or `IpAllocation.network_id` in the body (even unchanged) → 400 `IPV6_NOT_SUPPORTED`; ordinary IPv4 edits including identity fields (IPv4 address, IPv4 network move) still succeed as today; DELETE unchanged, IPv4 parent messages unchanged.
- [ ] T032 [P] [US2] `tests/ipv6Writers.test.ts`: ranges POST on an IPv6 URL parent, and ranges PUT where **either** the URL network or the existing range's parent (`IpRange.network_id`) is IPv6, → `IPV6_NOT_SUPPORTED` with no `IpRange` change; `free-ips` and `utilization` on IPv6 → `IPV6_NOT_SUPPORTED`; **undo** through the direct one-step `server/api/activity/[id]/undo.post.ts` and both preview and confirm in `server/api/activity/mcp/[id]/undo.post.ts` via `server/repositories/activityUndoRepository.ts`: each step refuses when the source network, a snapshot destination (`previous_state` `network_id`, including historical snapshots that have no `address_family`) or any reverse action (undo of create, update/restore snapshot, move) involves an IPv6 network, DB unchanged; `recoverArchivedAllocations` never selects IPv6 networks as candidates (asserted on the candidate query result, not only the report); `jsonToPrisma` never writes IPv6 (FR-017), including a network row with `address_family: 6` whose other values all look IPv4 (explicitly rejected before any write, DB unchanged), while genuine malformed IPv4 rows still migrate unchanged. This task also creates `tests/fixtures/ipv6Markers.ts`, the one shared fixture list of positive (recognized IPv6 text: compressed, expanded, zone-id and embedded-IPv4 spellings; `address_family: 6`) and negative (genuine malformed IPv4 text, `10.0.0.1:80/24`, non-IPv6 colon text) cases that T051 and T053 reuse; no blanket colon inference and no IPv4 rewrite.
- [ ] T033 [P] [US2] Extend `tests/ipv6Frontend.test.ts` (T018; this task is its only editor in US2) with the pure mixed-family address comparator only (IPv4 order equal to current `ipToLong` order; IPv4 before IPv6; IPv6 numeric). Component/browser behavior is owned by T034, not here.
- [ ] T034 [P] [US2] Extend `tests/e2e/ipv6-pilot.spec.ts` (T020; sole US2 editor): both add-address paths — subnet detail (`subnets/[id].vue`) and the site-wide form (`ip-addresses/index.vue`) — create `2001:db8:10::10` that persists after reload; in the site-wide form, **explicitly selecting an IPv6 network is not auto-switched** to another network when an address is typed; descriptive edit of an IPv6 allocation succeeds from both paths without sending address/network; no range/next-free/utilization/calculator control on IPv6; the switch side panel offers no IPv6 network; viewer cannot add.

### Implementation

- [ ] T035 [P] [US2] (after T008) `server/validators/ipAllocationSchemas.ts`: per `data-model.md`, `IpAllocation.ip_address` stays a string, family decided by the parent; `IpAllocation.hostname`, `IpAllocation.mac_address`, `IpAllocation.device_type`, `IpAllocation.description`, `IpAllocation.status` unchanged; `IpAllocation.network_id` change visible to the repository guard.
- [ ] T036 [US2] (FR-016) `server/repositories/ipAllocationRepository.ts` (after T035; move-candidate block already done in T012): explicit manual-intent option (working name `manualIpv6`) required to write to an IPv6 network. IPv6 create in `prisma.$transaction` re-reading the parent (`Network.address_family`, `Network.subnet`): canonicalize `IpAllocation.ip_address`; family check (valid IPv6 into IPv4 network or IPv4 into IPv6 → `ADDRESS_FAMILY_MISMATCH`; all other invalid IPv4 input keeps today's message); membership (`ADDRESS_OUTSIDE_NETWORK`); insert; trigger token → 409 `IP_ALLOCATION_CONFLICT`. Update with the explicit intent accepts descriptive fields only; identity fields are checked in `contracts/api.md` precedence, before any write or activity row: IPv4 source + `IpAllocation.network_id` of an IPv6 network → `IPV6_NOT_SUPPORTED` (wins over an IPv6 address in the same body); IPv4 current parent + valid IPv6 `IpAllocation.ip_address` only → `ADDRESS_FAMILY_MISMATCH`; current IPv6 allocation with `IpAllocation.ip_address`/`IpAllocation.network_id` present → `IPV6_NOT_SUPPORTED`; ordinary IPv4 edits including identity fields stay unchanged; any caller without the intent targeting IPv6 → `IPV6_NOT_SUPPORTED`. Makes T031 pass.
- [ ] T037 [US2] (FR-016) `server/api/networks/[id]/allocations/index.post.ts` (`IpAllocation.ip_address`, `IpAllocation.network_id`) sets the manual intent (201, canonical `ip_address`), and the **existing** `[allocId].put.ts` passes the same explicit intent so IPv6 descriptive edits keep working (no new route, no address/network change); verify the other `allocations/*.ts` routes need no change.

Guards below: **[P] after T008 and T036 are done**; separate files.

- [ ] T038 [P] [US2] `server/repositories/ipRangeRepository.ts` and `server/api/networks/[id]/ranges/{index.post,[rangeId].put}.ts`: a URL network with `Network.address_family = 6` **or**, for PUT, an existing range whose parent `IpRange.network_id` is IPv6 → `IPV6_NOT_SUPPORTED`, no row created or changed (`data-model.md` "IpRange (unchanged)": no IPv6 ranges).
- [ ] T039 [P] [US2] `server/api/networks/[id]/{free-ips,utilization}.get.ts`: `Network.address_family = 6` (`Network.subnet`) → `IPV6_NOT_SUPPORTED`.
- [ ] T040 [P] [US2] `server/repositories/activityUndoRepository.ts`: refuse undo, in **both preview and confirm**, when the source network, the snapshot destination (`previous_state` `IpAllocation.network_id`, incl. historical snapshots with no `address_family`, treated by looking up the destination row) or any reverse action (create, update/restore, move) involves `Network.address_family = 6` (`IpAllocation.ip_address`), before any write.
- [ ] T041 [P] [US2] `server/api/activity/[id]/undo.post.ts` (direct one-step path outside the repository, no preview/confirm split): same refusal on that single step; confirm that both MCP steps (preview and confirm) in `server/api/activity/mcp/[id]/undo.post.ts` reach a guarded path.
- [ ] T042 [P] [US2] `server/utils/recoverArchivedAllocations.ts`: filter the actual candidate-network query to `Network.address_family = 4` **before** any IPv4 subnet math (`IpAllocation.network_id`, `IpAllocation.ip_address`), so IPv6 networks are never candidates; report them in `RecoveryReport` only as the existing skip categories or a new count if needed.
- [ ] T043 [P] [US2] (FR-017) `server/migrations/jsonToPrisma.ts`: legacy rows recognized as IPv6 (shared `looksLikeIpv6` and T032 fixtures) in `Network.subnet`/`IpAllocation.ip_address`, or any network row with `address_family: 6` even if all other values look IPv4, are explicitly rejected before any write; genuine malformed legacy IPv4 text is still migrated unchanged; `Network.address_family` left at default 4.
- [ ] T044 [US2] Add en/de allocation-form keys to `i18n/locales/{en,de}.json`.
- [ ] T045 [US2] Add the mixed-address comparator to `app/utils/subnetCalculations.ts` (after T026); makes T033 pass.

UI below: **[P] after T037, T044, T045 are done**; separate files.

- [ ] T046 [P] [US2] `app/components/network/NetworkAllocationForm.vue` and `app/pages/sites/[siteId]/subnets/[id].vue` (the page owns the request, T029 done): manual `IpAllocation.ip_address` entry for IPv6 networks with the IPv4 descriptive fields and `status`, no next-free for IPv6; an IPv6 descriptive edit **omits** `IpAllocation.ip_address` and `IpAllocation.network_id` from the PUT body (the existing UI resends the address).
- [ ] T047 [P] [US2] `app/components/ip/IpAddressForm.vue`: offer IPv6 networks (`IpAllocation.network_id`) with manual entry only; the `derivedNetwork` watch (~186-188, `findNetworkForIP`) must ignore IPv6 networks for derivation and must **not auto-switch** a network the user explicitly selected; IPv4 flow unchanged.
- [ ] T048 [P] [US2] `app/pages/sites/[siteId]/ip-addresses/index.vue`: use the T045 comparator in the `ip_address` sort (~line 378), show canonical `network_subnet`; keep the existing `error.data?.data ?? error.data` unwrap (~line 555); an IPv6 descriptive edit omits `IpAllocation.ip_address`/`IpAllocation.network_id` from the PUT body.
- [ ] T049 [P] [US2] `app/components/switch/SwitchPortSidePanel.vue` (~683-830): IPv6 networks (`Network.address_family`) not offered/matched; IPv4 unchanged.
- [ ] T050 [US2] Focused run: T031-T033 and the existing suites touched (`tests/ipAllocationRepository.test.ts`, `tests/ipRangeRepository.test.ts`, `tests/freeIps.test.ts`, `tests/activityUndo.test.ts`, `tests/recoverArchivedAllocations.test.ts`, `tests/jsonToPrisma.test.ts`); record. Throwaway loopback demo `quickstart.md` §5 steps 6, 9-10 (browser, viewer, en/de feedback; heavy gate); not a completed stage.

### Independence example: US2 (not an instruction to run together; one approved task at a time, in ID order)
Independent once prerequisites are done: T031-T034; T038-T043; T046-T049.

---

## Phase 5: User Story 4 - IPv4 behavior is unchanged (P1)

**Goal / independent test**: `spec.md` US4. The IPv4 replay against the T001 baseline covering FR-014/FR-015/SC-002 runs **once, on the final state, in T077** (not here); the tests below are the incremental evidence.

### Tests (write first, must fail)

- [ ] T051 [P] [US4] `tests/ipv6Backup.test.ts` per `data-model.md` "Backup envelope": no IPv6 → `sqlite-v1` with no `Network.address_family` in rows (both `/api/backup/export` and `/api/data/export`; the latter stays the **inventory** export, `kind: 'data'`, without backup-only tables, and is not turned into a full backup); any IPv6 → `sqlite-v2` with `address_family` 4/6, schema and tables from the same snapshot; restore accepts `sqlite-v1` (all family 4) and schema-less payloads exactly as today and a **correct** `sqlite-v2` with valid IPv6 data (round-trip restores); using the shared `tests/fixtures/ipv6Markers.ts` (FR-017) and the `data-model.md` "Protect before wipe" table, only incompatible envelopes are rejected **before** the existing wipe with the existing restore 400 envelope (no new code): IPv6 text or `address_family: 6` in `sqlite-v1`/schema-less, family `4` on recognized IPv6 text in `sqlite-v2`, a `sqlite-v2` network whose `address_family` is missing or not 4/6, while genuinely malformed legacy IPv4 text (not IPv6 syntax, incl. other colon text) is still restored unchanged with no IPv4 rewrite; a mixed `sqlite-v2` restore only inherits the existing duplicate-IPv4-key limitation (no new IPv4 validation); `sqlite-v2` restore validates `Network.address_family`, `Network.subnet`, `IpAllocation.ip_address` (canonical, inside `IpAllocation.network_id` parent), duplicate keys, `Network.vlan_id`/`Network.site_id`, no `IpRange` on an IPv6 network; each violation → 400, DB unchanged; unknown schema still rejected.
- [ ] T052 [P] [US4] `tests/ipv6EntityExport.test.ts` on `server/api/export/[entity].get.ts` (`?type=` contract, json + csv): IPv4-only output and headers unchanged; with IPv6 present only IPv4 networks and allocations of IPv4 networks, today's keys (no `address_family`), header `X-Export-Omitted-IPv6: networks=<n>,allocations=<m>`; API-token allowlist unchanged.
- [ ] T053 [P] [US4] `tests/ipv6EntityImport.test.ts` (FR-017, reusing `tests/fixtures/ipv6Markers.ts`; genuine malformed IPv4 rows keep today's behavior) through both `server/api/data/import.post.ts` and `server/api/import/[entity].post.ts` (shared `server/utils/entityImport.ts`): IPv6 `networks` rows (including `address_family: 6` with otherwise IPv4-looking values), IPv6 `allocations` rows or rows targeting an IPv6 network, and `ranges` targeting one → 400 `IPV6_NOT_SUPPORTED` in a preflight with nothing written; IPv4-only partial-success results equal the expectations in unmodified `tests/entityImport.test.ts`.

### Implementation

Group below: T054, T055, T056, T059 are **[P] after T051-T053 are written**; they touch different files and none uses another's output (T055 decides the schema itself and does not use the T056 hook).

- [ ] T054 [P] [US4] (FR-017) `server/utils/dataRestore.ts`: `validatePayload` (~333-338) accepts `sqlite-v1`, `sqlite-v2` and `undefined`; `sqlite-v2` runs the `data-model.md` "Backup envelope" validation (`Network.address_family`, `Network.subnet`, `Network.site_id`, `Network.vlan_id`, `IpAllocation.network_id`, `IpAllocation.ip_address`, `IpRange` parent `IpRange.network_id` not IPv6) before the existing atomic `restoreAll`; `sqlite-v1` rows get family 4 without inference; before the wipe apply the `data-model.md` "Protect before wipe" rules via the shared `looksLikeIpv6` recognition (T008): require `address_family` 4 or 6 on every `sqlite-v2` network, reject recognized IPv6 labeled family 4 and any IPv6 value or `address_family` other than 4 in `sqlite-v1`/schema-less payloads, using the existing restore 400 envelope, but restore a correct `sqlite-v2` with valid IPv6, keep restoring genuinely malformed legacy IPv4 text (no colon inference, no rewrite) and add no duplicate-IPv4 validation (existing limitation); update the "Unsupported backup schema" message.
- [ ] T055 [P] [US4] `server/utils/inventoryExport.ts` (`sendInventoryExport`; used by `server/api/backup/export.get.ts` and `server/api/data/export.get.ts`): inside the snapshot callback count `Network.address_family = 6`, choose `sqlite-v1` (strip `address_family` from network rows) or `sqlite-v2` (keep it); metadata, schema and tables come from that one snapshot.
- [ ] T056 [P] [US4] `server/utils/snapshotExport.ts`: add an optional pre-stream hook receiving the snapshot client that may set response headers before `setHeader`/`sendStream`; existing callers unaffected. Used only by T057.
- [ ] T057 [US4] `server/api/export/[entity].get.ts` (after T056): keep `?type=` as is; `networks` returns only `Network.address_family = 4` rows and `allocations` only rows whose `IpAllocation.network_id` parent is IPv4, with today's keys (strip `address_family`); set `X-Export-Omitted-IPv6` via the hook only when something was omitted. Makes T052 pass.
- [ ] T058 [US4] **Verify the resolved decision, no code, no Data Management edit.** `app/pages/data-management.vue` `downloadExport` (~line 375) keeps calling `/api/data/export` with `type`, which stays the existing **inventory** export (`sendInventoryExport(event, 'data')`, not the full backup, which is `/api/backup/export`). Confirm by reading and by T051/T052 that: that wire flow, its IPv4-only bytes and its page UX are unchanged by the pilot; the `X-Export-Omitted-IPv6` header exists only on the real entity endpoint `/api/export/:entity`; no new Data Management warning key exists. Documentation wording is **not** checked here (docs are written in T071/T072); T074 inspects it. Record the result in `verification.md`.
- [ ] T059 [P] [US4] (FR-017) `server/utils/entityImport.ts` (after T053), same `looksLikeIpv6` rule as restore: preflight in `IMPORTERS.networks`, `IMPORTERS.allocations`, `IMPORTERS.ranges` rejecting IPv6 `Network.subnet`, a row with `address_family: 6` even if its other values look IPv4, IPv6 `IpAllocation.ip_address` and rows whose `IpAllocation.network_id`/`IpRange.network_id` parent has `Network.address_family = 6` with `IPV6_NOT_SUPPORTED` before any write; IPv4 per-row partial-success logic untouched. Makes T053 pass.
- [ ] T060 [US4] Focused run: T051-T053 and the existing suites touched (`tests/dataRestore.test.ts`, `tests/snapshotExport.test.ts`, `tests/entityImport.test.ts`); record. The IPv4 replay for FR-014/FR-015 is T077.

### Independence example: US4 (not an instruction to run together; one approved task at a time, in ID order)
Independent once prerequisites are done: T051-T053; T054, T055, T056, T059.

---

## Phase 6: User Story 3 - Invalid IPv6 input is rejected safely (P2)

**Goal / independent test**: `spec.md` US3. Already asserted elsewhere and **not repeated**: invalid-prefix fixtures (T016), duplicates and ranges (T031/T032), code-bearing routes (T016/T031). US3 adds only the deltas below.

### Tests (write first, must fail)

- [ ] T061 [P] [US3] `tests/ipv6Validation.test.ts`: the address-side fixtures of US3 scenarios 2-3 (outside network, IPv4 into IPv6 and IPv6 into IPv4 → `ADDRESS_FAMILY_MISMATCH`, `192.0.2.256` keeps `Invalid IP address`) and, for **every** rejected request in T016/T031/T032 style, no Network/IpAllocation/IpRange row **and no activity-log row** changed (US3 scenario 4, SC-001).
- [ ] T062 [P] [US3] Extend `tests/ipv6I18n.test.ts` (T019): only the codes the pilot forms surface (`IPV6_INVALID_PREFIX`, `IPV6_INVALID_ADDRESS`, `ADDRESS_OUTSIDE_NETWORK`, `ADDRESS_FAMILY_MISMATCH`, `NETWORK_SUBNET_CONFLICT`, `IP_ALLOCATION_CONFLICT`, `IPV6_NOT_SUPPORTED`) resolve to a key present in both locale files.
- [ ] T063 [P] [US3] Extend `tests/e2e/ipv6-pilot.spec.ts`: out-of-prefix and IPv4 addresses in an IPv6 network show distinct localized messages (en, de) and save nothing, in **both** the subnet detail and site-wide paths.

### Implementation

- [ ] T064 [US3] Fix only the gaps T061 exposes in `server/repositories/networkRepository.ts`, `server/repositories/ipAllocationRepository.ts`, `server/validators/networkSchemas.ts`, `server/validators/ipAllocationSchemas.ts` (reject before any write and before any activity entry; fields `Network.subnet`, `IpAllocation.ip_address`, `IpAllocation.network_id`; English `message` + `data.code`). IPv4 messages unchanged.
- [ ] T065 [US3] Add en/de keys only for the codes listed in T062 (no restore, undo, VLAN or other non-form code; VLAN delete keeps its existing UI) to `i18n/locales/{en,de}.json`; messages name the reason.

UI below: **[P] after T065 is done**. No new helper: use the existing inline `error.data?.data ?? error.data` code unwrap already in `ip-addresses/index.vue`, mapping `code` to the T065 key and otherwise keeping the current fallback.

- [ ] T066 [P] [US3] `app/pages/sites/[siteId]/subnets/create.vue`: map `IPV6_INVALID_PREFIX`, `NETWORK_SUBNET_CONFLICT`, `IPV6_NOT_SUPPORTED` (`Network.subnet`, `Network.gateway`, `Network.dns_servers`) in the create request this page owns.
- [ ] T067 [P] [US3] `app/pages/sites/[siteId]/subnets/[id].vue`: the page owns the add/edit request, so it maps address codes (`IpAllocation.ip_address`) and network-edit codes to the T065 keys; `NetworkAllocationForm.vue` only receives the message and gets no mapping of its own.
- [ ] T068 [P] [US3] `app/components/ip/IpAddressForm.vue`: it emits `submit` and performs no request (`ip-addresses/index.vue` owns it, T069); verify and change only how it displays the provided localized message, if needed.
- [ ] T069 [P] [US3] `app/pages/sites/[siteId]/ip-addresses/index.vue` `formError` (~line 560); keep `IP_NETWORK_MOVE_REQUIRED` handling untouched.
- [ ] T070 [US3] Focused run: T061-T062 and only `tests/e2e/ipv6-pilot.spec.ts` (T063), using `pnpm test:e2e tests/e2e/ipv6-pilot.spec.ts` under the mandatory heavy gate. If the runner or gate is unavailable, record the browser test as not run and collect manual evidence for T063 on an already available isolated stand; this does not replace T075. Do not replay existing fixture suites here. Record.

### Independence example: US3 (not an instruction to run together; one approved task at a time, in ID order)
Independent once prerequisites are done: T061-T063; T066-T069.

---

## Phase 7: Polish & final verification

**Purpose**: docs, version, then the single full verification on the final state. The final state is fixed once T074 is done; nothing below may change application code (a fix restarts from T075).

- [ ] T071 [P] (after T070) Update `docs/guide/user-guide.md` and `docs/de/guide/user-guide.md`: IPv6 networks, manual addresses, exclusions, `sqlite-v2` backups, per-entity export omission header on `/api/export/:entity` (a complete copy including IPv6 is `/api/backup/export`), and rollback: an old build must restore a backup/`pre-upgrade` data copy taken **before** the upgrade; it is never pointed at migrated state and cannot restore `sqlite-v2`.
- [ ] T072 [P] (after T070) Update `.ai/MIGRATION_STATUS.md` (new phase entry) and the additive contract deltas (`address_family: 6`, new `data.code` values, `X-Export-Omitted-IPv6`, `sqlite-v2`) in `.ai/API_REFERENCE.md`, `docs/api/reference.md` and `docs/de/api/reference.md`; describe `/api/data/export` as the inventory export (not the full backup), the header only on `/api/export/:entity`, and `/api/backup/export` as the complete copy, plus the rollback rule above.
- [ ] T073 (after T071, T072) `CHANGELOG/en.md` and `CHANGELOG/de.md`: entries under `[Unreleased]`; then bump `package.json` `version` to the **next minor of the value currently in the file** (read it; minor + 1, patch 0; feature = minor) and move the applicable entries under `## [x.y.z] — YYYY-MM-DD` in both files. `package.json` is the only version edit. Merging to `main` triggers `.github/workflows/release-tag.yml`, so no merge or push happens before T075-T079 pass; no commit or tag is created by these tasks.
- [ ] T074 Verify that `data-model.md`, `contracts/api.md`, `quickstart.md` and `spec.md` (FR-003 narrowing) still match the final code (CHECK vs trigger outcome from T009, final messages, header wording, T058 result, 39/43 limits, FR-016/FR-017 wording, and the written docs of T071/T072: `/api/data/export` described as the inventory export, header only on `/api/export/:entity`, `/api/backup/export` as the complete copy, rollback rule); report any drift to the user; update `verification.md` executed-vs-not-run (no unrun check marked green).
- [ ] T075 **Final automated gate, once** (heavy gate): `rtk pnpm lint`, `rtk pnpm typecheck`, full `rtk pnpm test` (all new `tests/ipv6*.test.ts` plus all existing suites unmodified), `rtk pnpm build`, `rtk pnpm test:e2e:selfcheck`, `rtk pnpm test:e2e` (unmodified IPv4 specs plus `tests/e2e/ipv6-pilot.spec.ts`); record.
- [ ] T076 **Runtime gate, once** (heavy gate): dev stand on 3107 with isolated data and `/api/health` `database_ok: true` (`quickstart.md` §2); Compose scratch copy `build --no-cache`, `up`, health on 3108, restart persistence, `down` (`quickstart.md` §4); record.
- [ ] T077 **Final IPv4 and backup replay, once** (covers US4, FR-014, FR-015, SC-002): on the finished build, run only the pilot replay (`quickstart.md` §6) against the retained T001 evidence (no baseline rerun; do not claim evidence T001 lacks), including IPv4 next-free results and the admin-vs-viewer role diff, compared to the T001 results excluding version labels/timestamps; explicitly compare C1 rejection statuses and no-write snapshots, C2 raw JSON import with the same explicit VLAN/network ID remaps, and C3 endpoint-level role outcomes and logical restore equality; start on a scratch clone of the T001 **real SQLite copy** before migration (migration applies, no data change); restore the T001 **`sqlite-v1` backup** into a disposable copy; add IPv6 data including `::/0` and confirm IPv4 entries remain accessible and searchable (`server/api/search.get.ts`, `app/components/layout/AppHeader.vue` verified, not edited); `quickstart.md` §7 steps 1-5 incl. importing a `sqlite-v2` file into the T001 pre-pilot build → "Unsupported backup schema"; rollback check: the old build is started only on the T001 pre-upgrade copy/backup, never on migrated state. Record.
- [ ] T078 Manual acceptance on a disposable stand, once: `quickstart.md` §5 steps 1-13 (browser/operational observations only: persistence across restart, viewer UI, hidden controls, VLAN blocker display, en/de, dashboard; concurrency is proven by Vitest only and is not rerun here); record.
- [ ] T079 Human steps (not automatable): five-admin session (`quickstart.md` §8, SC-003/SC-004; product owner records counts), de/en translation-quality review, user acceptance (optional `/ralph.review specs/001-ipv6-ipam-pilot`).

### Independence example: Polish (not an instruction to run together; one approved task at a time, in ID order)
Independent once prerequisites are done: T071 and T072.

---

## Dependencies & Execution Order

- **Phases run in order**: Setup T001-T004 → Foundational T005-T015 → US1 T016-T030 → US2 T031-T050 → US4 T051-T060 → US3 T061-T070 → Polish T071-T079. Within a phase, `[P]` groups only record which tasks are independent once their listed predecessors are done; they never permit overlapping work. Exactly one individually approved task runs at a time, in ID order.
- Foundational blocks all stories: T008-T010 before any repository/validator task; T011-T014 before the first IPv6 network exists in a run (T022).
- US2 needs T022 and the T012/T013 guards; T045 needs T026; T046-T049 need T044, T045, T037. US4 needs US1 and US2 behavior; T057 needs T056; T059 needs T053. US3 needs US1/US2; T066-T069 need T065.
- **US4 final evidence is T077** (Polish, after US3 so it covers the finished state); T060 is only an incremental check.
- Tests before implementation inside each story: T016-T020 → T021+; T031-T034 → T035+; T051-T053 → T054+; T061-T063 → T064+.
- Shared files serialize: `i18n/locales/{en,de}.json` (T025, T044, T065), `tests/ipv6Frontend.test.ts` (T018 → T033), `tests/ipv6I18n.test.ts` (T019 → T062), `tests/e2e/ipv6-pilot.spec.ts` (T020 → T034 → T063), `app/utils/subnetCalculations.ts` (T026 → T045), `verification.md` (written only by the task that runs the check).
- Constitution: no new dependency or lockfile change; DB writes only in `server/repositories` (documented exceptions guarded, not extended); no new searchable field; en+de for all strings; no empty-string `USelect` value; no auto commit.

## Implementation Strategy

1. Implement exactly one approved task at a time (Stage rule above): Setup and Foundational; stop at T015.
2. US1 → local demo (T030), never released alone.
3. US2, US4, US3 with focused checks only.
4. Polish: docs and version, then the single final gate T075-T079.

**Out of scope (spec)**: IPv6 ranges, automatic assignment, utilization, calculator, gateway/DNS, bulk operations, new IPv6 global search, new roles, CI changes, in-place downgrade of `sqlite-v2`, any unrelated legacy fix (including the `data-management.vue` endpoint question, left to T058).
