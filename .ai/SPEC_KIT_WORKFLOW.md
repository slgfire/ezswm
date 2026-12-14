# Spec Kit Workflow (project-local)

GitHub Spec Kit v1.5.0 is configured project-locally for OpenCode. The generated
commands are checked into the project; contributors do not need to rerun init.
No runtime events, Git extension, global install or CI integration. Rules:
`.specify/memory/constitution.md` (links to `AGENTS.md` and `.ai/`).

## Layout

- `.specify/` – templates, scripts, constitution, workflow, manifests (tracked).
- `.opencode/commands/` – `/speckit.*` commands and `/ralph.review` (tracked).
- `specs/NNN-slug/` – one directory per approved change.

## Branches and numbering

From a checkout based on current `main`, preview the next number and path without
writing files:

```bash
bash .specify/scripts/bash/create-new-feature.sh --json --dry-run --short-name <slug> '<feature description>'
```

Use the reported `BRANCH_NAME` as the suffix of a manually created `feat/NNN-slug`
or `fix/NNN-slug` branch. Check open PRs for number collisions first: sequential
numbering scans only local specs. Run `/speckit.specify` on that branch, using the
same slug, and verify that the generated spec path matches. Spec Kit does not
create branches here.

## Flow

1. `/speckit.specify` – what/why, acceptance criteria.
2. `/speckit.clarify` – resolve ambiguity (before plan).
3. `/speckit.plan` – design against the constitution.
4. `/speckit.tasks` – ordered tasks.
5. `/speckit.analyze` – read-only consistency check; fix CRITICAL before continuing.
6. `/speckit.implement` – only after the user approves the scope.

Do not implement features while blockers exist (see `AGENTS.md` Working Mode).

## verification.md

Per spec, keep `specs/NNN-slug/verification.md`: each command actually run with its
result, and a list of checks not run and why. Use the existing repo validation
(`pnpm build`, tests, Docker per `AGENTS.md`); no new CI. Never claim green for unrun checks.

## Manual Ralph review

`/ralph.review specs/NNN-slug [fix]` in a fresh session: reviews code and evidence
against the spec, fixes confirmed in-scope gaps only if `fix` is given, retests affected
checks, appends to `verification.md`. Max 2 rounds. No commits/pushes. Human acceptance
is separate.

## Status

Spec Kit provides workflow tooling only. Pilot specifications and application
changes are reviewed separately.
