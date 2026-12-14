# ezSWM Constitution

Canonical rules live in `AGENTS.md` (`CLAUDE.md` is a symlink) and `.ai/`.
This constitution only summarises what every spec, plan and task list must respect;
on conflict, `AGENTS.md` and the `.ai/specs/` documents win.

## Core Principles

### I. Clean Start, Understood Code
Do not reuse broken prototypes, patch legacy code, or refactor code you have not
understood. Read `.ai/STRATEGY.md`, `.ai/ARCHITECTURE.md`, `.ai/MIGRATION_STATUS.md`
and the `.ai/specs/SPEC_*.md` files before planning.

### II. Fixed Stack
Nuxt 4.x, TypeScript strict, Nuxt UI v4, Nuxt i18n, Zod, Prisma with SQLite
(`/app/data`), pnpm. Dependencies are pinned exactly (no `^`, `~`, `latest`) and the
lockfile is committed. No new external services.

### III. Layered Architecture
Only `server/repositories` touch Prisma (documented exceptions in `AGENTS.md`).
Domain types in `types/`, validators in `server/validators`, routes in `server/api`,
UI logic in `app/`. Schema changes need a Prisma migration. Adding a searchable field
also updates `server/api/search.get.ts` and `app/components/layout/AppHeader.vue`.

### IV. English Code, i18n UI
Code, comments, UI and docs are English (prompts may be German). User-visible text
goes through i18n (en + de). Use the Nuxt UI v4 dashboard shell; no custom shell.
`USelect` never takes empty-string option values.

### V. Verified Before Done
A stage is done only with evidence: actual commands run and their results, plus
explicitly listed checks that were not run. Never claim green for unrun checks.
Required checks follow `AGENTS.md` (Verification Requirements, Acceptance Criteria).

### VI. Minimal Scope
Implement exactly one approved task. Features that are not in the approved spec are
out of scope. No new CI, runner or plugin without explicit approval.

## Delivery Constraints

- Branches: `feat/NNN-slug` or `fix/NNN-slug`, created manually, never on `main`.
  `NNN-slug` matches the directory `specs/NNN-slug/`.
- No automatic commits or pushes; only when the user asks.
- Semver in `package.json` only; bilingual `CHANGELOG/en.md` + `CHANGELOG/de.md`
  under `[Unreleased]`; update user guide (en + de) and `.ai/MIGRATION_STATUS.md`
  for features.
- Never log or commit secrets (JWT secrets, API tokens, OIDC credentials).

## Governance

This constitution guides Spec Kit artifacts and `/speckit.analyze`; a violation is a
CRITICAL finding. Amend it only via an approved change that also updates
`.ai/SPEC_KIT_WORKFLOW.md` when the process changes. Workflow guide:
`.ai/SPEC_KIT_WORKFLOW.md`.

**Version**: 1.0.0 | **Ratified**: 2026-12-11 | **Last Amended**: 2026-12-11
