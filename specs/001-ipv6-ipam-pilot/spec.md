# Feature Specification: IPv6 IPAM Pilot

**Feature Branch**: `feat/001-ipv6-ipam-pilot`

**Created**: 2026-12-11

**Status**: Draft

**Input**: User description: "First IPv6 IPAM pilot: users can create IPv6 networks and manually assign individual addresses within them. Existing IPv4 behavior stays unchanged. IPv6 address ranges and automatic address assignment are excluded. This deliverable specifies the pilot and its acceptance criteria only; no application code changes."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Create and view an IPv6 network (Priority: P1)

An admin documents an IPv6 network (prefix) the same way they document an IPv4 network today: within a site, with an optional VLAN. The network appears in network lists and detail views and is still present after a restart or reload.

**Why this priority**: Without IPv6 networks nothing else in the pilot can exist; this alone is a viable MVP (IPv6 documentation).

**Independent Test**: As admin, create network `2001:db8:10::/64` in a site; reload the app and open it; it is listed with the same prefix and scope. A viewer can see it but cannot create or edit.

**Acceptance Scenarios**:

1. **Given** an existing site, **When** an admin creates a network with prefix `2001:db8:10::/64` and no VLAN, **Then** the network is saved and shown with that prefix and site.
2. **Given** an existing site and VLAN in that site, **When** an admin creates `2001:db8:20::/64` scoped to that VLAN, **Then** it is saved with site and VLAN scope.
3. **Given** a saved IPv6 network, **When** an authenticated user reopens it after a reload and again after an application restart, **Then** prefix and scope are unchanged.
4. **Given** the user is a viewer, **When** they open the networks view, **Then** IPv6 networks are visible and no create or edit action succeeds for them.
5. **Given** the UI language is English or German, **When** IPv6 network forms, labels and messages are shown, **Then** all text is available in both languages.
6. **Given** a network `2001:db8:10::/64` already exists in a site with the same VLAN scope (or none), **When** an admin creates the same prefix in that same scope, **Then** it is rejected as a duplicate with a clear message and nothing is saved.
7. **Given** `2001:db8:10::/64` exists, **When** an admin creates `2001:db8:10::/65` in the same site and VLAN scope, **Then** the distinct overlapping network is accepted.

---

### User Story 2 - Manually assign an individual IPv6 address (Priority: P1)

An admin records a single IPv6 address inside an IPv6 network, with the same descriptive fields available for an IPv4 allocation today.

**Why this priority**: Core value of the pilot: documenting which address is used.

**Independent Test**: In network `2001:db8:10::/64`, assign `2001:db8:10::10`; it is shown in the network's address list and persists after reload.

**Acceptance Scenarios**:

1. **Given** network `2001:db8:10::/64`, **When** an admin assigns `2001:db8:10::10`, **Then** the address is saved and listed under that network.
2. **Given** `2001:db8:10::10` is assigned, **When** an admin assigns the expanded equivalent `2001:0db8:0010:0000:0000:0000:0000:0010` or the uppercase form `2001:DB8:10::10` in the same network, **Then** it is rejected as a duplicate with a clear message and nothing is saved.
3. **Given** `2001:db8:10::10` is assigned in network A, **When** the same address is assigned in a distinct network B that also contains it (e.g. overlapping `2001:db8:10::/65`), **Then** it is accepted (uniqueness is per network).
4. **Given** an admin saves `2001:0DB8:0010:0000:0000:0000:0000:0011` with hostname `pilot-host`, **When** they reopen the network after a reload and again after an application restart, **Then** its list shows `2001:db8:10::11` with hostname `pilot-host` exactly once.
5. **Given** a viewer, **When** they open an IPv6 network and attempt a write, **Then** saved allocations are readable, but no assignment is created or changed.
6. **Given** an empty IPv6 network, **When** an admin opens it, **Then** no allocation exists until they enter and save a specific address. Range creation and automatic assignment are unavailable for IPv6 and create no records if requested.

---

### User Story 3 - Invalid IPv6 input is rejected safely (Priority: P2)

Users who mistype or paste wrong values get a clear error and no data is changed.

**Why this priority**: Protects data integrity; secondary to the happy paths.

**Independent Test**: Submit each invalid fixture listed in Edge Cases; each is rejected with a specific message and the stored data is identical before and after.

**Acceptance Scenarios**:

1. **Given** the create-network form, **When** an admin submits a malformed prefix (e.g. `2001:db8::/129`, `2001:db8::g1/64`, `2001:db8::/-1`, `2001:db8:::1/64`), **Then** the request is rejected with a message naming the invalid prefix and nothing is written.
2. **Given** network `2001:db8:10::/64`, **When** an admin assigns an address outside it (e.g. `2001:db8:11::1`), **Then** it is rejected with a message that the address is outside the network and nothing is written.
3. **Given** an IPv6 network, **When** an admin assigns an IPv4 address (`192.0.2.10`); or given an IPv4 network, **When** an admin assigns an IPv6 address (`2001:db8::1`), **Then** it is rejected as an address-family mismatch and nothing is written.
4. **Given** any rejected request, **When** data is read back, **Then** it is identical to the state before the request.

---

### User Story 4 - IPv4 behavior is unchanged (Priority: P1)

Existing IPv4 users and data are unaffected by the pilot.

**Why this priority**: Regression protection for the existing product; release-blocking.

**Independent Test**: Capture IPv4 baseline (see scenarios), upgrade to the pilot build, repeat; results are identical.

**Acceptance Scenarios**:

1. **Given** a data set with existing IPv4 networks and addresses created before the pilot, **When** the pilot build runs on it, **Then** all of them are shown with identical values and scope, and no data migration prompts or changes appear.
2. **Given** an admin creates IPv4 network `192.0.2.0/24` and manually assigns `192.0.2.10`, **When** they repeat the same assignment, **Then** network creation, the initial assignment and the duplicate rejection give the same results as before the pilot.
3. **Given** IPv4 network `192.0.2.0/24`, **When** an admin creates, edits and deletes a DHCP range from `192.0.2.100` to `192.0.2.110` and separately saves switch management IP `192.0.2.20` in a site where exactly one network matches it, **Then** range handling and management-IP allocation sync match the pre-pilot results.
4. **Given** invalid IPv4 input (e.g. `192.0.2.256`, `192.0.2.0/33`, an address outside its network), **When** submitted, **Then** it is rejected as before with the same message and without writes.
5. **Given** the same IPv4-only fixture before and after the pilot, **When** an admin lists networks, opens their details, searches by a saved IPv4 address, exports and reimports IPv4 records, and restores a pre-pilot backup in a disposable copy, **Then** the visible IPv4 records and operation results match the baseline, excluding version labels and operation timestamps. After adding IPv6 records alongside IPv4 records, existing IPv4 entries remain accessible and searchable.

---

### Edge Cases

Explicit fixtures (documentation-reserved prefix `2001:db8::/32`):

- Compressed vs expanded equivalence: `2001:db8:10::/64` and `2001:0db8:0010:0000:0000:0000:0000:0000/64` denote the same network; the second creation in the same scope is rejected as duplicate.
- With no matching prefix already saved, `2001:db8:10::5/64` is accepted and displayed as `2001:db8:10::/64`; a subsequent attempt to create the latter in the same scope is rejected as a duplicate.
- Boundary prefixes: `::/0` and `2001:db8:10::20/128` can be saved. In the `/128` network `2001:db8:10::20` can be assigned, but `2001:db8:10::21` cannot. A prefix length of 129 or greater is rejected.
- The first (`2001:db8:10::`) and last (`2001:db8:10:0:ffff:ffff:ffff:ffff`) addresses of `2001:db8:10::/64` pass the pilot's membership check; IPv4 network/broadcast rules are not applied.
- Mixed case, leading zeros and `::` compression of one address are one address (see US2 scenario 2).
- Zone identifiers (`fe80::1%eth0`), embedded IPv4 notation (`::ffff:192.0.2.1`), and ports/brackets (`[2001:db8::1]`) are rejected as invalid input.
- Empty, whitespace-only, or extremely long input is rejected without writes. Length limits are strict: an IPv6 address is at most 39 ASCII characters (fully expanded, eight 4-digit groups) and an IPv6 CIDR at most 43 (39, the slash and up to 3 prefix-length digits). The prefix length is a plain decimal number 0..128 with no sign and no leading zero (except `0` itself). A 39-character address and a 43-character CIDR are accepted; 40 and 44 characters, `/129`, `/-1` and `/064` are rejected.
- Same address in overlapping distinct networks is allowed; same address twice in one network is not.
- Concurrent duplicate submissions of the same address in one network result in exactly one stored record.
- With the untagged prefix `2001:db8:10::/64` in site A, creating that prefix in a VLAN in site A or untagged in site B succeeds.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Admins MUST be able to create an IPv6 network from a prefix (address plus length 0–128) scoped to a site and an optional VLAN.
- **FR-002**: The system MUST persist IPv6 networks and show them, with unchanged prefix and scope, in network lists and detail views after reload or restart.
- **FR-003**: The system MUST accept compressed, expanded, and mixed-case notations of valid IPv6 prefixes and addresses and treat equivalent notations as the same value. Uniqueness itself is defined only by FR-009 and FR-010.
- **FR-004**: The system MUST show IPv6 prefixes and addresses in consistent lowercase compressed notation, without leading zeros in individual groups.
- **FR-005**: Admins MUST be able to manually assign an individual IPv6 address within an IPv6 network, with the same descriptive fields as IPv4 allocations.
- **FR-006**: The system MUST reject an IPv6 address that lies outside its network, with a meaningful message and no write.
- **FR-007**: The system MUST reject an address whose family (IPv4/IPv6) differs from its network's family, with a meaningful message and no write.
- **FR-008**: The system MUST reject malformed IPv6 prefixes and addresses (see Edge Cases) with a meaningful message and no write.
- **FR-009**: The system MUST reject a duplicate address within the same network; the same address in distinct networks MUST be allowed.
- **FR-010**: The system MUST reject a duplicate canonical network (same prefix, same site, same VLAN scope or none); overlapping distinct IPv6 networks MUST be allowed.
- **FR-011**: Creation and assignment MUST require existing admin permissions; viewers MUST be able to read saved networks and allocations but not write them. No new roles are introduced.
- **FR-012**: All new IPv6 UI text and error messages MUST be available in English and German.
- **FR-013**: IPv6 address ranges and automatic (next-free) address assignment MUST NOT be offered for IPv6 networks in this pilot; the product MUST NOT present them as available, and bulk IPv6 operations are out of scope.
- **FR-016**: For an existing IPv6 allocation, the existing edit route MUST allow changing only descriptive fields. Changing its address or parent network, and moving an IPv4 allocation to an IPv6 address or network, MUST be rejected with no write; for an IPv6 network, changing its prefix, site, VLAN, gateway or DNS servers MUST likewise be rejected. Forbidden fields are rejected, never silently dropped. This is not a new edit workflow.
- **FR-014**: Existing IPv4 networks, addresses, ranges, automatic assignment, validation and error messages MUST behave identically before and after the pilot, and existing stored data MUST remain valid without manual migration.
- **FR-015**: Shared network lists, network details, search, export/import and backup/restore MUST preserve their IPv4 behavior on the regression fixtures. The presence of IPv6 records MUST NOT prevent viewing or finding existing IPv4 records.
- **FR-017**: No import, restore or legacy-migration path may store IPv6 data as IPv4 or lose it silently. Input carrying a recognizable IPv6 prefix or address that the receiving path cannot represent MUST be rejected before any existing data is changed, while genuine historic malformed IPv4 text is preserved untouched.

### Key Entities

- **Network**: A documented prefix with an address family (IPv4 or IPv6), a site, and an optional VLAN scope. Canonical uniqueness: prefix + site + VLAN scope.
- **Address allocation**: A single manually assigned address belonging to exactly one network of the same family, with descriptive fields. Unique per network.
- **Site / VLAN**: Existing scoping entities, unchanged.
- **User role**: Existing admin (write) and viewer (read) roles, unchanged.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of IPv6 creation, assignment and validation fixtures (stories 1–3 and Edge Cases) produce the specified result, with no records created or changed by rejected operations.
- **SC-002**: 100% of the IPv4 regression scenarios (US4) produce results identical to the pre-pilot baseline, including all pre-existing IPv4 data.
- **SC-003**: Given a task card and a separate empty test site per person, at least 4 of 5 admins familiar with the product but new to the pilot create `2001:db8:10::/64`, assign `2001:db8:10::10`, and find it again without assistance within 5 minutes each.
- **SC-004**: Each of the 5 participants tries an out-of-prefix address and an IPv4 address in a prepared IPv6 network. At least 4 of 5 correctly identify both reasons for rejection from the displayed messages without assistance.
- **SC-005**: No IPv6 range or automatic-assignment control is reachable for IPv6 networks, and zero new roles exist at release (checked by comparing the role list of the pre-pilot and pilot builds).
- **SC-006**: Every new IPv6 UI string and error exists in both English and German at release (0 missing translations).

## Assumptions

- The pilot reuses existing site and optional VLAN scoping, network-duplicate rules, per-network address uniqueness, admin-write/viewer-read permissions and English/German localization.
- IPv6 networks support prefix lengths 0–128. Prefixes are displayed with host bits cleared. Recording an address is not a claim that it is routable or suitable for deployment.
- Documentation-reserved prefix `2001:db8::/32` is used for fixtures.
- Out of scope: new IPv6 edit/delete workflows (editing descriptive fields of an existing IPv6 allocation through the existing route stays possible, FR-016), ranges, automatic assignment, bulk operations, gateway/DNS configuration, neighbor discovery, subnet calculator and utilization reporting. No new IPv6-specific global search or import/export workflow is required. Existing permissions and data-protection behavior must not be weakened.
- Existing IPv4 records remain usable without manual data conversion.
- Dependencies: an existing site, an admin and a viewer account for acceptance, a VLAN for the tagged-network checks, and a pre-pilot release and data fixture for the IPv4 comparison.
