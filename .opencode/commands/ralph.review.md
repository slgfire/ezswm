---
description: Manual Ralph review of one spec dir - find scoped gaps, fix only if authorized, retest, record (max 2 rounds)
---

Manual review loop. Best run in a NEW session. Not automated, no custom runner.

## Input

```text
$ARGUMENTS
```

Required: explicit spec dir (e.g. `specs/001-example`). Optional: `fix` to authorize
fixes of confirmed gaps. Without `fix` this is review-only. If no spec dir is given or
it does not exist, STOP and ask.

## Round (max 2)

1. Read `spec.md`, `plan.md`, `tasks.md` and any `verification.md` in the spec dir, plus
   `.specify/memory/constitution.md`. List the acceptance criteria.
2. Inspect the changed code and evidence (`git status`, `git diff`, test output
   recorded in `verification.md`). Check each criterion against code and evidence.
3. Record findings: confirmed gap (criterion, file, proof) vs. unverified/ambiguous.
4. If `fix` was authorized: fix only confirmed gaps inside the spec scope. Never widen
   scope, add features or touch unrelated files.
5. Retest only the affected checks using the repo's existing commands. Do not start
   heavy builds/suites unless the spec's verification plan requires it.
6. Append a `## Ralph review round N` section to `<spec dir>/verification.md`: findings,
   fixes, actual commands + results, checks not run.

## Stop when

- no confirmed findings remain, or 2 rounds are done;
- a blocker, ambiguity or needed scope/design decision appears (report and ask);
- `fix` was not authorized (report findings and stop after round 1).

## Forbidden

No `git commit/push/branch/checkout/reset/stash`, no publishing, no version bump,
no new CI. Human acceptance is a separate step; do not declare the work accepted.
