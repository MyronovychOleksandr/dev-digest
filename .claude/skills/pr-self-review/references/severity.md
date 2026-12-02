# Severity, repository-wide checks and report

## Severity

| Level | Criteria |
|---|---|
| critical | Vulnerability, leaked secret, data loss, certain runtime failure, typecheck error, breach of "Do not touch" or of a "Security (do not weaken)" rule |
| warning | Breach of a skill rule or `CLAUDE.md` rule (dependency direction included), likely bug, new logic without a test |
| info | Improvement; an existing deviation in a place the change touches (for example one listed in `onion-architecture/references/violations.md`) |

A critical needs a concrete failure scenario or a named hard rule. When in doubt, it is a warning. A skill calling its own rule "critical" does not make the finding critical here.

## Repository-wide checks

| Check | Level |
|---|---|
| Secret, token, password or `.env` content in the change. Name the place, never print the value | critical |
| Existing file under `server/src/db/migrations/` edited or deleted by hand | critical |
| `server/src/db/schema.ts` or `server/src/db/schema/**` changes the database shape without a new migration | critical |
| Change to `client/next-env.d.ts`, `.github/workflows/*`, `skills-lock.json` or a skill listed in it | critical |
| Lock file of a second package manager added to a package | critical |
| Contract changed in only one of `server/src/vendor/shared`, `client/src/vendor/shared` | warning |
| Uncommitted or untracked files: they will not be in the PR until committed | info, one finding listing them |

The root `CLAUDE.md` "Do not touch" section is the source; if it differs from this table, it wins.

Not breaches: a new migration that matches a schema change (with the generated migration metadata); a lock file updated together with its `package.json` by the package's own manager.

## Report

Write the report in the user's language; if that is unknown, in Ukrainian. Order findings critical, warning, info.

```
[critical] server/src/modules/x/routes.ts:42 (onion-architecture)
  What is wrong. What it leads to. How to fix it.
```

The source in brackets is a skill name, `CLAUDE.md`, `repo-check` or `typecheck`. Use `file:line` on every finding; a finding about a whole file uses line 1.

Then a summary:

- base commit and number of changed files
- skills applied, with the number of files each got
- typecheck result per package, or why it did not run
- files under "No skill"
- anything not reviewed
- "Tests were not run. `server/test/` is not typechecked."

## Verdict

The last line is exactly one of these. Check them in this order.

| Condition | Verdict |
|---|---|
| At least one critical | **Не відкривай PR** |
| Some files or the base could not be checked | **Перевірка неповна** |
| Otherwise | **Можна відкривати PR** (warnings: N) |

After "Не відкривай PR", stop: do not fix anything and do not offer to open the PR.
