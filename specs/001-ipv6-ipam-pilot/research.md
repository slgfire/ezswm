# Research: IPv6 IPAM Pilot

**Feature**: `specs/001-ipv6-ipam-pilot/spec.md` | **Branch**: `feat/001-ipv6-ipam-pilot` | **Date**: 2026-12-14

Planning-only document. Every item is a decision for the future implementation;
nothing here has been implemented or executed. No `NEEDS CLARIFICATION` remains.
Code facts below were read in the repository at planning time (paths cited).

## R1. How a network records its address family

- **Decision**: Add a stored, server-owned column `Network.address_family` (`4` or `6`,
  `NOT NULL DEFAULT 4`). Clients never send it; the server sets it from the parsed
  `subnet` on create. An allocation derives its family from its parent network;
  it has no column of its own.
- **Rationale**: HTTP network objects omit the field for IPv4, preserving existing IPv4
  JSON shapes. Existing rows (including legacy malformed IPv4 text that
  `server/utils/ipv4.ts` or the migration `20261024120000_scoped_network_uniqueness`
  tolerate) keep working with `DEFAULT 4` and no data rewrite. Branching on a stored
  column is cheaper and safer than re-parsing text on every read, and it lets DB
  triggers and queries (`WHERE address_family = 4`) isolate IPv4 math.
- **Alternatives rejected**:
  - Infer family from `subnet` text at read time: historical rows may be malformed
    IPv4 (the existing migration explicitly yields NULL keys for unparseable
    subnets), so inference could misclassify legacy data. Never infer historical text.
  - Client-supplied family field: lets clients contradict the prefix; extra
    validation surface.
  - Separate `Ipv6Network` table: duplicates repositories, UI, restore and undo paths.

## R2. IPv6 parsing, canonicalization, membership

- **Decision**: New `server/utils/ipv6.ts`, standard library only: `node:net`
  `isIPv6()` for syntax, then a bounded `BigInt` (128-bit) parse and an RFC 5952-style
  formatter (lowercase hex, no leading zeros, longest zero run of two or more groups
  compressed to `::`, first run on ties). Prefix `0..128`; host bits cleared for
  networks (`2001:db8:10::5/64` is stored `2001:db8:10::/64`); addresses stored
  canonical. Membership = `(addr XOR net) >> (128 - len) == 0n` (len 0 accepts all).
  `/0` and `/128` accepted. No network/broadcast semantics: first and last address of
  a prefix are assignable. Rejected: zone ids (`%`), embedded IPv4 (`.`), brackets,
  ports, whitespace-only, empty, length over a strict cap (address at most 39 ASCII chars; CIDR at most 43 = 39 + `/` + 3 decimal digits; boundary tests 39/40 and 43/44), prefix lengths that are non-decimal, signed, or have a leading zero (other than `0`), or are outside 0..128. `node:net.isIPv6` accepts
  zone ids and embedded IPv4, so those are pre-rejected by character check before it.
- **Rationale**: Matches the stack rule (no new dependency, pinned versions, 1-week
  release-age protection) and the spec edge cases. BigInt avoids the 32-bit overflow
  pitfalls of `ipToLong` (`<<` on int32, `>>> 0`).
- **Alternatives rejected**: `ipaddr.js` / `ip-address` / `netmask` packages
  (new dependency for ~80 lines); reusing `server/utils/ipv4.ts` math (32-bit only and
  it coerces bogus values with `Number`/bit ops instead of rejecting them).

## R3. Network duplicate detection (site + VLAN scope)

- **Decision**: IPv6 networks are unique per `(site_id, vlan_id or NULL, canonical subnet)`.
  Layered like IPv4: (a) repository pre-check, (b) DB write guard via a **new
  IPv6-only** trigger pair (insert; update of `subnet, site_id, vlan_id,
  address_family`) in a new Prisma migration. The trigger compares the canonical
  `subnet` text of other rows where `address_family = 6` and uses `n.vlan_id IS
  NEW.vlan_id` (NULL-safe). Aborts with the existing token `NETWORK_SUBNET_CONFLICT`
  so `mapNetworkConflict` / `hasConflictToken` in
  `server/repositories/networkRepository.ts` keep working. The existing IPv4
  migration and its triggers are not edited; legacy IPv4 duplicates stay untouched.
  Overlapping distinct prefixes (`/64` and `/65`) are allowed.
- **Rationale**: IPv6 canonical text is already the unique key, so the trigger is a
  trivial string compare, unlike the IPv4 integer-key SQL. A new migration is
  mandatory (`AGENTS.md`: schema changes need a migration) and editing an applied
  migration is forbidden. The IPv4 trigger also fires on an IPv6 row but its
  parser yields NULL for IPv6 text, so it never conflicts; planned test proof.
- **Alternatives rejected**: UNIQUE index (breaks legacy duplicates and NULL vlan
  semantics: SQLite treats NULLs as distinct); app-only check (race); extending the
  IPv4 trigger SQL (rewriting an applied migration and risking IPv4 behavior).

## R4. Allocation uniqueness and concurrency

- **Decision**: Reuse the existing `IpAllocation_unique_ip_*` triggers (equality on
  `(network_id, ip_address)`); correct for IPv6 because the stored text is canonical.
  The repository create path for IPv6 runs inside `prisma.$transaction`: re-read the
  network (family, subnet), validate family match and membership, then insert; the
  trigger token `IP_ALLOCATION_CONFLICT` maps to HTTP 409 so concurrent duplicate
  submissions leave exactly one row.
- **Rationale**: Closes the check-then-write race named in the spec edge cases without a
  new index or trigger. The membership check and the write see one network row.
- **Alternatives rejected**: no transaction (parent could change between check and
  write); new composite unique index (legacy duplicates).

## R5. Explicit manual-write intent

- **Decision**: Writing to an IPv6 network requires an explicit flag on the repository
  call (working name `{ manualIpv6: true }`), set only by the manual
  `POST /api/networks/:id/allocations` route and the existing allocation `PUT` route for
  descriptive fields of an existing IPv6 allocation (address and parent changes forbidden in
  both directions; clients omit unchanged identity fields). Every other writer rejects IPv6 targets with a clear error: switch
  management auto-sync (`switchRepository`), activity undo
  (`activityUndoRepository`, `server/api/activity/[id]/undo.post.ts`; explicit inverse
  guard on source and snapshot/destination; the direct route is one-step, MCP preview and confirm both reach the guarded repository),
  `server/utils/recoverArchivedAllocations.ts` (IPv4 filter on the actual candidates), `server/utils/entityImport.ts`,
  `server/migrations/jsonToPrisma.ts`, range create/PUT (`ipRangeRepository`; PUT guards the URL's network and the range's actual parent, IPv4 kept) and free-ip lookup. Switch management matching only considers `address_family = 4`.
- **Rationale**: Prevents accidental IPv4 math or automatic assignment against IPv6
  networks from any of the many writers, and makes the "no ranges / no automatic
  assignment" pilot boundary enforceable by tests rather than by UI hiding alone.
- **Alternatives rejected**: only hiding UI controls (API still reachable);
  generic IPv6 support everywhere (out of scope, high regression risk).

## R6. IPv4 isolation

- **Decision**: IPv4 code paths keep calling `server/utils/ipv4.ts` unchanged but only
  for `address_family = 4` rows. Every caller that iterates networks and calls
  `parseSubnet` / `isIPInSubnet` / `ipToLong` gets a family filter or guard. A
  `/0` IPv6 network must not change IPv4 switch-IP matching or uniqueness
  (`ipv4.ts` coerces non-numeric octets silently, so an IPv6 string would otherwise
  yield garbage numbers rather than an error). Dashboard
  (`server/api/dashboard/stats.get.ts`) excludes IPv6 networks from IPv4 utilization
  only; inventory counts include them. `free-ips.get.ts` and `utilization.get.ts`
  reject IPv6 networks (400, "not available for IPv6 networks in this pilot").
- **Rationale**: SC-002/FR-014 make IPv4 identity release-blocking.
- **Alternatives rejected**: fixing `ipv4.ts` coercion globally (changes IPv4 behavior
  and messages, out of scope).

## R7. Gateway, DNS and other IPv4-shaped fields

- **Decision**: No new gateway/DNS fields or workflows. The existing optional
  `gateway`/`dns_servers` request fields are rejected with 400 when the network is
  IPv6 (existing validator compares with IPv4 `isIPInSubnet`). `exclude_from_utilization`
  is accepted and harmless. Same-site VLAN validation is new and
  IPv6-only (VLAN must belong to the site); IPv4 does not enforce VLAN ownership today
  and stays unchanged.
- **Rationale**: Spec Assumptions exclude gateway/DNS.
- **Alternatives rejected**: silently ignoring them (data appears saved but is not).

## R8. Editing and deleting IPv6 records

- **Decision**: Spec excludes new IPv6 edit/delete workflows. `PUT /api/networks/:id`
  on an IPv6 network accepts only `name`, `description`, `is_favorite`,
  `exclude_from_utilization`; `subnet`, `site_id`, `vlan_id`, `gateway`, `dns_servers`
  present in the body return 400 (not silently stripped). `PUT` allocation on IPv6:
  `ip_address`/`network_id` present return 400, and an IPv4 allocation cannot be moved to
  an IPv6 address or network; descriptive fields remain editable (explicit manual intent). Existing delete endpoints
  keep working (cascade) with no IPv6-specific UI beyond what lists already offer.
  **VLAN delete** (FK `SET NULL`, i.e. untag) can create an untagged duplicate of an
  IPv6 prefix; extend the guard in `server/repositories/vlanRepository.ts` (impact
  preview at ~line 44-68 and the actual delete at ~190-250) to include IPv6 canonical
  strings so preview and the real delete agree and blocked deletes change nothing; the existing `VLAN_NETWORK_SUBNET_CONFLICT` code and `conflicts` blocker list are reused (no new VLAN code). The same-site VLAN check is new and applies to IPv6 network create only among CRUD operations (IPv6 VLAN/site edits are forbidden; VLAN delete is guarded separately); restore validates IPv6 network ownership only; IPv4 is unchanged.
  The IPv6 DB trigger is the backstop (an FK SET NULL is an UPDATE of `vlan_id`).
- **Rationale**: Minimal scope with data integrity kept; avoids a surprise raw DB
  abort on VLAN delete.
- **Alternatives rejected**: full IPv6 edit workflow (out of scope); leaving VLAN
  delete to the trigger alone (opaque error, preview inconsistent).

## R9. Backup, restore, export/import

- **Decision**: Full backup currently emits `schema: 'sqlite-v1'`
  (`server/utils/inventoryExport.ts:43`) and `validatePayload` in
  `server/utils/dataRestore.ts:333-338` rejects any other schema string (verified in
  code), so older builds refuse a new schema value. Therefore:
  1. A snapshot containing **no** IPv6 network is exported exactly as today
     (`sqlite-v1`, no `address_family` field).
  2. A snapshot containing any IPv6 network is exported with `schema: 'sqlite-v2'`
     and `address_family` on network rows, built from the **same** read snapshot
     (single transaction) as the rest of the payload. Allocations carry no family.
  3. Restore accepts `sqlite-v1` (all rows family 4, no inference) and `sqlite-v2`.
     Before the atomic restore transaction it validates all IPv6 invariants:
     family in {4,6}; v6 subnet canonical and host-bits-clear; v6 allocation canonical
     and inside parent; unique (site, vlan, subnet) and (network, ip); for IPv6
     networks only, VLAN belongs to site (IPv4 rows are not checked). Any failure aborts with a clear message and no DB change
     (restore stays atomic in `restoreAll`).
  4. No in-place downgrade promise: a `sqlite-v2` file cannot be restored by an older
     build (it is rejected, not silently stripped). Rollback = restore the pre-upgrade
     copy (DB file / `sqlite-v1` backup taken before upgrading) while running the old build;
     never point an old build at an already upgraded database.
  5. **Protect before wipe**: before restore deletes anything it validates the envelope
     (`data-model.md` "Protect before wipe"): every `sqlite-v2` network needs `address_family`
     4 or 6, and valid IPv6 data in a correct `sqlite-v2` is restored; recognized IPv6 text
     (`looksLikeIpv6`: part before `/` passes `isIPv6`) labeled family 4, or any IPv6 value in
     `sqlite-v1`/schema-less data (which cannot express IPv6 and would be stored as family 4),
     is rejected with the existing restore 400 envelope (no new code). Genuine historic
     malformed IPv4 text is preserved: no blanket colon inference, no rewrite. The legacy
     JSON migration (`jsonToPrisma.ts`) and entity import use the same rule and shared
     fixtures. A mixed round-trip passes only if the IPv4 part meets the existing IPv4
     uniqueness restore constraints.
  Per-entity CSV/JSON export/import (`server/api/export/[entity].get.ts`,
  `entityImport.ts`) decision: keep the IPv4-only contract. Entity export of
  `networks`/`allocations` returns IPv4 records only with today's keys (no
  `address_family`); when IPv6 records exist they are omitted visibly: a new
  `X-Export-Omitted-IPv6` response header on the real `GET /api/export/:entity` (existing
  query/formats) plus documentation directing users to `GET /api/backup/export` (`sqlite-v2`).
  IPv4-only exports are unchanged. `GET /api/data/export` is an inventory JSON, neither a
  full backup nor per-entity (`server/utils/inventoryExport.ts:28–46`): the Data Management
  UI/wire is preserved and gets no localized warning (decision F3). It and
  `GET /api/backup/export` share the inventory snapshot (`sendInventoryExport`) and follow
  the v1/v2 rule. Entity import rejects IPv6 rows
  explicitly (400, no writes).
  `jsonToPrisma.ts` (legacy one-shot) stays IPv4-only.
- **Rationale**: Never silently lose IPv6 on backup; never break the old-build
  restore of IPv4-only data; reject instead of corrupt.
- **Alternatives rejected**: always `sqlite-v2` (needlessly breaks IPv4-only
  round-trips with older builds); keep `sqlite-v1` and add an optional field (old
  builds would accept and mis-store IPv6 rows as IPv4 with `DEFAULT 4`).
  Whether an old build also ignores unknown columns is not needed, since the schema
  string check rejects first (verified in code).

## R10. UI scope

- **Decision**: UI error text is localized by the component that issued the request (subnet pages and the site-wide allocation form each map `data.code` to en/de); on the site-wide form an explicitly selected IPv6 network is kept on a family mismatch and the mismatch message is shown; both paths are planned proof targets. Reuse `app/pages/sites/[siteId]/subnets/{index,create,[id]}.vue`,
  `NetworkAllocationForm` and the site-wide allocation pages/form. Create form accepts
  either family; detail page for IPv6 shows prefix, scope, allocation list and the
  add-address form, and hides range, next-free, utilization and calculator controls.
  No new global search, no IPv6 utilization. i18n keys added to `en` and `de`.
- **Rationale**: FR-013, FR-012, SC-005, SC-006.
- **Alternatives rejected**: new IPv6 pages (duplicate shell).

## R11. Verification strategy and environment

- **Decision**: Layered, non-duplicating evidence (see `plan.md` Verification
  Matrix): Vitest for pure/repository/migration/restore logic, existing baseline tests
  (`tests/scopedNetworkStorage.test.ts`, `tests/scopedNetworkRepositories.test.ts`,
  `tests/dataRestore.test.ts`) as IPv4 regression, `scripts/e2e.mjs` on disposable DBs
  and loopback ports (it refuses ports 3000/3101/3114/50675/50676 and uses `/tmp/opencode`),
  Compose per `AGENTS.md`, and a five-admin manual session for SC-003/SC-004.
  Heavy commands (`pnpm build`, `pnpm test:e2e`, Compose build) require the `openchamber-heavy` wait and ticket first; this is an environment rule outside the repository
  (no in-repo document defines it) and is owned by the executing session. All
  runs use isolated data paths (`NUXT_DATA_DIR`/`DATABASE_URL` under `/tmp/opencode`),
  never port 3000 or the user's `./data`.
- **Rationale**: Constitution V (evidence, no unrun green).
- **Alternatives rejected**: adding CI (Constitution VI forbids).

## Open items

None blocking. Remaining choices are task-level details (final error message
strings, header/warning wording). Entity export handling is decided (R9).
