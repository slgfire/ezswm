# API Contract: IPv6 IPAM Pilot

Implemented for version 0.50.0; additive to `.ai/API_REFERENCE.md` and `docs/api`.
Auth, roles and response envelopes are unchanged: `admin` writes, any
authenticated user (viewer) reads; API tokens keep their existing scopes.
Error shape: existing `createError` JSON (`statusCode`, `message`) plus `data.code`
(see `data-model.md`). IPv4 requests/responses are unchanged except the added
read-only field below.

## Error localization (UI)

The server returns English `message` plus `data.code` (`createError({ data: { code } })`; the UI reads `error.data?.data ?? error.data`, the existing pattern in `app/pages/sites/[siteId]/ip-addresses/index.vue`). The UI localizes by `data.code`
in the component that **issued the request** (the owner of the request): on the site
subnet pages (`subnets/[id].vue`, create) and on the site-wide allocation pages/forms each
maps the codes it can receive to en/de keys. On the site-wide allocation form, when the user
explicitly selects an IPv6 network and then types an IPv4 address (or vice versa) the
selection is kept and the `ADDRESS_FAMILY_MISMATCH` message is shown; the form does not
silently switch networks. When no network is chosen and the typed address contains a colon, the site-wide form asks to choose the IPv6 subnet. Both paths are covered by `tests/e2e/ipv6-pilot.spec.ts`.

## Common response change

IPv6 network objects carry a read-only `address_family: 6`. **IPv4 network objects keep
their existing shape: the field is omitted** (the DB column exists with default 4, but the
HTTP serializer emits it only when it is 6). Clients must not send it; it is never
persisted from input (Zod strips unknown keys as today). Only existing routes, fields and
status codes are used; the only new things are `address_family: 6`, new `data.code`
values and the new IPv6-specific 400/409 outcomes listed below.

## POST /api/networks  (admin)

Request (existing schema, family inferred from `subnet`):

```json
{ "site_id": "<site uuid or slug>", "name": "Lab v6", "vlan_id": "<optional vlan uuid in site>",
  "subnet": "2001:db8:10::5/64", "description": "optional" }
```

- A `subnet` containing `:` is validated as IPv6; otherwise the unchanged IPv4 path runs (so an empty or colonless prefix keeps the existing IPv4 API behavior; no new HTTP 400 is promised for it, while the pure IPv6 parser still rejects empty input). Limits: address ≤ 39 ASCII chars, whole CIDR ≤ 43, length a plain decimal 0..128 without sign or leading zero (`/064` → 400).
- For IPv6 the `vlan_id`, when given, must belong to `site_id` (IPv6 only; IPv4 behavior unchanged).
- Stored/returned `subnet` is canonical: `2001:db8:10::/64`; response includes `address_family: 6` (IPv4 responses omit the field).
- Non-empty `gateway` / `dns_servers` on IPv6 → 400 `IPV6_NOT_SUPPORTED`.

| Status | Case |
|--------|------|
| 201 | created (the route sets this status today; also `::/0`, `…/128`) |
| 400 | `IPV6_INVALID_PREFIX`; existing IPv4 site validation unchanged (IPv4 does not check VLAN ownership); the same-site VLAN check is new and IPv6-only |
| 401 / 403 | unauthenticated (401) / viewer (403 `Insufficient permissions`), from the existing auth middleware |
| 409 | `NETWORK_SUBNET_CONFLICT` (same canonical prefix, site, VLAN scope or none) |

Fixtures: `2001:db8::/129`, `2001:db8::g1/64`, `2001:db8::/-1`, `2001:db8:::1/64`,
`fe80::1%eth0/64`, `::ffff:192.0.2.1/96`, `[2001:db8::1]/64`, whitespace in IPv6 CIDR input, 44-char IPv6 CIDR, `/064` on an IPv6 prefix → 400, no write. Empty and whitespace-only input are colonless and follow the unchanged IPv4 path; the pure IPv6 parser rejects both. Boundary: a 39-char address with `/128` (43 chars) → 201.

## GET /api/networks, GET /api/networks/:id  (authenticated)

Return IPv4 and IPv6 networks together; IPv6 rows carry `address_family: 6` and a
canonical `subnet`. Existing filters unchanged. IPv4 rows keep their existing object
shape (no `address_family` field). Compatibility is judged by comparing results of the
existing IPv4 fixtures before and after the pilot, not by promising byte-identical
output of whole endpoints (list contents legitimately include IPv6 rows).

## PUT /api/networks/:id  (admin)

For an IPv6 network only `name`, `description`, `is_favorite`,
`exclude_from_utilization` may change. If the body contains `subnet`, `site_id`,
`vlan_id`, `gateway` or `dns_servers` (even with an unchanged value) → 400
`IPV6_NOT_SUPPORTED`; these fields are **not** silently stripped, so clients (incl. the
UI edit form) must omit them on IPv6 edits. IPv4 unchanged.

## POST /api/networks/:id/allocations  (admin)

```json
{ "ip_address": "2001:0DB8:0010:0000:0000:0000:0000:0011", "hostname": "pilot-host",
  "status": "active" }
```

Behaviour (IPv6 parent): canonicalize → check family → check membership → insert in one
transaction with explicit manual intent. Returns `201` with `ip_address:
"2001:db8:10::11"`.

| Status | Case |
|--------|------|
| 201 | stored (first/last address of the prefix included; `/128` accepts only itself) |
| 400 | `IPV6_INVALID_ADDRESS`, `ADDRESS_OUTSIDE_NETWORK`, `ADDRESS_FAMILY_MISMATCH` (IPv4 address into IPv6 network; IPv6 address into IPv4 network, see below) |
| 403 | viewer |
| 404 | network not found (existing `statusMessage`) |
| 409 | `IP_ALLOCATION_CONFLICT`; concurrent identical requests → exactly one 201, the rest 409 |

IPv4 parent: unchanged (IPv4 syntax, network/broadcast rules, DHCP-range check, status
codes and messages for every existing IPv4 input). The only deliberate difference is the
new-family case required by FR-007: an input that is a *valid IPv6 address* sent to an
IPv4 network returns `ADDRESS_FAMILY_MISMATCH` (400) instead of the generic
`Invalid IP address`. Other inputs follow the shipped IPv4 path unchanged: `192.0.2.256` keeps
400 `Invalid IP address`; an empty address keeps the shipped behavior (T001 observed 500; not an IPv6 contract). The request body schema is unchanged (`status` enum
`active|reserved|inactive`, default `active`; `device_type` rules as today).

## GET /api/networks/:id/allocations, GET …/:allocId  (authenticated)

Unchanged shape; IPv6 addresses are canonical. Existing enrichment (device
names etc.) unchanged.

## PUT /api/networks/:id/allocations/:allocId  (admin)

Existing route, no new edit/delete scope. Editing descriptive fields of an existing IPv6
allocation is permitted with explicit manual intent (same flag as create, R5). Address and
parent changes are rejected with 400 (they would bypass the manual-write checks), in
this precedence, nothing written and no activity row:

1. IPv4 source with a `network_id` of an IPv6 network → `IPV6_NOT_SUPPORTED`. This wins
   when the body also carries an IPv6 `ip_address` (target IPv6 takes precedence).
2. IPv4 current parent with a valid IPv6 `ip_address` only (no IPv6 target network) →
   `ADDRESS_FAMILY_MISMATCH`.
3. Current IPv6 allocation with `ip_address` and/or `network_id` in the body (even with
   unchanged values) → `IPV6_NOT_SUPPORTED`.

Clients omit identity fields on IPv6 edits; forbidden fields are rejected, not stripped.
Ordinary IPv4 edits, including identity fields (IPv4 `ip_address`, IPv4 `network_id`
moves), work exactly as today. DELETE unchanged (204).

## Endpoints that reject IPv6 networks

| Endpoint | Result for an IPv6 network |
|----------|----------------------------|
| `POST /api/networks/:id/ranges` | 400 `IPV6_NOT_SUPPORTED`; no row created |
| `PUT /api/networks/:id/ranges/:rangeId` | guarded on both the URL's network and the existing range's actual parent (`IpRange.network_id`): either IPv6 → 400 `IPV6_NOT_SUPPORTED`, range unchanged; IPv4 behavior unchanged. `DELETE` is not changed. |
| `GET /api/networks/:id/free-ips` | 400 `IPV6_NOT_SUPPORTED` |
| `GET /api/networks/:id/utilization` | 400 `IPV6_NOT_SUPPORTED` |
| Switch management-IP sync | IPv6 networks are never matched |
| Activity undo | explicit inverse guard on both sides: the source record/network and the snapshot/destination (stored snapshot, target network) are checked; undo that would create, update, move or delete an IPv6 allocation/network or write an IPv6 value is rejected (400 `IPV6_NOT_SUPPORTED`). The direct route (`activity/[id]/undo.post.ts`) is one-step and applies the guard once; the MCP route has preview and confirm, both through the guarded repository, so a preview never promises what confirm rejects. |
| Archived-allocation recovery | candidate selection filters to IPv4 networks/addresses (the *actual* candidates, not only the destination check); IPv6 candidates are skipped/reported, never written |
| Entity import, legacy JSON migration | never write IPv6 rows; IPv6 rows rejected explicitly with the same positive-marker guard as restore (see Backup endpoints) |

## DELETE /api/vlans/:id and its impact preview

Preview and delete both report/prevent an untag that would duplicate an IPv6 prefix in
the site's untagged scope: 409 with the existing code `VLAN_NETWORK_SUBNET_CONFLICT`, the
existing message and the existing `conflicts` blocker list shape (no new code). A blocked
delete changes nothing.

## Backup endpoints

`GET /api/backup/export` is the **full backup** (all tables incl. users; the route users
are directed to for a complete copy including IPv6). `GET /api/data/export` is an inventory
JSON, neither a full backup nor a per-entity export (`server/utils/inventoryExport.ts`
`sendInventoryExport`, schema label line ~43; the Data Management export button currently
calls it with `type`/`format` query values that it ignores). Both share `sendInventoryExport`:
`sqlite-v1` when no IPv6 network exists, else `sqlite-v2` with `address_family` on network
rows (envelope-level raw rows, not the HTTP network object), from one snapshot. The Data
Management UI and the `/api/data/export` wire are otherwise preserved: no new header, no
localized warning there; documentation states it is not a full backup and points to
`/api/backup/export`.
`POST /api/backup/import` (restore via `server/utils/dataRestore.ts`): accepts `sqlite-v1`,
`sqlite-v2` and unchanged legacy/schema-less inputs. Before any wipe the payload is checked
(rules and table in `data-model.md` "Protect before wipe"): a correct `sqlite-v2` with valid
IPv6 data is restored; `sqlite-v2` networks must carry `address_family` 4 or 6; recognized
IPv6 text labeled family 4, or any IPv6 value/`address_family: 6` in `sqlite-v1`/schema-less
data, is rejected. A rejection uses the existing restore 400 envelope (no new code) and
leaves the database unchanged. Genuine historic malformed IPv4 text is kept as is (no colon
inference, no rewrite). A mixed round-trip is accepted only if the IPv4 part also meets the
existing IPv4 uniqueness constraints restore applies today. Unknown schema values remain
rejected.

## Dashboard

`GET /api/dashboard/stats`: IPv4 utilization excludes IPv6 networks; inventory counts
(networks, allocations) include them.

## Per-entity export / import (`GET /api/export/:entity`, `POST /api/data/import`, `POST /api/import/:entity`)

Decision: preserve the IPv4-only per-entity contract and never lose IPv6 silently.

- `networks` and `allocations` entity exports contain only IPv4 networks and allocations
  of IPv4 networks, with exactly today's columns/keys (no `address_family`).
- Scope: the real `GET /api/export/:entity` route with its existing query (`type`,
  `format=json|csv`) and formats, unchanged. (`GET /api/data/export` is not this route, see
  Backup endpoints.)
- When the snapshot also contains IPv6 records, the export response still succeeds
  and adds a response header `X-Export-Omitted-IPv6: networks=<n>,allocations=<m>`
  (new, only present when something was omitted from that file; both counts always cover
  the whole snapshot). Documentation (user guide, API reference)
  describes the omission and directs users to `GET /api/backup/export` (`sqlite-v2`) for a
  complete copy. No localized UI warning is added to Data Management.
  IPv4-only data produces output and headers identical to today.
- Entity import rejects IPv6 networks/allocations (400 `IPV6_NOT_SUPPORTED`, no rows
  written); IPv4 import is unchanged.
