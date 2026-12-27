# Implementation Plan: IPv6 IPAM Pilot

**Branch**: `feat/001-ipv6-ipam-pilot` (Spec Kit feature slug `001-ipv6-ipam-pilot`, no `feat/`; based on `main` squash `1a5c98d`) | **Date**: 2026-12-14 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-ipv6-ipam-pilot/spec.md`

**Note**: Planning artifact only. Nothing described here is implemented or executed;
the spec's own scope (no IPv6 application changes in this deliverable) holds until
tasks are approved. Executed checks are recorded only in [verification.md](./verification.md).

## Summary

Add IPv6 networks and manually assigned individual IPv6 addresses next to the
unchanged IPv4 feature. Approach (details in [research.md](./research.md)):
a stored, server-owned `Network.address_family` (`4|6`, default 4) set from the parsed
prefix; allocations derive their family from the parent network; values remain strings,
stored canonical (RFC 5952-style) using a new standard-library `server/utils/ipv6.ts`
(`node:net` + bounded BigInt, `/0`..`/128`, no broadcast semantics). A new additive Prisma
migration adds the column and an IPv6-only scoped-conflict trigger pair (NULL-safe
`vlan_id IS`); the IPv4 migration and legacy duplicates stay untouched. Existing
allocation uniqueness triggers cover canonical IPv6 text; create runs in a
transaction. Every non-manual writer, range, free-ip, utilization, switch auto-sync,
import, undo and recovery path rejects or ignores IPv6, and dashboard IPv4 utilization
excludes it. VLAN delete (preview and actual) guards untag collisions. Backups stay
`sqlite-v1` without IPv6 and become `sqlite-v2` (fully validated, atomic) when IPv6 data
exists, so older builds reject rather than silently lose data; restore, legacy migration and
entity import reject recognizable IPv6 data they cannot represent *before* any wipe. UI reuses the existing
site subnet and allocation pages/forms with en/de strings. Contracts:
[contracts/api.md](./contracts/api.md); data design: [data-model.md](./data-model.md);
runnable checks: [quickstart.md](./quickstart.md).

## Technical Context

**Language/Version**: TypeScript (strict), Node.js as pinned by the repo toolchain, Nuxt 4.x (Nitro server + Vue app)

**Primary Dependencies**: Nuxt UI v4, Nuxt i18n, Zod, Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-better-sqlite3`), `better-sqlite3`. **No new dependencies**: IPv6 logic uses `node:net` and `BigInt`.

**Storage**: SQLite via Prisma at `/app/data` (`db.sqlite`). One new migration in `prisma/migrations/` adding `Network.address_family` and IPv6-only triggers; applied by `prisma migrate deploy` (`docker-entrypoint.sh`). Strings stay strings; no JSON-file storage.

**Testing**: Vitest (`pnpm test`; new `tests/ipv6*.test.ts`), existing IPv4 baselines (`tests/scopedNetworkStorage.test.ts`, `tests/scopedNetworkRepositories.test.ts`, `tests/dataRestore.test.ts`, `tests/ipv4.test.ts`), disposable Playwright e2e (`pnpm test:e2e` via `scripts/e2e.mjs`), Docker Compose per `AGENTS.md`, five-admin manual session.

**Target Platform**: Linux server in Docker (`compose.yaml` / `compose.dev.yaml`); responsive browser UI (desktop/tablet/phone), dark mode default.

**Project Type**: Web application (single Nuxt 4 repo: `app/` UI, `server/` API and repositories, `types/`).

**Performance Goals**: No new targets. Pure in-process 128-bit arithmetic; one extra indexed lookup per IPv6 write; list endpoints unchanged in complexity.

**Constraints**: IPv4 behavior, messages and HTTP object shapes (no `address_family` on IPv4 objects) unchanged for existing IPv4 inputs (FR-014/SC-002), judged by comparing existing IPv4 fixture results; no new roles, CI, services or dependencies; IPv6 ranges, automatic assignment, utilization, calculator, new global search and gateway/DNS excluded; atomic restore; legacy duplicates and malformed legacy IPv4 text never rewritten or inferred; older builds must reject (not mis-store) mixed backups.

**Scale/Scope**: Existing single-instance deployments (hundreds of networks, thousands of allocations); ~5 admin pilot participants. Touches: `server/utils/ipv6.ts` (new), `server/repositories/{networkRepository,ipAllocationRepository,ipRangeRepository,vlanRepository,switchRepository,activityUndoRepository}.ts`, `server/utils/{dataRestore,inventoryExport,entityImport,recoverArchivedAllocations}.ts`, `server/migrations/jsonToPrisma.ts`, `server/api/activity/[id]/undo.post.ts`, `server/api/dashboard/stats.get.ts`, `server/api/networks/[id]/{free-ips,utilization}.get.ts`, `server/validators/{networkSchemas,ipAllocationSchemas}.ts`, `types/`, `prisma/`, `app/pages/sites/[siteId]/subnets/{create,index,[id]}.vue`, `NetworkAllocationForm`, site-wide allocation pages/form, `i18n` en/de, docs and changelog.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-checked after Phase 1 design.* Source: `.specify/memory/constitution.md` (v1.0.0), subordinate to `AGENTS.md` and `.ai/`.

| # | Principle | Pre-research gate | Post-design gate |
|---|-----------|-------------------|------------------|
| I | Clean start, understood code | PASS: `.ai/*` and `.ai/specs/*` named in `AGENTS.md` and relevant code (networks, allocations, restore, vlan, ipv4 utils, migration) read before planning; no prototype reuse | PASS: no legacy patching; the IPv4 migration and `ipv4.ts` stay unchanged; new IPv6 code lives in a new module |
| II | Fixed stack | PASS: Nuxt/TS/Nuxt UI/Prisma/SQLite/pnpm only | PASS: zero new dependencies (`node:net` + BigInt), lockfile unchanged |
| III | Layered architecture | PASS: plan routes persistence through repositories | PASS: DB writes only in `server/repositories` (documented exceptions only: backup/restore, import, undo, recovery paths which are *guarded*, not extended); types in `types/`, Zod in `server/validators`, UI in `app/`; schema change via a new Prisma migration. Searchable-field rule: **no new searchable field** (no new IPv6 search per spec); existing search of `subnet`/`ip_address` strings works on canonical text, so `search.get.ts`/`AppHeader.vue` are verified, not changed |
| IV | English code, i18n UI | PASS: planned en+de keys | PASS: all new strings in en and de; no custom shell; no empty-string `USelect` values (address family is not user-selectable) |
| V | Verified before done | PASS: verification matrix with owners below | PASS: `verification.md` separates run from planned; unrun checks never marked green |
| VI | Minimal scope | PASS: only spec'd pilot | PASS: excluded list enforced by API guards and tests; no CI/runner/plugin added. Complexity Tracking: none |

Delivery constraints: branch `feat/001-ipv6-ipam-pilot` matches `specs/001-ipv6-ipam-pilot/`; no auto commit/push; `package.json` minor bump (feature) on implementation, changelog `[Unreleased]` en+de, user guides en+de and `.ai/MIGRATION_STATUS.md` phase entry are part of the implementation PR; no secrets in logs or commits.

No gate is open or unfilled.

## Verification Matrix (owners and non-duplicative evidence)

| Requirement | Evidence (primary, one owner each) | Owner | Limitation |
|-------------|------------------------------------|-------|-----------|
| FR-003/004/006/007/008 parsing, canonical form, membership, family | Vitest `tests/ipv6.test.ts` (table-driven fixtures) | implementer | pure logic only; no HTTP/DB |
| FR-005 manual assignment of an individual address with the same descriptive fields | Vitest repository/route test (create, canonical readback, descriptive fields, persistence across DB reopen) + quickstart §5 steps 1/6 (browser/operational observation incl. restart); e2e create-and-find flow is UI confirmation only | implementer | individual-address creation only; no ranges/auto assignment |
| SC-001 all IPv6 creation/assignment/validation fixtures give the specified result and rejected ops change nothing | Fixture table in `tests/ipv6*.test.ts` mirroring every spec.md US1-US3 and Edge Case fixture (incl. length boundaries 39/40, 43/44), each asserting before/after DB equality; quickstart §5 does **not** replay rejected, concurrent or duplicate fixtures, only browser/operational observations | implementer; reviewer cross-checks the fixture list against spec.md | claims only the listed fixtures |
| FR-001/002/009/010 persistence, scoping, duplicates, triggers, NULL-safe VLAN, `::/0`, `/128`, legacy duplicates untouched, IPv4 trigger unaffected | Vitest on real SQLite migrations (pattern of `scopedNetworkStorage.test.ts`) | implementer | SQLite triggers only; not UI |
| Concurrency (one winner) | Vitest repository race (transaction + trigger) | implementer | in-process, single DB connection model; not multi-process |
| FR-011 admin/viewer | Vitest route/auth tests + e2e viewer scenario | implementer; e2e re-confirms UI only | |
| FR-012/SC-006 translations | Vitest key-parity check (en vs de) + e2e render | implementer | automated parity does not judge translation quality; human review |
| FR-013/SC-005 no ranges/auto-assign for IPv6 | Vitest (API 400s, no rows; writer guards); e2e (controls absent) | implementer | |
| FR-014/015, SC-002 IPv4 unchanged; SC-005 zero new roles | Existing baselines untouched + unmodified e2e IPv4 specs + side-by-side pre-pilot comparison incl. IPv4 next-free (`free-ips`) and role-list comparison (quickstart §6) | implementer runs; reviewer inspects diff | pre-pilot build/data fixture required (spec dependency) |
| Per-entity export/import contract on `GET /api/export/:entity` (IPv4-only, `X-Export-Omitted-IPv6` header, docs pointing to `/api/backup/export`, import rejection); `/api/data/export` and Data Management UI preserved, no warning | Vitest on export/import handlers + quickstart §7.5 | implementer | header wording only; no UI warning exists to test |
| FR-016/FR-017 existing-route edits, forbidden fields not stripped, undo guard (direct one-step; MCP preview and confirm via the guarded repository), recovery IPv4 candidates, range PUT URL+actual-parent guard, protect-before-wipe incl. mislabeled family and legacy malformed IPv4 preserved | Vitest repository/route/restore tests with the shared positive-marker fixtures (restore, `jsonToPrisma`, entity import) | implementer | logic only |
| UI error localization by request owner (subnet page and site-wide form, explicit IPv6 network kept on mismatch) | Vitest key parity + e2e of both paths | implementer | browser confirmation only |
| Backup/restore `sqlite-v1`/`v2`, atomicity, protect-before-wipe, mixed round-trip (conditional on existing IPv4 uniqueness restore constraints), old-build rejection, rollback via pre-upgrade copy | Vitest `dataRestore` extensions; quickstart §7 manual on disposable copy | implementer | old-build rejection exercised by a real pre-pilot build only in §7.4; mixed round-trip claims nothing for legacy IPv4 duplicates that fail restore today |
| Build, dev, Docker, health, migration on start | `pnpm build`, `pnpm dev`, and `build --no-cache` + `up` of a scratch copy of `compose.dev.yaml` (`AGENTS.md`; quickstart §4) | implementer after the `openchamber-heavy` wait + ticket | gate is external; scratch copy avoids the fixed `ezswm-dev` name/port/data, so it proves the Dockerfile/entrypoint, not the stock compose file's own settings |
| SC-003/SC-004 usability | Five-admin session, task card (quickstart §8) | product owner | human, not automatable; sample of 5 |
| Final acceptance | Human acceptance and optional `/ralph.review specs/001-ipv6-ipam-pilot` | user | review is not acceptance |

Rule: each requirement has one primary proof; e2e/manual do not re-assert logic already
planned for Vitest proof (they cover browser, i18n and integration only). Nothing is claimed
until recorded in `verification.md`.

## Project Structure

### Documentation (this feature)

```text
specs/001-ipv6-ipam-pilot/
├── spec.md              # Feature specification (approved input)
├── plan.md              # This file (/speckit.plan output)
├── research.md          # Phase 0: decisions, rationale, alternatives
├── data-model.md        # Phase 1: schema, invariants, errors, backup envelope
├── quickstart.md        # Phase 1: runnable verification (post-implementation)
├── verification.md      # Executed vs planned checks (evidence log)
├── contracts/
│   └── api.md           # Phase 1: HTTP contract deltas
├── checklists/
│   └── requirements.md  # Spec quality checklist
└── tasks.md             # Phase 2 task list (separate artifact; approval per task)
```

### Source Code (repository root)

```text
prisma/
├── schema.prisma                         # + Network.address_family
└── migrations/<ts>_ipv6_networks/        # column + IPv6-only conflict triggers (new)
server/
├── utils/{ipv6.ts (new), dataRestore.ts, inventoryExport.ts, entityImport.ts, recoverArchivedAllocations.ts}
├── repositories/{networkRepository,ipAllocationRepository,ipRangeRepository,vlanRepository,switchRepository,activityUndoRepository}.ts
├── migrations/jsonToPrisma.ts            # guard only
├── validators/{networkSchemas,ipAllocationSchemas}.ts
└── api/
    ├── networks/{index.post,index.get,[id].get,[id].put}.ts
    ├── networks/[id]/{allocations/*,ranges/*,free-ips.get,utilization.get}.ts
    ├── activity/[id]/undo.post.ts
    ├── backup/{export.get,import.post}.ts
    └── dashboard/stats.get.ts
types/                                    # network/allocation types + address_family
app/
├── pages/sites/[siteId]/subnets/{index,create,[id]}.vue
├── components/…NetworkAllocationForm*    # + site-wide allocation pages/form
└── i18n locale files (en, de)
tests/
├── ipv6.test.ts, ipv6Networks.test.ts    # new
├── scopedNetworkStorage/…/dataRestore    # existing IPv4 baselines (unchanged)
└── e2e/                                  # IPv6 scenarios added; IPv4 specs unchanged
docs/{guide,de/guide}/user-guide.md, CHANGELOG/{en,de}.md, .ai/MIGRATION_STATUS.md
```

**Structure Decision**: Single Nuxt 4 web application; extend existing layers in place
(repository -> API route -> page) per `.ai/ARCHITECTURE.md`. Only one new source module
(`server/utils/ipv6.ts`) and one new migration; everything else is a guarded extension
of existing files, so IPv4 call sites keep their current code paths.

## Phase Outputs

- Phase 0: [research.md](./research.md) - all clarifications resolved (R1-R11).
- Phase 1: [data-model.md](./data-model.md), [contracts/api.md](./contracts/api.md), [quickstart.md](./quickstart.md).
- Phase 2: [tasks.md](./tasks.md); each task still needs explicit approval, `[P]` labels document disjoint work once prerequisites are met and never authorize or schedule parallel execution; exactly one individually approved task runs at a time, in ID order.

## Checkpoints, approval and early demo

- Checkpoints in plans/tasks are **in-progress markers only**. Mark an individual task
  complete once its own checks pass and its evidence is recorded: for a designated
  test-writing task, the expected red run completes the task and the green run stays
  pending the appropriate implementation/checkpoint task. That does not complete
  the stage: its `AGENTS.md` gates (dev/build, Compose build/up, stability, i18n, SQLite
  health and migration status) must still pass and be recorded in `verification.md`.
- Each approved implementation task needs explicit user approval; there is no implicit
  "implement" from approving the plan or tasks.
- Early demo (if requested) runs on loopback only, on a disposable DB under `/tmp/opencode`,
  and covers create/list/assign only. Transfer (moving allocations between networks) and
  activity undo are not demonstrated and not offered for IPv6.

## Risks and Notes for Tasks

- **Writers and IPv4 math callers**: every function that loops over networks and calls
  `parseSubnet`/`isIPInSubnet`/`ipToLong` must be listed and guarded by family
  (`ipv4.ts` coerces bogus values rather than failing). Task list must enumerate them by grep.
- **`data.code` for UI localization**: reuse the existing pattern `error.data?.data ?? error.data` (`app/pages/sites/[siteId]/ip-addresses/index.vue`); the component that issues the request localizes it.
- **SQLite `ADD COLUMN ... CHECK`** support to confirm in the migration task.
- **Entity export** is decided: IPv4-only contract on the real `GET /api/export/:entity` (existing query/format); IPv6 omitted visibly via `X-Export-Omitted-IPv6` header and docs; users are directed to `GET /api/backup/export` (`sqlite-v2`); entity import rejects IPv6. `GET /api/data/export` is an inventory JSON (not a full backup, not per-entity; `server/utils/inventoryExport.ts:28–46`): Data Management UI/wire preserved, no localized warning. Header wording is a task detail.
- **Protect before wipe** (F2): restore, legacy JSON migration and entity import share one recognition rule and fixtures (`tests/fixtures/ipv6Markers.ts`). Restore validates the family markers and IPv6 invariants in `data-model.md` before any write. For example, it rejects a `sqlite-v2` network labeled family 4 whose `subnet` is recognized as IPv6, a missing/invalid `address_family` in `sqlite-v2`, and IPv6 values or `address_family` other than 4 in `sqlite-v1`/schema-less. These validation failures use the existing restore 400 envelope. A valid `sqlite-v2` restores. Valid IPv4 CIDRs keep the shipped restore canonicalization; genuine malformed legacy IPv4 text is untouched (no colon inference, no rewrite). Rollback uses the pre-upgrade copy on the old build, never an old build on an upgraded DB.
- **Old-build rejection** of `sqlite-v2` is verified in code (`dataRestore.ts` schema
  check) but must still be demonstrated in quickstart §7.4 with a real pre-pilot build.
- **`openchamber-heavy` gate** is an environment rule: wait, claim a ticket before any build/test suite/stand, release after. See `verification.md` for baseline runs and provenance limits.

## Complexity Tracking

No Constitution Check violations; nothing to justify.
