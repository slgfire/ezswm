## [Unreleased]

### Added
- Project-local GitHub Spec Kit v1.5.0 (OpenCode commands, constitution, templates) and a manual `/ralph.review` command; workflow in `.ai/SPEC_KIT_WORKFLOW.md`. Process only; no app change.
- Root `TODO.md`: a short central checklist of the open queue (port miniature in Switch Overview; three reported iPhone UI defects awaiting reproduction and fix), with links to the long-term strategy. Documentation only; no app change.

### Changed
- MCP server: updated the MCP SDK to 1.32.3.
- Documentation site (EN/DE): the home hero image now has a stronger, bounded mouse-follow 3D effect on desktop with a fine pointer (up to about 7°/9° tilt, a small shift, lift and 1.025 scale). It stays off on touch/mobile and respects `prefers-reduced-motion`, keyboard focus is unchanged, and the grouped navigation/sidebar sections remain in both languages. The Get Started button now uses dark text on the green background (contrast 8.69 normal, 6.01 hover/pressed) with a visible focus ring, and the dashboard screenshot was replaced by a richer synthetic example (orphan VLAN warnings, a high-usage network). Docs only; no app change. The Dashboard and Switch list guide screenshots were refreshed from the current build (synthetic data, English dark).

### Fixed
- Synchronize the browser tests with sidebar image loading, completed OIDC form saves, persisted language selection, and fixture cleanup.
- MCP image publish workflow: the GHCR tag check now treats the exact Buildx "`<image>:<version>`: not found" error (and the classic manifest-unknown messages for that exact image) as a missing tag, so a new version can be pushed. Existing tags are still skipped; authentication, network and any other or mixed errors still fail the run. A successful login does not prove package write permission.

## [0.50.0] — 2026-12-27

### Added
- IPv6 subnets: create, list, open, rename and delete them, alone or next to an IPv4 subnet in the same VLAN, and enter individual IPv6 addresses by hand. Rejected input names its reason. Not included: gateway and DNS servers, ranges, free addresses, utilization, address map and undo for IPv6. Existing IPv4 data is unchanged.
- A full backup includes IPv6 and then uses the format `sqlite-v2`, which older versions cannot restore; without IPv6 it stays `sqlite-v1`. Exports per entity stay IPv4 only and name the number of omitted records in the header `X-Export-Omitted-IPv6`. To go back to an older version, restore a copy made before the upgrade.

### Fixed
- Subnet detail: deleting an address from its edit panel now closes the panel as well.

## [0.49.1] — 2026-12-27

### Fixed
- Create forms for sites, subnets, VLANs and switches and the VLAN edit form: the first click on Save right after correcting an error is no longer lost.
- Renaming a subnet or patch panel that was opened by its name-based address no longer ends in "Not found"; the page moves to the new address.

## [0.49.0] — 2026-12-27

### Added
- Subnet detail: an address map next to the list, with one tile per address in the colors of the utilization bar. Pointing at a tile shows what is documented for it; a click opens the entry or adds an allocation for a free address. Subnets larger than a /24 are split into /24 blocks; /16 and larger keep the list only.
- Adding an IP allocation on the subnet page now suggests the next free address, first from a static range.

### Fixed
- `GET /api/networks/:id/free-ips` and the MCP tool `find_free_ip` no longer return the subnet's gateway as a free address.
- Browser tests of the login page wait until the page is interactive and, for a failed SSO status request, for the response.

## [0.48.2] — 2026-12-22

### Changed
- Updated Nuxt to 4.7.1, Nuxt UI to 4.13.2 and Nuxt i18n to 10.8.0. This also resolves six known vulnerabilities in indirect dependencies.
- Updated the test tool Vitest to 5.1.2 and Mermaid in the documentation to 12.4.1. No app change.

## [0.48.1] — 2026-12-22

### Security
- Updated the Node.js runtime from 26.13.0 to 26.15.1 in the App and MCP images. This includes the security fixes of Node.js 26.15.0.

## [0.48.0] — 2026-12-22

### Added
- Dashboard: port usage per switch. One bar per switch replaces the overall port ring.
- Dashboard: warnings can be hidden with the eye icon and shown again. This applies only to your own account. A warning returns once its problem was solved and occurs again. Duplicate IPs always stay visible.
- Dashboard: shortcuts to create a switch or subnet.

### Changed
- Dashboard: warnings are now at the top and need far less space.
- Dashboard: the four tiles show a short detail, such as "138 of 240 ports up".
- Dashboard: favorites are marked with a star at the top of the switch and subnet lists instead of a separate section.
- Dashboard: recent activity shows only the selected site and combines consecutive changes to the same object. "All sites" still shows everything. Entries of objects deleted before this version have no recorded site and appear only there.
- Database migration (applied automatically): activity entries store their site, and hidden warnings are stored per user. Both are part of the backup.

## [0.47.6] — 2026-12-22

### Changed
- The seven-day npm release-age rule is enforced again. pnpm 11 ignores it in `.npmrc`, so it now lives in `pnpm-workspace.yaml`; Dependabot waits the same seven days before proposing npm updates.

### Fixed
- All icons are now bundled with the app. Most were loaded from an external icon service at runtime and stayed invisible without internet access, including icon-only buttons.
- Dashboard: the port status ring no longer shows a coloured dot for a status without ports.

## [0.47.5] — 2026-12-22

### Changed
- Updated App and MCP dependencies: marked 18.4.1, openid-client 6.9.1, Tailwind CSS 4.3.5 and v-network-graph 0.10.5, plus development tools (ESLint 10.17.0, Playwright 1.66.0, vue-tsc 3.4.1, tsx 4.23.16, Tabler icons 1.2.51, Node.js types). GitHub Actions for pnpm, Node.js, Docker login and Pages artifacts were updated. All npm versions are at least seven days old. No feature, API or database change.

## [0.47.4] — 2026-11-18

### Fixed
- Stream backup and inventory exports from a temporary SQLite snapshot with bounded pages, and stream entity JSON and CSV with their existing schemas.
- Pin default Compose to a verified digest and attach a matching digest-pinned Compose file to each release.

## [0.47.3] — 2026-11-18

### Fixed
- Bind the default Compose deployment to loopback and expose an image override for digest pinning.
- Require a production JWT signing secret of at least 32 bytes and reject known placeholders. Generate a fresh value with `openssl rand -hex 32`.
- Make first-admin setup atomic. Keep restored instances on the login path by validating a local administrator and restoring canonical settings.
- Reject stale OIDC login decisions and share concurrent discovery for the same configuration.
- Apply MCP site filters to switches, VLANs and networks. Limit upstream response bytes and active HTTP transports.
- Reject cross-origin browser writes, throttle failed password attempts, and bound JSON upload sizes for import and restore.
- Prevent caching one-time API token responses and discard them in the UI when the account changes.
- Enforce explicit switch site selectors, apply the site filter to range search, and neutralize spreadsheet formula prefixes in CSV exports. JSON export preserves original values.

## [0.47.2] — 2026-11-11

### Changed
- E2E specs (tests only, no app change): origins are no longer hard-coded to 3105/3106; a shared helper `tests/e2e/helpers/ownedRun.ts` accepts only the exact `E2E_BASE_URL`/`E2E_SETUP_URL` of an owned run (marker `owned-run.json` in `E2E_RUN_DIR`) and fails closed otherwise. Real-backend and screenshot specs no longer skip on missing `OIDC_E2E_*` flags (screenshots go to the run artifact dir), the Public Switch View spec now provisions and cleans up its own switch/LAG/token and fails on provisioning errors, and spec files reset the disposable admin language to English first. Stale-contract fixes for settings cards, typography, switch/template, users and login-theme specs. Validated on the merged 0.47.1 dependency base (Node 26.13.0, pnpm 11.28.10): full central E2E run 357 passed, 0 failed, 0 skipped, 0 flaky. Also fixed: the credential-ignore test now asserts the run-specific private auth-state contract, the setup-wizard project depends on the auth project, and the persona login waits for hydration before filling the form. The runner passes the generated JWT/OIDC secrets and public base URL to the built servers as `NUXT_*` runtime overrides (a clean CI build has no `JWT_SECRET`, so the baked default was empty and `/api/auth/setup` returned 500). Chromium only; Safari, a real identity provider and a security audit were not part of this check.

### Fixed
- Dashboard: a failed data load now shows an error with a retry action instead of looking like an empty site. Retrying reloads the data without a page refresh.
- Dashboard: high-usage and orphan-VLAN warnings now link to the relevant networks/VLANs, and favorite switches show their existing subnet and location/IP metadata when set (optional; nothing is shown if empty). No data or API change. Site-scoped recent activity is not implemented; activity stays global.

## [0.47.1] — 2026-11-10

### Changed
- Updated App, Docs and MCP dependencies, including Nuxt 4.6.4, Nuxt UI 4.12.0, Prisma 7.10.1, nanoid 6 and v-network-graph 0.10.2. App/MCP containers and CI use Node.js 26.13.0 and pnpm 11.28.10; GitHub Actions and workspace versions are pinned exactly. The seven-day npm release-age policy remains enabled, with an explicit exception only for Playwright 1.65.0.

## [0.47.0] — 2026-11-02

### Added
- Switch Overview: switch cards in grid and list view now show a compact, read-only port preview. Stacks show a visible member/port summary that expands and collapses by touch or keyboard. Port editing stays on the switch detail page.

### Changed
- Switch cards (grid view): model, location/IP and tags now sit directly below the name and role, without reserved empty space. Tags wrap across lines; long text is truncated. Footers stay aligned. List view is unchanged.
- Dashboard: compact, responsive KPI cards, port status beside IP utilization on desktop, clearer spacing and keyboard focus, and correct English/German subnet plurals. Existing data and actions are unchanged.
- Switch Overview: collapsed stack cards now preview the first two members with the same port squares as single switches; the member label (M1, M2) sits inside each frame, and the redundant per-member wrappers and port counts are gone. Stacks with more than two members name the remaining ones in a localized line above the frames (e.g. "+1 further member (M3)", "+2 further members (M3–M4)") next to the expand button, which opens the faceplates of all members and collapses them again. A stack whose members are all visible (two members) shows no expand button, and screen readers get the per-member port summary for every member. Single switches are unchanged; a stack without a matching layout template still shows no preview until expanded.

### Fixed
- Dashboard: readable light/dark port totals, status counts and warning text; translated IP-allocation, port-status, warning and subnet-hint labels in English and German. The IP-allocation tile now opens the IP-address overview and counts only allocations in the selected site's subnets. Recent activity remains global.

## [0.46.1] — 2026-10-28

### Fixed
- Phone layouts (iPhone-reported defects; checked in Chromium at 390 and 320 px and confirmed by the user on an iPhone against the deployed 0.46.1 test domain on 2026-10-29): on the Switches overview the search and filter dropdowns now stack full width above the wrapping view/action controls instead of overlapping them. On touch devices the switch-card action buttons sit in the normal card layout (grid and list) instead of covering the card heading; desktop hover/focus behavior is unchanged. On the IP-address overview the search and filters are full width on phones. The decorative dark fade overlay at the right edge of the horizontally scrolling port visualization was removed, so no dark band remains while scrolling it (switch details, layout templates, public view). The reported IP-table header partly covering the first row could not be reproduced in Chromium and no sticky-header code change was made; the user's iPhone check found no remaining problem.
- Repository and build-context hygiene: the Playwright auth state (`tests/e2e/.auth/`) and the local `admin-token`/`viewer-token` files are now ignored by Git and excluded from the Docker build context, and `tests/e2e/.auth/user.json` is no longer tracked (the setup project regenerates it; Git history is not rewritten and no credentials were rotated). A regression test checks the ignore patterns and the Docker context exclusion with dummy files only; the `.env.example` exceptions stay after every exclusion in `.dockerignore`.

## [0.46.0] — 2026-10-26

### Added
- API-token foundation for MCP integrations: local accounts can create, list and revoke their own tokens in Settings → Account, including revoke-all and optional expiry. Secrets are shown once and stored only as SHA-256 hashes; token names are unique per account and each account is limited to ten tokens. Administrators can list and revoke another user's tokens through dedicated JWT-only API routes.
- API-token requests use the owner's current database role and are attributed on existing logged activity routes. Credential, account, backup, settings-write, raw activity/export/import and unsafe delete operations are blocked for API tokens; viewer tokens remain read-only. Invalid Authorization headers no longer fall back to a valid session cookie. API tokens are excluded from exports and every full restore revokes all existing API tokens. Password changes do not revoke tokens. The MCP server package and later audited data-transfer, undo and delete tools are not included in this stage.
- OIDC/SSO accounts can create their own API tokens from a valid SSO session with the same roles, limits, ownership and optional never-expiry as local accounts; the database role applies on every call. SSO-owned tokens are permanently deleted, atomically with session invalidation, when a validated SSO login is denied by the group mapping, and every persisted security-relevant SSO configuration change (enable/disable, issuer, client, secret, scopes, groups claim, group policy) revokes all SSO-owned tokens. Cosmetic provider-name changes, observed groups and no-op saves do not revoke; temporarily unusable SSO suspends tokens. A request authenticated before a denial or configuration change can no longer mint a token. Local tokens are unaffected.
- MCP server package (`mcp/`, `ezswm-mcp`) served over stdio: read-only tools for sites, switches, VLANs, networks, IP allocations, IP ranges, LAG groups, device-type categories, settings, subnet information, search and the sanitized documentation export. It authenticates with an existing ezSWM API token from server-side configuration (`EZSWM_URL`, `EZSWM_TOKEN`/`EZSWM_TOKEN_FILE`) and leaves upstream authentication, role checks and business logic in the app; the upstream token is never exposed to MCP clients. Bounded responses include a `more_available` hint where supported, and upstream errors are mapped to readable messages.
- Hosted MCP transport: the `ezswm-mcp` package now also serves the same read-only tools over a stateless Streamable HTTP transport on `/mcp` (SDK 1.32.1, no new dependencies). It is strictly opt-in via `PORT`; without `PORT` the package keeps using stdio. The default bind is loopback only, and binding a non-loopback host requires the explicit opt-in `EZSWM_HTTP_ALLOW_REMOTE_BIND=true` plus non-empty `EZSWM_HTTP_ALLOWED_HOSTS` and `EZSWM_HTTP_ALLOWED_ORIGINS` allowlists. Every request must carry a valid Bearer client token from `EZSWM_MCP_AUTH_TOKEN` (comma list) or `EZSWM_MCP_AUTH_TOKEN_FILE`; there is no unauthenticated mode, tokens must use the `ezswm_` prefix and must differ from the upstream `EZSWM_TOKEN`, and they are compared in constant time and never echoed. Unknown Host or Origin values are rejected before the MCP path is even evaluated. TLS is expected from a reverse proxy, so proxies that rewrite `Host` must list that name in `EZSWM_HTTP_ALLOWED_HOSTS`. SIGINT/SIGTERM shut the listener and active transports down gracefully. The Docker image, CI wiring and client documentation are not part of this stage.
- Sanitized documentation data transfer for API tokens: `GET /api/export/:entity` is available for switches, VLANs, networks and allocations, and JSON responses are reduced to the positive per-entity field allowlist (the CSV header set), so no user credentials, API-token hashes or public tokens can be returned. Layout-template exports and everything else under `/api/export` or `/api/data/export` stay blocked. `POST /api/import/:entity` is available for switches, VLANs, networks, allocations and ranges only; raw `/api/data/import`, layout-template imports and template payloads stay blocked. JWT/UI exports keep their previous raw shape.
- Safe deletes for API tokens: `DELETE /api/networks/:id`, `/api/networks/:id/allocations/:allocId`, `/api/networks/:id/ranges/:rangeId`, `/api/vlans/:id` and `/api/switches/:id/lag-groups/:lagId` now preview their impact before deleting. API-token callers first get a non-destructive preview (affected rows, cleared port links, untagged networks and, for VLANs, blocking conflicts; LAG preview includes the chosen `delete_remote`/`reset_ports` options) with an `impactToken`. The delete requires `confirm=true` plus that token; a stale token returns 409 with a fresh preview, a missing token returns 400, and nothing is mutated in either case. Execution re-reads the state and deletes in one transaction, so network/allocation/range children cannot be partially removed and a failed network delete rolls back its children. A blocked VLAN delete keeps returning 409 `VLAN_NETWORK_SUBNET_CONFLICT` with the conflict list and mutates nothing. JWT/UI calls keep the previous behavior without a precondition. Site, switch and device-type deletes, data import/export and activity undo remain blocked for API tokens.
- Free-IP lookup: `GET /api/networks/:id/free-ips?count=n` (viewer-safe, 1–100, default 1) returns the next free usable host IPs of a network, skipping allocated and reserved addresses with interval merging; `/31` and `/32` return both addresses (including network/broadcast). The result is advisory and carries no guarantee against concurrent writes. Unknown networks return 404.
- Sanitized MCP activity log and limited undo: `GET /api/activity/mcp` returns a bounded, sanitized activity list (id, timestamp, actor display name, action, entity type/id/name, undoability with reason) for API tokens without exposing raw state snapshots; the raw `/api/activity` routes remain token-blocked. `POST /api/activity/mcp/:id/undo` implements the same two-phase contract as safe deletes (preview, `confirm=true` plus `expectedUndoToken`, stale token 409 with fresh preview, atomic state re-check) and supports undoing recent VLAN, network, IP-allocation and IP-range create/update actions plus site updates only; creating an entity is undone by a guarded delete with impact preview, updates restore the recorded snapshot. Hardened: update entries with a missing or malformed snapshot are refused, invariants and the state precondition are re-checked in the write transaction, and deleted entities are intentionally never restored. Everything else (delete actions, site create, switch, port, LAG, device-type, patch-panel, layout-template, import and credential actions) is reported as not undoable and rejected with 422; the role is re-read at execution time and conflicts abort without partial writes. The existing JWT-only undo route and dashboard stats remain unchanged and token-blocked.
- MCP write tools: the `ezswm-mcp` package now registers 23 write tools (including `undo_activity`) next to its read tools — switch create/update (no delete), single and bulk port updates, VLAN/network/IP-allocation/IP-range/LAG create/update/delete (LAG delete passes `delete_remote`/`reset_ports`), device-type create/update (no delete), and `import_documentation_data` using the sanitized API-token import. Destructive tools use the two-phase preview/confirm contract with `expectedImpactToken`; stale tokens surface the server's fresh preview via HTTP 409. Site create/delete, switch delete, patch panels and category deletes are deliberately not exposed. New read tools `find_free_ip`, `list_activity` and `undo_activity` map to the endpoints above.

### Changed
- MCP test configuration: `mcp/test/tsconfig.json` gives the standalone `ezswm-mcp` Vitest suites their own TypeScript config, so they no longer fall back to the root tsconfig that extends the Nuxt-generated `.nuxt/tsconfig.json` (CI failed with zero tests when `.nuxt` was absent). Test-only; no runtime change.
- API-token policy: `GET`/`HEAD /api/layout-templates/{id}/export` is now denied (403) for API tokens, matching `/api/export/templates`; JWT sessions and other layout-template routes are unchanged. A checked-in route inventory test now compares every `server/api` route file with its expected API-token policy.
- MCP documentation (EN/DE): source-build and client configuration examples for Claude Desktop, Cursor and OpenCode V2, plus hosted HTTP configuration and TLS/Host/Origin requirements. The guide explicitly distinguishes the upstream app token from the static HTTP client allowlist: client-token expiry and revocation are not checked against ezSWM, and rotating that allowlist requires a restart. It also states that the upstream token (`EZSWM_TOKEN`/`EZSWM_TOKEN_FILE`) is read only at MCP startup, so replacing it requires restarting MCP. The guide also documents running the locally built Docker image over stdio (`-e PORT=` is required because the image defaults to `PORT=3000`) and a verification status: stdio and stateless HTTP smoke checks with the SDK client (41 tools, 18 read / 23 write; auth/Host/Origin rejections; one admin VLAN create with readback, Viewer 403 without data created, upstream token revocation → 401). Other write tools, GUI clients, TLS proxy, Compose and registry publication are not verified or claimed.
- Documentation: the public landing pages (EN/DE), FAQ and installation notes now describe storage accurately: no external database server is required, data lives in an embedded SQLite database (via Prisma) in the data directory, and JSON is only used for backups and import/export (`schema: "sqlite-v1"`). Manual backup guidance now says to copy the whole data directory (`db.sqlite` plus any WAL/SHM files) only while the app is stopped, and the FAQ no longer suggests deleting `users.json` to recover a password.
- Documentation branding: the English and German VitePress header now shows the current full logo followed only by “Docs”; the hero shows only the green switch symbol beside the unchanged green `ezSWM` heading and tagline. The page titles retain the full documentation name.

### Fixed
- MCP `list_ip_allocations` and the allocations/ranges sections of `get_network` returned empty lists: they expected a bare array, but the REST routes return `{ data, meta: { total } }`. They now read the wrapped rows (cap 100, `more_available` and the reported total preserved) and report an error for an unexpected response instead of an empty list. The unit tests now use the real response shape. Verified live with the fixed MCP image: on the test domain, Viewer reads of all 18 read tools and canonical 403 gates for all 23 write tools; Admin success paths for the 23 write tools (one representative case per tool, including non-empty range readback) across the test domain and a disposable isolated app.
- API token form: the name and expiry fields no longer show a red error state before any input is invalid. An empty error string was cast to `true` by the Vue Boolean/String prop of the Nuxt UI form field, which set `aria-invalid` and the error ring; the fields now pass no error value when there is no message. The end-to-end test now checks that `aria-invalid` is `false` initially, `true` only for the invalid field, and `false` again after correction.

---

## [0.45.4] — 2026-10-23

### Changed
- Node.js platform update: Docker builder and runtime stages, CI and docs workflows move from Node 22.23.4 to Node 24.22.1 LTS (`node:24.22.1-alpine`, pinned multi-arch digest, Alpine 3.24, with the runtime version assertions updated). Installation docs now name Node.js 24 LTS. No application features and no dependency or SQLite upgrade; `better-sqlite3`, Prisma and Nuxt are unchanged.

---

## [0.45.3] — 2026-10-22

### Changed
- Nuxt security update: `nuxt` 4.4.8 → 4.6.1, `@nuxt/ui` 4.9.0 → 4.11.3 and `@nuxtjs/i18n` 10.4.1 → 10.6.0, each older than the one-week minimum release age. This includes Nuxt's fixes for SSR request-context isolation, auth-route matching and denial-of-service issues released in 4.5.1; no exploitation of a specific issue is claimed. The lockfile was regenerated once with the pinned pnpm and frozen installs pass.
- Type checking: explicit return types on three `$fetch` calls (global search, device-library search/preview, dashboard stats) resolve TypeScript "excessive stack depth" errors caused by the new typed route table, without changing runtime behavior.
- Additional dependencies: `yaml` 2.9.0 → 2.9.1 (device-library YAML parsing) and `zod` 4.4.3 → 4.6.7 (request validation schemas), both exact-pinned and older than the minimum release age. No validation rules or accepted payloads were changed.

---

## [0.45.2] — 2026-10-22

### Changed
- Security dependencies: Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-better-sqlite3`) updated together to 7.9.0, `marked` to 18.0.7 (now pinned exactly) and `tailwindcss` to 4.3.3. `better-sqlite3` remains 12.11.1 with its bundled SQLite 3.53.2; no override was added, and this is not a SQLite version upgrade. The lockfile was regenerated once with the pinned pnpm and unchanged minimum release age; frozen installs remain reproducible.
- Container and CI baseline: both Docker stages now use Node 22.23.4 on Alpine with a pinned digest, and the runtime asserts the Node version. Build workflows pull fresh base images, CI and docs use `setup-node` v7 with the exact Node 22.23.4 version, and Dependabot checks Docker images weekly.

---

## [0.45.1] — 2026-10-21

### Fixed
- Scoped network uniqueness: a subnet and its host IPs may now be reused in a different site, a different VLAN, or tagged vs. untagged (for example `10.18.111.0/24` with `10.18.111.1`). Previously any repeated IP was rejected. A network is now unique only by canonical IPv4 CIDR (host bits cleared, so `10.0.0.5/24` equals `10.0.0.0/24`) within the same site and VLAN; untagged networks share one scope per site. A host IP is unique only within its own network. Different, overlapping CIDRs are allowed. Duplicates are rejected with HTTP 409 (create, update, allocation move, activity undo); existing duplicates are kept untouched (no cleanup, backfill or startup failure), and updates that do not change the key still work.
- Deleting a VLAN returns 409 with code `VLAN_NETWORK_SUBNET_CONFLICT` (VLAN and networks left unchanged) when untagging its networks would duplicate an untagged subnet in the same site. Unknown VLANs now return 404.
- Backup restore and legacy JSON migration reject invalid or conflicting network/allocation payloads before anything is wiped or written.
- Switch management-IP sync only uses the one network of the switch's site that contains the IP; if none or several match it is skipped, and old-IP cleanup removes only that switch's own marker allocation. The dashboard duplicate-IP warning now counts repeats only within a network.
- This is a bug-fix patch on top of 0.45.0 (main); it is not part of the 0.46 MCP work.

---

## [0.45.0] — 2026-10-22

### Added
- Switch management links (Issue #302): switches gain an optional `management_protocol` (`https` default, or `http`) and an optional `management_url` override (absolute http(s) URL, trimmed, max 2048 characters, no embedded credentials). Omitting a field on update preserves it; sending `null` for `management_url` clears the override. `management_ip` validation is unchanged. Create, update, duplicate, CSV/JSON import and export, and backups carry both fields; older backups and imports without them restore as HTTPS with no override, while unsafe values (e.g. `javascript:` URLs, credentials, unknown protocols) are rejected before anything is written. The fields are not searchable and are not exposed on public patch-panel/token views. The switch create/edit forms, detail page, switch cards and list show a management link (opens in a new tab with `noopener noreferrer`); the detail info bar uses a compact green external-link icon beside the management IP, and the overview link now sits in the top card-action toolbar. The toolbar remains available by keyboard focus and touch; viewers see the management link without admin actions. No management target is contacted by the server.

---

## [0.44.0] — 2026-10-19

### Added
- Custom device types (Issue #301): administrators can add named device types for IP allocations, rename them and deactivate them. The nine built-in types remain immutable and always available, but administrators can disable and re-enable them for new assignments in the settings. An unused custom type can be permanently deleted; a type still referenced by an allocation is refused with a usage count, so existing allocations never lose their category. Deactivating or disabling a type keeps existing allocations readable and editable, while new assignments are blocked. Names are trimmed, 1–100 characters and unique case-insensitively, and built-in names stay reserved. Custom types are stored by a stable ID, so renames never touch existing allocations. Viewers can read the list. Backups and inventory exports include custom types and the disabled built-in list; older backups restore both as empty lists.

### Changed
- Sidebar (Issue #305): the site selector uses less vertical space, keeping the sidebar compact on smaller screens. Existing actions and behavior are unchanged.
- Switch groups (Issue #306): clicking anywhere in a group header—including its empty space—now expands or collapses the group. The existing expand button, keyboard controls and drag handle keep their behavior; dragging a group does not toggle it.

### Fixed
- Subnet editing: the VLAN selector now offers **No VLAN** and saves the cleared association without changing the subnet's other fields.

## [0.43.0] — 2026-10-19

### Added
- Start site (Issue #298): each user can choose a preferred site that the app opens first. The preference is optional and defaults to Automatic (the last site visited in this browser for that account, then the first site by name). Admins can set it for any account; viewers can set it for their own profile, next to display name and language. A fixed preference always wins, while opening another valid site directly still works and updates only that browser's per-account history. An unknown or malformed site is rejected with a validation error and nothing is saved, and deleting a site resets the affected users to Automatic without touching their other settings. Backups include the preference: current backups round-trip it, older backups without the field restore as Automatic, and a backup that references a missing site is rejected as a whole.

## [0.42.1] — 2026-10-19

### Fixed
- IP allocation deletion (Issue #297): clears only the allocation references on linked ports, preserving reciprocal switch-port connections, display labels and other port settings. This also covers ports given an allocation through a partial API update while retaining a peer link.
- Saved VLAN and switch edits (Issue #299): closing the editor no longer warns about already-saved changes. Failed saves and new unsaved edits still trigger the discard warning.

## [0.42.0] — 2026-10-07

### Added
- Switch-port connections: when you reset a local Access port (not in a LAG) connected to its reciprocal Access counterpart, you can optionally also reset that counterpart. The option is unchecked by default and shows the target switch and port; checked, the counterpart is fully reset while its PoE, helper settings, port identity and the switch's VLAN list are kept. Trunk and LAG peers are not offered, by default the counterpart keeps its configuration, and LAG and bulk resets are unchanged.
- Switch-port connections: when you save an Access connection between two known switch ports and their statuses differ (one up, one down), a confirmation dialog offers to align them. It is not selected by default, so a normal save keeps exactly the status, link and VLAN changes in your draft; Cancel writes nothing and keeps the draft. If both ends are down, the dialog still offers to bring both up (optional); if both are up, no dialog appears. A new, not-yet-configured peer can take its known status without being forced into a mode or VLAN, and the existing optional Access/VLAN sync is unchanged. Trunk, LAG, unknown and disabled ports are never changed automatically, and these status-only updates reset nothing and keep other settings.
- Public switch view (QR scan): on phones the read-only port map is now shown horizontally above the unchanged port list. The existing public URLs, data and tokens are unchanged, and the desktop layout and port list are unchanged.

### Changed
- LAG-member port footers are easier to read on phones, with a subdued disabled Reset button and a struck-through label. A red notice under **LAG Group** explains that assignments are managed in the LAG editor; **Edit LAG** remains available.

### Fixed
- Viewer role (Data Management): the **Data Management** entry is no longer shown in the sidebar for viewers, and a direct visit to `/data-management` shows no page content for them. If an admin loses the role while the page is open, its content is hidden. Profile and settings remain available. The server-side permissions for ordinary exports, import-template download and entity export are unchanged.
- Viewer role (QR codes): viewers can now view the existing public-access QR code of a switch or patch panel and copy the link, download it as SVG or PNG, or scan it with an external phone camera. When no valid link exists (missing or revoked) a neutral notice is shown. Viewers still cannot create, regenerate or revoke links; admin controls are unchanged. The public URLs (`/p/<token>`, `/p/pp/<token>`) are unchanged, and the Patch Panels module toggle is still enforced.
- Switch-port connections (Issue #289): saving a reciprocal Switch-port **Access** connection now creates the peer link independently of the optional VLAN copy, and the overwrite warning now compares against the correct counterpart port, so the false "overwrite" warning for an already-correct counterpart no longer appears. Choosing a different, occupied peer still shows the overwrite warning. No schema, dependency, token or authentication changes.
- LAG member ports cannot be reset individually. Manage membership and peer mapping in the LAG editor instead; rejected resets leave both switches unchanged. LAG deletion and bulk reset behavior are unchanged.

## [0.41.0] — 2026-10-07

### Added
- Users: admins can manage accounts on the **Users** page: create a local account (the role defaults to Viewer), edit a local account's display name, role and language (the username cannot be changed), and delete any other account after confirmation. You cannot delete your own account, and the last local emergency admin cannot be removed or demoted.
- SSO accounts are managed by the identity provider and cannot be edited on this page; their roles follow provider mapping. Deletion remains possible with a warning: it does not revoke access at the identity provider, and the account may be recreated at the next permitted SSO sign-in. Deleting an account keeps its activity history but removes the author attribution.
- A created-date column helps tell accounts with the same display name apart without exposing provider identity. Viewers cannot access the admin user list or management API; their own profile settings are unchanged.

### Fixed
- Users: creating an account with an invalid request now returns a generic validation error (HTTP 400) instead of a server error.
- Users: the Role and Language options in the create and edit dialogs now open above the dialog and can be selected.
- Login: removed the extra network icon above the title; the ezSWM logo is kept.
- Roles: when a save is rejected because your role changed (403), the app now starts one fresh role check after that rejection instead of reusing an older role request that may still be running. Several rejections at the same moment share that one check and show a single notice. The older request keeps running but its answer is ignored, and logging out or in while a check is running is respected. A rejected change is never retried. Network errors or temporary server errors keep the last known role; an expired or invalid session still ends the session as before.
- Topology: node positions are now saved and restored by the switch ID instead of the visible switch name. Two switches whose names look identical in the graph because the label is shortened (for example the same long prefix) no longer overwrite each other's position when you drag them; each drag saves the positions of all nodes, and positions stay stable across successive moves and reloads. Appearance, dragging, permissions, Reset layout and export are unchanged.
- Layout templates: saving a template in the editor now keeps the existing block IDs when you edit, reorder or move blocks; a newly added block gets a new ID. Block IDs from older templates (any non-empty text) are accepted. If the template changed since the page was loaded (a block ID that no longer exists or belongs to another template), the save is rejected with a message to reload; duplicate block IDs in a request are rejected. Clients that send no block IDs, or empty ones, still get all-new IDs as before. If a template already contains duplicate stored block IDs, a save that sends block IDs is rejected with an error (nothing is repaired automatically); saving only name or description (no layout) is unaffected. Creating, importing and duplicating templates still assign new IDs.
- Port editor: saving a port now sends only the fields you changed. A metadata-only save (for example just the description) no longer turns untouched unset, empty or off values (port mode, device, connected port, MAC address, helper visibility) into defaults, and a save with no changes sends no request. A deliberate VLAN or port-mode change saves the mode and the access, native and tagged VLANs together (an unset mode becomes the mode shown in the panel); a connection change saves the connection fields together, and a VLAN change on a switch-linked port keeps the link and synchronizes the connected switch. For LAG members only the shared fields that actually changed (status, speed, VLANs, connection, helper settings) are propagated to the other members, never descriptions, MAC addresses or unchanged link details. Save is disabled until the panel has loaded its options, and text typed in the meantime is kept. Not changed: clearing the helper role back to Automatic is still ignored by the server. Cancel is now also reliable while the panel is still loading: after an earlier save, reopening a port and clicking Cancel without editing closes it without an unsaved-changes prompt, while a genuinely typed change still asks before it is discarded (Cancel keeps the draft, Leave discards it).
- Public port list: ports are now listed in a fixed default order (RJ45, SFP, SFP+, QSFP, management, console, then by unit and index). Uplink, tagged-VLAN and disabled-status badges no longer move ports within the list, the existing filters (including tech-only visibility) are unchanged, and with a LAG filter ports are still grouped by LAG name first, then ordered by type, unit and index. The physical port grid and the admin views are unchanged.
- Viewer role (Switch pages): the switch list, switch details, ports, LAG groups, switch creation, public access and QR print now match the existing read-only permissions. Viewers no longer see create, edit, delete, duplicate, bulk, LAG, switch-group, favorite, persisted-sort and public-token controls that the server rejects with 403. Ports and LAG groups open as read-only details (mouse and keyboard), and a direct link to the create page returns to the switch list. Browsing, search, details, ordinary exports, printing, local display preferences, own profile/language, local password change (current password required; not for OIDC accounts) and logout remain available; admins keep full access. The server continues to reject infrastructure writes for viewers.
- Viewer role (Sites and VLANs): the sites list, site creation and site dashboard and the VLAN list, VLAN creation and VLAN detail pages no longer show the create, edit and delete controls that the server rejects with 403. Direct links to the site or VLAN create pages return to the nearest list with a view-only notice before any form appears. VLAN details and the VLAN panel stay readable, with their associated networks and navigation links, and local sorting and filtering are unchanged. On the site dashboard only the network-creation hint and the empty-state switch-creation action are hidden; read links stay. If an admin loses the role while editing, an open site editor is closed and a site or VLAN draft is discarded, an open VLAN panel stays read-only (its edit and delete state is dropped), and the first rejected request (403) refreshes the role once, shows a single notice and is not retried.
- Viewer role (Networks and IP addresses): the network list, network creation and network detail pages and the IP address overview no longer show the create, edit, delete, add and network-move controls that the server rejects with 403. Direct links to the network create page return to the network list with a view-only notice before any form appears. Network details (subnet information and utilization) stay readable, IP allocation rows and IP range rows open as read-only inspectors with a Close button, and the IP address table opens read-only labelled details; local filtering and sorting are unchanged. If an admin loses the role while an allocation, range or network editor is open, edit drafts and delete state are discarded, the open inspector stays read-only, and the first rejected request (403) refreshes the role once, shows a single notice and is not retried. A network reload that finishes after the role was lost no longer leaves a permanent loading spinner.
- Viewer role (Patch panels and layout templates): the patch panel list and details and the layout template list, details, creation and editing pages no longer show the create, edit, delete, duplicate and public-link management controls that the server rejects with 403. Patch panel sockets open as labelled read-only inspectors by mouse, keyboard or touch with a Close button. Direct links to template creation (including import and clone) and template editing return to the template list or detail page with a view-only notice before any form, library or editor is shown. Admins keep the side toggle (clicking the active L or R again clears it) and public-link management; a valid public patch panel link is still readable without signing in. Ordinary patch panel printing is unchanged. If an admin loses the role while a socket or template editor is open, the first rejected save (403) refreshes the role once, shows a single notice, is not retried, and the editor falls back to the read-only view without a save prompt.
- Viewer role (Topology): viewers can read the topology, pan, zoom and fit the view, and select a switch to see a read-only detail panel with its connections; nodes cannot be dragged, the Reset layout button is not shown, and no layout is saved. Admins keep native drag autosave of node positions (saved shortly after a drag) and Reset layout, which deletes the saved layout without a confirmation. If an admin is demoted on the server while a page is still open, a drag save sent after that is rejected once (403) without retry, one notice is shown and the saved layout stays unchanged; once the page learns the new role it becomes view-only and queued saves are cancelled, while a request that was already sent cannot be cancelled afterwards. The dragged node may stay at its unsaved position on screen until the page is reloaded. Node clicks now use the graph library's movement filter, which separates a normal click from a drag release.
- Topology: Reset layout now blocks new position saves while a reset is in progress: queued saves are cancelled and an in-flight save is awaited before the layout is deleted, so a save can no longer recreate the layout right after a reset.
- Docker: the build context now excludes the local `.slim/` planning folder. The `.slim/` rule sits before the `!.env.example` exceptions in `.dockerignore`, so the exceptions stay last as the existing test requires.
- Role changes: if an admin is demoted to viewer while a port editor is open, the next save is rejected once by the server (403) without retry, the editor becomes read-only with a single notice, and nothing is saved. A delayed session refresh can no longer bring a user back after logout.
- Settings and Data Management: admin-only writes and secret reads (general settings, OIDC configuration and check, backup download and restore, import) now handle a lost admin role once: the first rejected request (403) refreshes the role, shows a single notice and is not retried; the admin parts disappear and the page falls back to Account or Export. Late file or OIDC responses and a held backup/import file read are ignored after the role is lost, and not-yet-started restore/import requests are blocked once the interface confirms the role loss, and your own unsaved account and password edits stay protected by the leave confirmation. Backup and restore stay admin-only and exports (which can include public tokens) are unchanged.
- Settings: saving your own profile (display name, language) now refreshes the signed-in user through the normal session refresh, so the header name and language update after a successful session refresh, without console warnings.
- QR print: viewers can print an existing, valid public-access QR code; if the link is missing or revoked, the QR code is omitted with a notice and no link is created or reactivated. Public pages are unaffected.
- The stored language preference (EN/DE) is now applied on a full page load without error.
- Opening a switch, site or network by its UUID link now redirects to the slug URL during server rendering as well (the session cookie is forwarded), which removes a breadcrumb hydration mismatch on the switch UUID link.

### Changed
- Site dashboard: on phones and compact widths (up to the small breakpoint) the four KPI cards at the top now show in two columns (2×2) instead of one column. Tablet and desktop layouts and the full-width panels are unchanged.
- Documentation: user guides (EN/DE) describe the view-only Switch interface and its current limits; stale "future Viewer role / all users are admin" wording in the architecture and specs was corrected. Server permissions and exports (which can include public tokens) are unchanged.

## [0.40.1] — 2026-10-05

### Changed
- Documentation: project instructions, architecture and specs now describe the current SQLite/Prisma persistence; JSON files remain only exchange/compatibility formats (backups, import/export, legacy migration input); array/object fields are serialized as JSON inside SQLite columns.
- Documentation: the English and German FAQ now state the real password-recovery limitation and describe a safe backup with the container stopped.
- Documentation: the README logo is centered horizontally and approximately vertically on GitHub.
- Documentation: the release history was backfilled for 0.34.0 through 0.40.0 in the English and German changelogs.
- Patch Panels: the socket side (L/R) in the socket edit form is now chosen with visible L (green) and R (blue) buttons instead of a dropdown; only one side can be selected, and clicking the selected button again clears only the side (hint: "Click again to clear the selection.").
- Project process: every push to Git must add a meaningful entry under `[Unreleased]` in `CHANGELOG/en.md` and `CHANGELOG/de.md`; on a version bump the applicable entries move under the new version heading.

---

## [0.40.0] — 2026-10-05

### Added
- OIDC / SSO login: standard OpenID Connect Authorization Code flow with PKCE (S256), with state, nonce, ID-token signature, issuer and subject validation. A provider that advertises only symmetric signing algorithms (e.g. HS256) is not supported. Accounts are not linked by username or email, and the local emergency admin remains available.
- SSO roles and groups are re-evaluated on every SSO login; the Viewer role is read-only for infrastructure data. OIDC settings are configured by admins under Settings, including a connection check and an optional provider name on the login page.
- Admin-only read-only Users page showing username, display name, role and whether the account is local or OIDC.
- Port speed `40G` (QSFP) with NetBox `40gbase-x-qsfpp` mapping; new defaults include 40G.

### Changed
- Settings: Basic and optional-feature settings (Patch Panels, Switch Groups) are saved with a single Save action. The Account page shows an OIDC-managed notice for SSO users. The login page shows the local form first with SSO below. Consistent UI polish and sidebar logo spacing.
- Backups: the full JSON backup now round-trips Patch Panel data (panels, sockets, public tokens) and stores an OIDC client secret only in encrypted form and does not include the OIDC encryption key. Backups still contain password hashes and public access tokens, so treat them as secret.
- New optional environment variables `PUBLIC_BASE_URL` (callback origin) and `OIDC_ENCRYPTION_KEY` (needed only to store a confidential client secret; public clients work without it).

---

## [0.39.0] — 2026-09-30

### Added
- Switch Groups: switches can be organized into site-scoped groups with a grouped view on the switches page, an assignment menu, and a group manager. The feature is enabled by default and can be turned off in Settings; stored groups and assignments are kept and restored when it is re-enabled. The API reference documents the new group endpoints.

---

## [0.38.0] — 2026-09-23

### Added
- Networks can be excluded from the dashboard and subnet utilization figures with a new per-network option (default: included). Adds a database migration.

---

## [0.37.2] — 2026-09-13

### Fixed
- Switch detail: after renaming a switch, the page URL now follows the new slug so follow-up edits no longer target the old address and fail.

---

## [0.37.1] — 2026-09-08

### Changed
- Documentation: refreshed the API reference.

---

## [0.37.0] — 2026-09-08

### Added
- Patch Panels: each panel can have one revocable, read-only public link that authenticated users can generate, copy and revoke, plus a public panel page and a print view.

---

## [0.36.0] — 2026-09-05

### Added
- Optional standalone Patch Panels (disabled by default, enabled in Settings): 12/24/48-port panels with optional left/right remote-side information, outlet number, location and tested status. Panels are listed per site or across all sites and appear in search; data is retained when the feature is turned off. Adds a database migration.

---

## [0.35.4] — 2026-09-04

### Fixed
- Switch print layout: denser port grid so more ports fit on a printed page.

---

## [0.35.3] — 2026-09-03

### Fixed
- Switch print layout: more compact printed layout.

---

## [0.35.2] — 2026-09-03

### Fixed
- QR sticker print layout standardized.

---

## [0.35.1] — 2026-09-02

### Fixed
- Bulk port editor: the status control now uses the same Up/Down/Disabled button style as single-port editing, with a separate "No change" state that leaves status untouched.
- Documentation: added RTK command guidance for contributors.

---

## [0.35.0] — 2026-09-02

### Added
- Port editing: the status selector is now an exclusive Up/Down/Disabled button group instead of a dropdown.

---

## [0.34.3] — 2026-09-01

### Fixed
- Switch edit: clearing optional text fields (model, manufacturer, serial, location, rack position, management IP, firmware, notes) now persists the cleared value instead of keeping the old one.

---

## [0.34.2] — 2026-08-31

### Fixed
- Switch edit: changing the layout template or stack size now shows a confirmation dialog listing the ports that would be removed, so ports are no longer deleted unexpectedly.

---

## [0.34.0] — 2026-08-31

### Added
- Docker startup now creates a pre-upgrade SQLite backup (database plus WAL/SHM files) under the data directory's `backups/` folder when the app version changes, keeps the newest five, and stops before migrations if the backup fails.
- Switch, port and LAG updates are now protected against concurrent edits (conflicts return a clear 409), switch deletion and regeneration clean up port connections and remote LAG references consistently, and bulk port updates reject missing or foreign targets atomically.

---

## [0.33.0] — 2026-08-02

### Added
- LAG duplicate: remote switch can now be selected when duplicating a LAG, so a replacement switch can be chosen instead of copying the original remote link. The remote section, port mapping, and conflict warnings are all visible in duplicate mode.
- LAG create/duplicate: port status (up/down/disabled) can now be set for all member ports simultaneously — both local and remote when a remote switch is selected.
- Helper view (mobile): connected ports are now visually highlighted with an emerald left border and emerald connection text, making linked ports easy to spot at a glance.
- Layout template creation: port blocks can now be reordered using up/down buttons during template creation, matching the behavior already available in the edit view.

### Fixed
- Helper view (mobile): port sorting no longer interleaves types randomly. Ports are now grouped by type (RJ45 → SFP → SFP+ → QSFP → Management → Console) within each usage category, so the list reads in physical-panel order.

---

## [0.31.4] — 2026-07-14

### Changed
- Dependency maintenance release: updated Nuxt i18n, marked, and development tooling after CI validation. The nanoid major update remains separate for explicit review.
- Publishing this version refreshes the Docker release tags `latest`, `0.31.4`, and `0.31`.

---

## [0.31.0] — 2026-06-26

### Added
- Layout template editor: port blocks can now be reordered by dragging (grab the handle on the left) or using the up/down buttons in the block header. The new order is saved as part of the template and reflected everywhere the template is used.

---

## [0.30.2] — 2026-06-26

### Fixed
- Device library import: ports with `poe_mode: pd` (Powered Device / PoE input) are no longer incorrectly tagged as PoE PSE ports. Affected the MikroTik CRS326-24G-2S+RM, where `ether1` is the switch's own power input and was causing all 24 ports to appear as "PoE Passive 24V".

---

## [0.30.1] — 2026-06-19

### Fixed
- LAG groups: the remote-port target dropdown now groups ports by type (copper, then fibre/uplink, then console/management) instead of interleaving each block's first port, so the list reads in physical-panel order.
- Layout templates: the PoE dropdown no longer fails to open when a block has no PoE type set (caused by an empty-string value incompatible with Nuxt UI v4 USelect); a "None" option is now shown and selected by default.

---

## [0.30.0] — 2026-06-16

### Changed
- The app layout now uses the standard Nuxt UI dashboard components. It looks the same, but the sidebar's collapsed state is remembered across reloads, the mobile menu opens as a slide-over, and the header search is left-aligned.

---

## [0.29.2] — 2026-06-18

### Fixed
- LAG groups: the remote-port target dropdown no longer lets you pick the same remote port for two local ports, and the ports are now listed in natural order (by unit/index).
- LAG groups: clicking Save with an empty name now shows the required-field error instead of silently doing nothing.

---

## [0.29.1] — 2026-06-16

### Fixed
- Marking a switch as a favourite from the switch list no longer fails silently. The request used the per-site slug without a site context and returned 404; it now uses the switch's unique ID.

---

## [0.29.0] — 2026-06-15

### Added
- Language switcher in the header (top right) to toggle between English and German at any time. Your choice is saved to your profile and persists across reloads and devices.

### Changed
- The unsaved-changes confirmation now applies consistently to every editing side panel — switch and port editing, bulk port edits, LAG groups, IP allocations and ranges, networks, VLANs and sites. Closing a panel with unsaved changes (clicking outside, Escape, or Cancel) prompts you first.

---

## [0.28.0] — 2026-06-15

### Added
- Confirmations (resetting a port, overwriting a LAG connection, leaving a page with unsaved changes) now use in-app dialogs instead of native browser pop-ups.

### Fixed
- Resetting a port now fully clears its configuration and connection and severs the link on both ends, instead of leaving a stale back-link on the peer switch.

---

## [0.27.2] — 2026-06-13

### Fixed
- Port and LAG actions on a switch reached via a slug URL no longer hit the wrong switch or return 404. Per-site slugs (unique per site, not globally) are now disambiguated using the site context.

---

## [0.27.1] — 2026-06-13

### Fixed
- Editing ports and LAG groups on a switch opened via its slug-based URL now works. The endpoints resolve the slug to the switch's ID before applying changes.

---

## [0.27.0] — 2026-06-13

### Added
- Switch-list filters (location, role, tags) are now scoped to the current site, each filter has its own reset button, and the filter controls show icons.

---

## [0.26.1] — 2026-06-11

### Fixed
- Removed the duplicate "required" asterisk that appeared on some form-field labels.

---

## [0.26.0] — 2026-06-11

### Added
- Import devices from the NetBox device library directly in the switch quick-create modal. Selecting a template auto-fills the manufacturer and model (editable; manual changes lock the field).

---

## [0.25.6] — 2026-06-11

### Fixed
- Changelog modal now works correctly in the production Docker image. The CHANGELOG files were bundled (after the v0.25.5 path fix) but read from the wrong Nitro storage namespace (`assets:server` instead of `assets:changelog`), so the API still returned an empty list.

---

## [0.25.5] — 2026-06-11

### Fixed
- Changelog modal now shows release notes in the production Docker image. The CHANGELOG files were not being bundled into the server build because the asset path was resolved relative to the Nuxt `app/` directory instead of the project root.

---

## [0.25.4] — 2026-06-11

### Fixed
- IP range rows in the subnet detail view now display the address range in a uniform style, matching regular allocation rows. The IP count is now shown as a colour-coded badge matching the range type (DHCP, static, reserved), replacing the previous small grey text.

---

## [0.25.3] — 2026-06-10

### Fixed
- IP allocations and ranges no longer appear empty when navigating to a subnet via its slug-based URL. The allocation and range API endpoints now correctly resolve the network slug to its UUID before querying child records.

---

## [0.25.2] — 2026-06-10

### Fixed
- Changelog modal no longer shows "unavailable" for logged-in users. The `/api/changelog` and `/api/version-latest` endpoints are now public (no auth token required), matching how the changelog is used before and after login.

---

## [0.25.1] — 2026-06-10

### Fixed
- Fixed Docker startup crash loop after Prisma 7 upgrade: `prisma.config.ts` was missing from the runtime image, causing `prisma migrate deploy` to fail with "datasource.url property is required".

---

## [0.25.0] — 2026-06-10

### Changed
- Upgraded Prisma ORM from 6.18 to 7.8. The database engine now uses the `better-sqlite3` driver adapter instead of the legacy binary engine. Performance and compatibility are equivalent; no data migration is required.

> **Breaking change for source builds:** The `DATABASE_URL` in `.env` is now resolved relative to the repository root (where `prisma.config.ts` lives), not relative to the `prisma/` folder. If you run ezSWM from source and have a custom `DATABASE_URL` path in `.env`, update it accordingly. The default path changes from `file:../data/db.sqlite` to `file:./data/db.sqlite`. Docker deployments using the pre-built image are not affected.

---

## [0.24.2] — 2026-06-10

### Fixed
- Removing a tag from a switch in the edit form now works correctly. Previously the tag was not removed when saved if it was the last tag on the switch.

---

## [0.24.1] — 2026-06-10

### Fixed
- Backup export and restore now work correctly. Previously, restoring a backup always failed because sites were missing from the exported file, causing a database error on import.

---

## [0.24.0] — 2026-06-06

### Changed
- The in-app changelog (click the version number in the sidebar footer) now shows a short, human-readable description for each version instead of a raw list of pull request titles. Available in German and English, matching your UI language setting. Works offline — no internet connection required to view the changelog.

---

## [0.23.4] — 2026-06-05

### Fixed

- Switch and subnet detail pages now load correctly when two different sites share the same short name for a device or subnet (e.g. both have a switch called "sw-core"). Previously the page would show a 404 in that situation.

---

## [0.23.3] — 2026-06-05

### Fixed

- The one-time upgrade migration from 0.21 could silently discard IP allocations without any log message or warning. The count shown in the startup log is now accurate and reflects what was actually saved. Any rows that could not be imported are listed individually with a reason.

### Added

- If your install was affected by the silent-discard bug, a new recovery tool can restore the missing allocations from the original backup automatically. Run it in dry-run mode first to see what would be recovered, then with `?apply=1` to actually restore. Requires admin access.

---

## [0.23.2] — 2026-06-05

### Fixed

- Saving changes to a site, switch, or subnet — and deleting them — now works correctly when navigating via the readable URL (e.g. `/sites/main-office`). Previously these actions returned a "not found" error even though the page itself loaded fine.

---

## [0.23.1] — 2026-06-05

### Fixed

- Creating a new subnet, VLAN, or switch from within a site's readable URL (e.g. `/sites/main-office/subnets/create`) no longer shows a server error. The form now submits correctly.

---

## [0.23.0] — 2026-06-05

### Added

- Switches and subnets now have readable URLs, just like sites. You'll see addresses like `/sites/main-office/switches/core-01` and `/sites/main-office/subnets/management` instead of long UUID strings. Old bookmarks redirect automatically.
- All navigation links, search results, breadcrumbs, and dashboard favorites have been updated to use the new address format.

### Fixed

- If you upgraded from 0.21 to 0.22, some URLs may have gotten placeholder-style short names (e.g. `saarlan-839425`). These are now automatically cleaned up to proper readable names on startup — no manual action needed.
- Renaming a site, switch, or subnet now correctly updates the URL as expected. A previous edge case caused the old URL to stick if you opened the edit form without changing the name.

---

## [0.22.2] — 2026-06-04

### Changed

- Renaming a site, switch, or subnet now also updates its URL. If you rename "Main Office" to "HQ", the URL changes from `/sites/main-office` to `/sites/hq` automatically. Old UUID-based bookmarks (the long-ID form) continue to redirect as before.

---

## [0.22.1] — 2026-06-04

### Added

- Site URLs are now human-readable: `/sites/main-office` instead of `/sites/2b917665-…`. All navigation links have been updated. If you have old bookmarks with UUID-based URLs, they redirect automatically to the new form.
- API filters for switches, subnets, VLANs, and search now accept either the site name-slug or the UUID — both work.

---

## [0.22.0] — 2026-06-04

### Added

- Sites, switches, and subnets now each have a short URL-safe name (slug) generated automatically from their display name. This is the foundation for the readable URLs rolled out in 0.22.1 and 0.23.0. Existing records were migrated automatically.

---

## [0.21.3] — 2026-06-04

### Added

- Import, backup restore, and activity-log undo are fully working again. These features were temporarily unavailable after the 0.21 storage upgrade. The Data Management page is back to full functionality.

---

## [0.21.0] — 2026-06-03

### Changed

- Data is now stored in a SQLite database instead of JSON files. The switch happens automatically on first startup: existing data is migrated, cross-references are preserved, and the original JSON files are kept as a backup archive. If the migration encounters an error, your JSON files are left untouched so you can restart safely.
- Deleting a subnet now atomically removes its IP allocations. Concurrent changes no longer risk overwriting each other.

> **Note:** After upgrading, existing bookmarks to specific sites, switches, or subnets will need to be updated once — the internal IDs changed during migration. Names and all other data are unchanged.

---

## [0.20.x and earlier]

See [GitHub Releases](https://github.com/slgfire/ezswm/releases) for details on versions before 0.21.
