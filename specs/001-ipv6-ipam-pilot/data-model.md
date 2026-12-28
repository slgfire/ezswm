# Data Model: IPv6 IPAM Pilot

Implemented (T008-T070) for version 0.50.0. Decisions and alternatives: `research.md`.

## Network (changed)

| Field | Type | Notes |
|-------|------|-------|
| `address_family` | `INTEGER NOT NULL DEFAULT 4`, values `4` or `6` | **New.** Server-owned; set from the parsed `subnet` on create; never accepted from clients; never inferred for existing rows (all existing rows are `4`). In HTTP network objects it is emitted only for IPv6 (`6`); IPv4 objects omit it. |
| `subnet` | `TEXT` | IPv4: unchanged. IPv6: canonical `<addr>/<len>` (RFC 5952-style, lowercase, host bits cleared). |
| `site_id`, `vlan_id` | unchanged | `vlan_id` NULL = untagged scope. For IPv6 creates the VLAN must belong to the same site (enforced on IPv6 only; IPv4 create/update behavior is unchanged). |
| `gateway`, `dns_servers` | unchanged columns | Not used by IPv6: non-empty values on an IPv6 network are rejected. |
| other fields | unchanged | `exclude_from_utilization` has no effect on IPv6 (it has no utilization). |

Migration (new, additive; the name sorts after `20261024120000_scoped_network_uniqueness`
which is not edited):

1. `ALTER TABLE "Network" ADD COLUMN "address_family" INTEGER NOT NULL DEFAULT 4`
   with `CHECK (address_family IN (4, 6))`; SQLite accepts it on ADD COLUMN (verified in T009).
2. Update `prisma/schema.prisma` (`address_family Int @default(4)`).
3. Triggers (IPv6 only), same abort token as IPv4:
   - `Network_v6_subnet_conflict_insert` BEFORE INSERT WHEN `NEW.address_family = 6`:
     `RAISE(ABORT, 'NETWORK_SUBNET_CONFLICT')` if a row `n` exists with
     `n.id <> NEW.id AND n.address_family = 6 AND n.site_id = NEW.site_id AND
     n.vlan_id IS NEW.vlan_id AND n.subnet = NEW.subnet`.
   - `Network_v6_subnet_conflict_update` BEFORE UPDATE OF
     `subnet, site_id, vlan_id, address_family` WHEN `NEW.address_family = 6` and
     one of those key values actually changed (so unrelated updates keep working):
     same predicate. The FK `SET NULL` on VLAN delete is such an update and is guarded.
4. No change to existing IPv4 triggers or legacy rows; no data scan, no
   backfill beyond the column default.

Invariants (IPv6 rows): `subnet` parses as IPv6 CIDR (at most 43 ASCII characters: 39-char address, `/`, up to 3 decimal digits; no leading zero in the length except `0`), equals its own canonical form,
prefix length 0..128, unique per `(site_id, vlan_id IS-equal, subnet)`.
Overlapping distinct prefixes are allowed. IPv4 rows: no new invariants.

## IpAllocation (unchanged schema)

| Field | Notes |
|-------|-------|
| `ip_address` | IPv6: canonical lowercase compressed text. Written only through repository code that parses and canonicalizes; clients' notation is normalized before write. |
| `network_id` | Parent. Family = `Network.address_family`. |
| other fields | Same descriptive fields as IPv4 (`hostname`, `mac_address`, `device_type`, `description`, `status`). |

Input limits: an address is at most 39 ASCII characters; boundary fixtures (39 accepted, 40 rejected; CIDR 43 accepted, 44 rejected, `/064` rejected) are tested.

Rules: unique per `(network_id, ip_address)` (existing trigger, correct on canonical
text); address family must equal parent family; address must be inside the parent
prefix (`/0` accepts any; `/128` accepts exactly the prefix address); first and last
address of a prefix are valid (no network/broadcast semantics for IPv6).
Create runs in a transaction that re-reads the parent network. Writes require
explicit manual intent (see `research.md` R5).

## IpRange (unchanged)

`IpRange.network_id` is the foreign key to the parent `Network` row the range belongs to (cascade delete). No IPv6 rows may exist, i.e. no range may have `network_id` of a network with `address_family = 6`. Creation against a network with `address_family = 6` is
rejected (400). The restore validator rejects `sqlite-v2` ranges whose `network_id` references an IPv6 network. Range `PUT` guards both the parent network resolved from the URL (`/api/networks/:id/ranges/:rangeId`) and the existing range's actual parent (`IpRange.network_id`); IPv4 range behavior is unchanged.

## Validation outcomes (stable error codes)

Errors are `createError` responses with `statusMessage`/`message` in English and a
machine-readable `data.code` used by the UI to show the localized (en/de) message.

| Code | HTTP | When |
|------|------|------|
| `IPV6_INVALID_PREFIX` | 400 | malformed input dispatched to the IPv6 prefix parser: invalid length, zone ID, embedded IPv4, brackets/ports, whitespace in IPv6 CIDR input, or over-long IPv6 CIDR. The pure parser also rejects empty or whitespace-only input; colonless API input keeps the existing IPv4 path. |
| `IPV6_INVALID_ADDRESS` | 400 | malformed address sent to an IPv6 parent (the parent network decides the family, not the input); the pure parser also rejects empty input. An IPv4 parent never returns this code: a recognized valid IPv6 address sent to it is `ADDRESS_FAMILY_MISMATCH`, all other invalid input follows the shipped IPv4 path. |
| `ADDRESS_OUTSIDE_NETWORK` | 400 | address not in the parent prefix |
| `ADDRESS_FAMILY_MISMATCH` | 400 | IPv4 address into IPv6 network or vice versa |
| `NETWORK_SUBNET_CONFLICT` | 409 | duplicate canonical prefix in same site+VLAN scope (existing token and message reused) |
| `IP_ALLOCATION_CONFLICT` | 409 | duplicate address in the network |
| `IPV6_NOT_SUPPORTED` | 400 | ranges, free-ips, utilization, gateway/DNS, forbidden edit fields (present in the body, not silently stripped), non-manual writers, IPv6 rows in entity/legacy import and activity undo |
| `VLAN_NETWORK_SUBNET_CONFLICT` | 409 | existing code and `conflicts` blocker list; VLAN delete (preview and actual) would duplicate an IPv6 prefix in the untagged scope (no new VLAN code) |

IPv4 requests keep their existing messages and status codes unchanged.

## Backup envelope

| Condition | `schema` | Network rows | Notes |
|-----------|----------|--------------|-------|
| no IPv6 network in snapshot | `sqlite-v1` | no `address_family` | same shape as current output |
| at least one IPv6 network | `sqlite-v2` | `address_family` 4/6 | same snapshot/transaction as all other tables |

Restore: `sqlite-v1` and schema-less/legacy → rows are family 4 (no family inference,
existing IPv4 normalization). `sqlite-v2` → validate all IPv6 invariants (table above plus duplicate keys
and VLAN/site consistency). Older builds reject `sqlite-v2` (schema check in
`server/utils/dataRestore.ts`).

**Protect before wipe.** Before restore deletes or writes anything, the validator
scans every network `subnet`/`address_family` and every allocation `ip_address`. A failure
uses the **existing restore 400 error envelope** (database unchanged); no new error code
is introduced. Textual recognition is one shared rule (`looksLikeIpv6` in
`server/utils/ipv6.ts`): text is *recognized as IPv6* when the part before the first `/`
passes `node:net` `isIPv6` (this includes zone-id and embedded-IPv4 spellings, which are
recognized but never valid for storage). Text with a colon that does not pass `isIPv6`
(e.g. `10.0.0.1:80/24`) is not recognized: there is no blanket colon inference.

| Payload | Accepted | Rejected before any write |
|---------|----------|---------------------------|
| `sqlite-v2` network | `address_family` exactly `4` or `6`; family 6 only with a canonical valid IPv6 prefix, a site and VLAN that belong together, and no gateway or DNS servers; family 4 with non-IPv6 text (valid IPv4 CIDRs are canonicalized exactly as the shipped restore does today; genuine malformed IPv4 text is preserved as is) | `address_family` missing/other than 4 or 6; family 6 with invalid, non-canonical or non-IPv6 text, with a gateway or DNS servers, with an unknown site or a VLAN of another site; family 4 whose `subnet` is recognized as IPv6 (mislabeled) |
| `sqlite-v2` allocation | under a family 6 parent: canonical IPv6 inside the parent; under a family 4 parent: non-IPv6 text | recognized IPv6 under a family 4 parent; IPv4/other text or outside address under a family 6 parent; `IpRange.network_id` of a family 6 network |
| `sqlite-v1` / schema-less | rows stored as family 4; valid IPv4 CIDRs are canonicalized as shipped today, genuine malformed IPv4 text is left untouched | `address_family` other than 4 (e.g. 6) on any network; any `subnet` or `ip_address` recognized as IPv6 |

A correct `sqlite-v2` with valid IPv6 data is therefore restored. No IPv6 value is rewritten, no IPv4 value is reclassified, and IPv4 handling is unchanged (valid IPv4 CIDRs keep the shipped restore canonicalization; malformed legacy text is untouched). The same recognition rule and the same
positive/negative fixtures (`tests/fixtures/ipv6Markers.ts`) are used by restore
(`dataRestore.ts`), the legacy JSON→SQLite migration (`jsonToPrisma.ts`) and entity import
(`entityImport.ts`; its rejection code stays `IPV6_NOT_SUPPORTED`); each rejects before writing.

A mixed (IPv4 + IPv6) round-trip passes only when the IPv4 part also satisfies the
existing IPv4 uniqueness constraints that restore enforces today; legacy IPv4
duplicates that fail restore today still fail, and the pilot does not relax this.

Rollback: restore the **pre-upgrade copy** (database file / `sqlite-v1` backup taken
before upgrading) while running the old build. Never start an old build against an
already upgraded database (the new column and triggers are unknown to it).

## State and lifecycle

Create network → (optional) manual allocations → edit descriptive fields (existing route; identity fields `ip_address`/`network_id` are omitted by clients, FR-016) →
delete network (cascade removes allocations). VLAN delete untags networks (guarded).
Family never changes after creation.
