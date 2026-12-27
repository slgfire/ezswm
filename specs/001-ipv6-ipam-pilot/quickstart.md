# Quickstart: Verify the IPv6 IPAM Pilot

**Status: PLANNED.** Runnable only after implementation. The pre-pilot baseline (T001/T002) and the expected-red parser test (T005) are recorded in `verification.md`; no pilot check below has been run;
record results in `verification.md`, never claim green for unrun steps.

## 0. Rules for every run

- Work on branch `feat/001-ipv6-ipam-pilot`; no commit/push as part of verification.
- **Heavy-job gate (where `openchamber-heavy` is required)**: run `openchamber-heavy wait
  "short label"`, then run `openchamber-heavy claim TICKET -- EXECUTABLE ARGS` with the
  returned ticket before starting builds, test suites or stands. Keep the claimed job in
  the foreground for its lifetime. The commands below show the underlying jobs.
- Isolated state only. Never use `./data`, port 3000, or the ports reserved by
  `scripts/e2e.mjs` (3000, 3101, 3114, 50675, 50676); keep the runner defaults
  3105/3106 free for `pnpm test:e2e`. This document uses **3107** (dev stand) and
  **3108** (Compose), bound to `127.0.0.1`. Check first: `ss -ltn | grep -E ':(3107|3108)\b'`
  must print nothing; otherwise pick other free ports 1024-65535 outside the reserved set.
- Scratch root (same pattern as `scripts/e2e.mjs`, which uses `/tmp/opencode`):

```bash
mkdir -p /tmp/opencode && export S=$(mktemp -d /tmp/opencode/ezswm-ipv6-XXXXXX)
chmod 700 "$S"; mkdir -p "$S/dev-data"
export JWT_SECRET=$(openssl rand -hex 32)     # random, dev only, never committed or logged
```

- Use RTK for shell commands (`rtk pnpm …`). Fixture prefix: `2001:db8::/32`.

## 1. Static and targeted tests (see §0 before test runs)

```bash
rtk pnpm install --frozen-lockfile
rtk pnpm lint
rtk pnpm vitest run tests/ipv6.test.ts tests/ipv6Networks.test.ts \
  tests/scopedNetworkStorage.test.ts tests/scopedNetworkRepositories.test.ts \
  tests/dataRestore.test.ts tests/ipv4.test.ts
```

(`tests/ipv6*.test.ts` are created by the implementation tasks; the other files are
the existing IPv4 baseline and must stay green unmodified.) Expected: all pass; new
tests cover every fixture in `contracts/api.md` and `spec.md` Edge Cases, trigger
behavior (NULL-safe VLAN, `::/0`, legacy IPv4 duplicates untouched), transaction
race (one winner), VLAN-delete untag guard, writer guards, backup `sqlite-v1`/`v2`
selection and restore validation (including rejection with unchanged DB).

Heavy (claim the ticket first): `rtk pnpm typecheck` and the full unit suite `rtk pnpm test`.

## 2. Build and dev stand (heavy; claim the ticket first)

```bash
rtk pnpm build
export DATA_DIR="$S/dev-data" NUXT_DATA_DIR="$S/dev-data" DATABASE_URL="file:$S/dev-data/db.sqlite"
export NUXT_JWT_SECRET="$JWT_SECRET" NUXT_PUBLIC_BASE_URL=http://127.0.0.1:3107
rtk pnpm exec prisma migrate deploy            # same step scripts/e2e.mjs runs per DB
rtk pnpm dev --host 127.0.0.1 --port 3107      # stop with Ctrl-C after manual checks
```

From another shell, `curl -fsS http://127.0.0.1:3107/api/health` must report `database_ok: true`.
Expected: no build error; no browser or server console errors. Create the first admin
through the UI on the empty DB (as `scripts/e2e.mjs` does for its disposable servers).
`pnpm test:e2e` is the preferred automated route and builds/serves its own isolated
instances; the dev stand above is only for manual §5-§8 checks. Delete `$S` afterwards.

## 3. Disposable E2E (heavy; claim the ticket first)

```bash
rtk pnpm test:e2e:selfcheck
rtk pnpm test:e2e
```

`scripts/e2e.mjs` builds once, creates fresh disposable SQLite DBs and loopback ports
(3105/3106 default) and never touches production data. The e2e specs extended for
this pilot add IPv6 create/assign/reject/viewer scenarios under `tests/e2e/`;
IPv4 specs (`crud-networks.spec.ts` etc.) run unchanged. Evidence not duplicated
by Vitest: real browser flows, en/de rendering, viewer UI, hidden range/next-free
controls.

## 4. Compose (heavy; claim the ticket first; `AGENTS.md` requires build + up)

`compose.dev.yaml` hard-codes `container_name: ezswm-dev` and mounts `./data`; running it
as-is could collide with an existing instance or its data. Use a scratch copy and never
touch an existing container:

```bash
REPO=$(git rev-parse --show-toplevel); mkdir -p "$S/compose/data"
export COMPOSE_PROJECT_NAME="ezswm-ipv6-$(basename "$S" | tr '[:upper:]' '[:lower:]')"
sed -e "s#^\(\s*build:\).*#\1 $REPO#" \
    -e '/container_name:/d' \
    -e "s#image: ezswm:dev#image: $COMPOSE_PROJECT_NAME:verify#" \
    -e "s#- \"\${PORT:-3000}:3000\"#- \"127.0.0.1:3108:3000\"#" \
    -e "s#- ./data:/app/data#- $S/compose/data:/app/data#" \
    "$REPO/compose.dev.yaml" > "$S/compose/compose.yaml"
grep -nE 'build:|image:|container_name|3108|/app/data' "$S/compose/compose.yaml"   # review before use
export PUID=$(id -u) PGID=$(id -g)
rtk docker compose -f "$S/compose/compose.yaml" build --no-cache
rtk docker compose -f "$S/compose/compose.yaml" up
```

Expected: image builds; `prisma migrate deploy` applies in `docker-entrypoint.sh`. From a
second shell check `curl -fsS http://127.0.0.1:3108/api/health` for `database_ok: true`.
Stop and start the same scratch project to check persistence, then run `down` against
the same file and project before removing the scratch directory. Abort if port 3108 is
occupied or the generated mount, port and build paths do not match the scratch plan.

## 5. Manual acceptance on a stand (browser/operational observations, disposable DB)

Logic, rejected inputs, duplicates and concurrency are planned to be proven by automated tests
(`plan.md` Verification Matrix, owner: Vitest `tests/ipv6*.test.ts`). This section does **not**
replay rejected, concurrent or duplicate fixtures; it records only what a browser or an
operator must observe on a running stand. Numbering 1-13 is kept for task traceability.
If the e2e runner (`scripts/e2e.mjs`) supports it, capture focused browser evidence
(screenshot or trace of the observed state) per step; otherwise write the observation in
`verification.md`.

As admin in an empty site (with one VLAN in that site), loopback stand only:

1. Create `2001:db8:10::/64` in the UI; it is listed as such; reload and restart the stand: unchanged (US1).
2. Duplicate network: covered by Vitest; observe only that the duplicate error text is shown localized in the form (one sample).
3. Host-bit normalization (`2001:db8:10::5/64` shown as `2001:db8:10::/64`): covered by Vitest; no manual replay.
4. Overlap/scope variants: covered by Vitest; no manual replay.
5. Boundary prefixes (`::/0`, `/128`): covered by Vitest; observe only that the `::/0` network renders in the list.
6. Assign `2001:db8:10::10` and save `2001:0DB8:0010:0000:0000:0000:0000:0011` with hostname `pilot-host` in the UI: list shows `2001:db8:10::11` once, also after a restart; edit a descriptive field of an existing IPv6 allocation in the UI (the form omits address/network; FR-016) and observe it saved.
7. Rejected fixtures: covered by Vitest (before/after DB equality). Observe in the browser one out-of-prefix and one IPv4-into-IPv6 rejection, on both the subnet page and the site-wide allocation form (explicit IPv6 network kept on mismatch), message shown in en and de.
8. Concurrent duplicate: covered by the Vitest repository race; not replayed manually.
9. Viewer: log in as viewer; lists/details readable and no write control succeeds (UI observation).
10. IPv6 network UI: no range, next-free, utilization or calculator control is visible (UI observation; API 400s are Vitest).
11. VLAN delete preview: in the UI, a VLAN whose delete would duplicate an IPv6 prefix shows the existing blocker list and delete is refused (observe once; the code and no-change assertion are Vitest).
12. Language switch en/de: new labels/errors translated (SC-006; key parity is Vitest, this is visual).
13. Dashboard: IPv4 utilization numbers unchanged by IPv6 data; inventory counts include IPv6 (observe values).

Early demo (optional): loopback only, disposable DB, create/list/assign only; no transfer
and no undo (see `plan.md`).

## 6. IPv4 regression (US4 / SC-002)

Reuse the retained T001 baseline evidence (`verification.md`, incl. C1/C2/C3) as the pre-pilot side; do not rerun the baseline and do not claim evidence it lacks. Run only the final pilot replay (T077), starting from a scratch clone of the retained T001 real SQLite DB before migration, and compare against the T001 results (excluding version labels and timestamps): list/detail, create `192.0.2.0/24`, assign
`192.0.2.10` and repeat (duplicate), DHCP range `192.0.2.100–.110` create/edit/delete,
switch management IP `192.0.2.20` sync, invalid input (`192.0.2.256`, `192.0.2.0/33`,
outside address) messages, search by saved IPv4, entity export + reimport, restore of
a pre-pilot `sqlite-v1` backup into a disposable copy. Add IPv6 data afterwards;
IPv4 entries stay accessible and searchable. Add an IPv6 `::/0` network and confirm
switch IPv4 matching and uniqueness results are unchanged. Explicitly compare: C1 rejection statuses and no-write logical snapshots; C2 raw JSON import with the same explicit VLAN/network ID remaps; C3 endpoint-level role outcomes (admin/viewer) and logical restore equality (not byte equality). Also compare, pre-pilot vs pilot, the IPv4 next-free result (`GET /api/networks/:id/free-ips` on `192.0.2.0/24` before and after the range/assignment steps) and (SC-005) the role list (existing roles `admin`/`viewer` only; no new role in the pilot build).

## 7. Backup/restore (disposable copies only)

Use `GET /api/backup/export` for the full backup; `GET /api/data/export` is only an inventory JSON (not a full backup, not per-entity).

1. IPv4-only data → export → `schema` is `sqlite-v1`, no `address_family` in rows.
2. Add IPv6 data → export → `sqlite-v2`, contains the IPv6 networks and allocations; restore
   into a fresh disposable DB → 200, identical IPv6 content and IPv4 content matching
   the shipped restore behavior, including valid IPv4 CIDR normalization. This mixed
   round-trip assumes the IPv4 data meets the existing uniqueness restore constraints.
3. Corrupt copies (non-canonical IPv6, duplicate key, address
   outside parent; IPv6 prefix mislabeled family 4 in `sqlite-v2`; a `sqlite-v2` network without
   `address_family`; IPv6 prefix/address or `address_family: 6` in a `sqlite-v1`/schema-less file)
   → existing restore 400 envelope, DB unchanged. Separately, a `sqlite-v1` file containing
   genuine malformed IPv4 text (e.g. `10.0.0.256/24`) is not rejected for being IPv6 and that
   text stays unchanged.
4. Import the `sqlite-v2` file into a pre-pilot build → rejected with "Unsupported
   backup schema" (confirms no silent loss). Not promised: in-place downgrade. Rollback = restore the pre-upgrade copy on the old
   build; never point an old build at an upgraded DB.
5. Per-entity export (`GET /api/export/networks` and `allocations`, JSON and CSV): IPv4-only
   data → identical to the pre-pilot output, no extra header. With IPv6 records present →
   only IPv4 rows with unchanged keys (no `address_family`) and header
   `X-Export-Omitted-IPv6: networks=<n>,allocations=<m>`; the Data Management UI is unchanged
   (no warning); the docs point to `/api/backup/export`. Entity import of a file containing an IPv6 prefix → 400, nothing written.

## 8. Five-admin session (SC-003/SC-004)

Five admins, separate empty test sites, task card: create `2001:db8:10::/64`,
assign `2001:db8:10::10`, find it again (≥4/5 within 5 minutes unassisted). Then try an
out-of-prefix and an IPv4 address in a prepared IPv6 network; ≥4/5 name both reasons
from the messages. Record counts and observations in `verification.md`.
Owner: product owner / human acceptance (not automatable).
