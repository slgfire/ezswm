# CLAUDE.md - ezSWM

## Mission

Build a modern NetBox-style infrastructure tool for switch and IP
management.

Scope:
- Switch inventory
- Port documentation
- Switch port visualization
- VLAN-based network documentation
- IP allocation management
- IP range management
- Network topology visualization

---

## Read first

Before starting any task read:

- .ai/STRATEGY.md
- .ai/ARCHITECTURE.md
- .ai/MIGRATION_STATUS.md
- .ai/specs/SPEC_DATA_MODEL.md
- .ai/specs/SPEC_BACKEND.md
- .ai/specs/SPEC_FRONTEND.md
- .ai/specs/SPEC_INFRASTRUCTURE.md

These documents define roadmap, architecture, specifications and current state.

---

## Non-Negotiable Rules

This project is a clean start.

Do NOT:
- reuse broken prototypes
- patch legacy implementations
- refactor unknown code without understanding it

Codebase rules:

- Prompts may be German
- Code, comments, UI and documentation must be English
- Use Nuxt 4.x
- UI built with Nuxt UI v4
- Primary persistence: SQLite via Prisma (no external database service)
- The earlier "no database / JSON storage only" rule is historical and
  superseded by the SQLite/Prisma implementation (`prisma/schema.prisma`,
  `prisma/migrations/`, `server/db/client.ts`)
- JSON files remain only as exchange/compatibility formats: backups
  (`schema: "sqlite-v1"`), CSV/JSON import/export, layout-template
  export/import, and the one-shot legacy JSON → SQLite migration input.
  Separately, array/object fields are stored as JSON strings inside SQLite
  columns (serialised in repositories); that is not JSON file storage

Persistent storage path:

`/app/data` (SQLite database `db.sqlite` plus WAL files, pre-upgrade
backups, and archived legacy JSON files; `DATABASE_URL` points at the
database file, `DATA_DIR` at the directory)

---

## Technology Stack

Use exactly:

- Nuxt 4.x
- TypeScript (strict mode)
- Nuxt UI v4
- Nuxt i18n
- Tailwind CSS (via Nuxt UI)
- Zod (request validation)
- bcrypt (password hashing)
- jsonwebtoken (JWT)
- nanoid (ID generation)
- Prisma (`prisma`, `@prisma/client`, `@prisma/adapter-better-sqlite3`)
  with SQLite (`better-sqlite3`)
- Docker
- docker-compose

Dependencies must be pinned exactly. No `^`, no `~`, no `latest`.

Commit the lockfile.

---

## Versioning

Follow semver for the `version` field in `package.json`:

- **Feature** (new, backwards-compatible functionality) → minor bump (e.g. `0.18.11` → `0.19.0`)
- **Bug fix** → patch bump (e.g. `0.19.0` → `0.19.1`)
- **Breaking change** → major bump

Bump the version in the same PR as the change. Merging to `main` triggers
`.github/workflows/release-tag.yml`, which creates the `v<version>` git tag
and a GitHub release automatically — the `package.json` version is the
single source of truth for the released tag.

Only edit the version in `package.json`. `nuxt.config.ts` reads it from
`process.env.npm_package_version` (and the sidebar reads it from there), so
do not hardcode the version anywhere else.

### Changelog

`CHANGELOG/en.md` and `CHANGELOG/de.md` are the release history (shown in
the app's changelog modal and on the docs release-notes pages
`docs/release-notes.md` / `docs/de/release-notes.md`, which include them).

- Before every push to Git, add a meaningful entry for the change under
  `## [Unreleased]` (Added / Changed / Fixed) in both files, in the same
  PR. Do not duplicate an entry for the same change; update it instead.
  Documentation-only and process changes are recorded too.
- On a version bump, move the applicable `[Unreleased]` entries under a
  new `## [x.y.z] — YYYY-MM-DD` heading in the same PR. Entries for
  changes that are not part of the release stay under `[Unreleased]`.
- The changelog parser ignores non-semver headings, so `[Unreleased]` is
  not shown in the in-app modal.

---

## Git Workflow

- Always work on a feature/bugfix branch — never commit directly to `main`
  (`git checkout -b feat/<name>` or `fix/<name>`). Merge only after approval.
- Do not create commits automatically. Commit and push only when the user
  asks; after finishing changes + tests, stop and report. (A user may
  authorize batch commits up front, e.g. for plan execution.)

---

## Architecture Rules

- Only `server/repositories` may access storage (Prisma). Documented
  exceptions in the current code are the DB client `server/db/client.ts`
  and a few places that import it directly: backup/restore and data/entity
  export/import (`server/api/backup`, `server/api/data`, `server/api/export`,
  `server/utils/dataRestore.ts`, `server/utils/entityImport.ts`), activity
  undo, admin allocation recovery, `/api/health` and the startup plugin
  `server/plugins/initData.ts`. New persistence code belongs in repositories
- Persistent writes go through Prisma; use `prisma.$transaction` where
  several rows must change atomically. Schema changes require a Prisma
  migration in `prisma/migrations/` (applied by `prisma migrate deploy` in
  `docker-entrypoint.sh`)
- Atomic temp-file → rename writes apply only to the file-based legacy
  utility `server/storage/jsonStorage.ts`, not to primary persistence
- Domain types live in `types/`
- Database client lives in `server/db`; the legacy JSON file helper and
  one-shot migration live in `server/storage` and `server/migrations`
- Zod validators live in `server/validators`
- API routes live in `server/api`
- UI logic stays in `app/`
- When adding a searchable field to an entity, also update global search:
  `server/api/search.get.ts` (filter logic) and
  `app/components/layout/AppHeader.vue` (result display)

Follow the architecture described in:

- .ai/ARCHITECTURE.md
- .ai/specs/SPEC_BACKEND.md

---

## UI Layout

The UI follows a dashboard-style layout built with Nuxt UI v4.

Required structure:

- Sidebar navigation
- Header bar (search, user menu, theme toggle)
- Breadcrumb navigation
- Dashboard panels
- Dark mode (default)
- Fully responsive (desktop, tablet, smartphone)

Do NOT create a custom dashboard shell.

---

## Known UI Gotchas

- Nuxt UI v4 `USelect` does not accept empty-string option values — the
  dropdown fails to open on some devices (notably iPad). Use sentinel values
  like `_automatic` / `_no_change` and convert them back to `null`/`undefined`
  on save. (Applies to existing instances; keep new ones consistent.)

---

## Documentation

After completing a feature, update in the same PR:

- `docs/guide/user-guide.md` (English) and `docs/de/guide/user-guide.md` (German)
- `.ai/MIGRATION_STATUS.md` — add a new phase entry

---

## Working Mode

Always follow this order:

1. Fix runtime/build errors
2. Verify stability
3. Update .ai/MIGRATION_STATUS.md
4. Propose next task
5. Implement exactly one task

Never implement features while blockers exist.

---

## Verification Requirements

Before finishing any stage verify:

```bash
pnpm dev
pnpm build
docker compose -f compose.dev.yaml build --no-cache
docker compose -f compose.dev.yaml up
```

Package manager: **pnpm** (workspace at root, `docs/` is a workspace
member). Dependency installs use `pnpm install --frozen-lockfile`.
`pnpm-workspace.yaml` enforces `minimumReleaseAge: 10080` (1 week) — new packages
younger than that won't resolve, this is intentional supply-chain
protection.

Compose files: `compose.yaml` pulls the released GHCR image (end-user
default). `compose.dev.yaml` builds locally — that's the one to use
when verifying Dockerfile/build changes.

---

## Acceptance Criteria

A stage is complete only if:

- No client or server console errors exist
- i18n works correctly
- SQLite persistence works in `/app/data` (migrations applied, `/api/health` reports `database_ok: true`)
- Docker build succeeds
- Docker runtime succeeds with healthcheck
- MIGRATION_STATUS.md updated

---

## References

- Project roadmap: .ai/STRATEGY.md
- Architecture definition: .ai/ARCHITECTURE.md
- Current implementation status: .ai/MIGRATION_STATUS.md
- Data model specification: .ai/specs/SPEC_DATA_MODEL.md
- Backend specification: .ai/specs/SPEC_BACKEND.md
- Frontend specification: .ai/specs/SPEC_FRONTEND.md
- Infrastructure specification: .ai/specs/SPEC_INFRASTRUCTURE.md


<!-- headroom:rtk-instructions -->
# RTK (Rust Token Killer) - Token-Optimized Commands

When running shell commands, **always prefix with `rtk`**. This reduces context
usage by 60-90% with zero behavior change. If rtk has no filter for a command,
it passes through unchanged — so it is always safe to use.

## Key Commands
```bash
# Git (59-80% savings)
rtk git status          rtk git diff            rtk git log

# Files & Search (60-75% savings)
rtk ls <path>           rtk read <file>         rtk grep <pattern>
rtk find <pattern>      rtk diff <file>

# Test (90-99% savings) — shows failures only
rtk pytest tests/       rtk cargo test          rtk test <cmd>

# Build & Lint (80-90% savings) — shows errors only
rtk tsc                 rtk lint                rtk cargo build
rtk prettier --check    rtk mypy                rtk ruff check

# Analysis (70-90% savings)
rtk err <cmd>           rtk log <file>          rtk json <file>
rtk summary <cmd>       rtk deps                rtk env

# GitHub (26-87% savings)
rtk gh pr view <n>      rtk gh run list         rtk gh issue list

# Infrastructure (85% savings)
rtk docker ps           rtk kubectl get         rtk docker logs <c>

# Package managers (70-90% savings)
rtk pip list            rtk pnpm install        rtk npm run <script>
```

## Rules
- In command chains, prefix each segment: `rtk git add . && rtk git commit -m "msg"`
- For debugging, use raw command without rtk prefix
- `rtk proxy <cmd>` runs command without filtering but tracks usage
<!-- /headroom:rtk-instructions -->
