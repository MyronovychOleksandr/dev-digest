# pr-self-review: usage and rationale

Background for people maintaining the skill. The steps are in [SKILL.md](SKILL.md).

## Usage

Type `/pr-self-review` before opening a pull request. The model cannot invoke it (`disable-model-invocation: true`).

## Decisions

| Decision | Why |
|---|---|
| Scope is everything since the merge base with `main`, pushed commits included | That is what the PR will contain; a pushed branch would otherwise look empty |
| Runs in a forked context | The reviewer does not inherit the assumptions of the session that wrote the code |
| Rules are read from the other skills, not copied | One place to change a rule |
| Typecheck only, no tests | Speed. Server unit tests can also write to the dev database (see `server/CLAUDE.md`) |
| Dependency-direction breaches are warnings | They do not break the build or the running app |

## Limits

- It is advice, not a gate: nothing stops a PR from being opened. CI is separate.
- `server/test/` is not typechecked.
- Without `origin/main` up to date, the base can be older than the real `main`.

## Maintaining

When a skill is added, renamed or removed in `.claude/skills/`, update [references/routing.md](references/routing.md). Bump `metadata.version` in `SKILL.md` and add a [CHANGELOG.md](CHANGELOG.md) entry.
