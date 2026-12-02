# Existing violations

Code that already breaks the rules, as of 2026-12-02. **Do not copy it and do not fix it unasked.** If your task touches one of these places, tell the user.

Run the commands from `server/` in Git Bash. Keep `-a`: some source files contain a NUL byte and grep would treat them as binary. A command can also print lines that are allowed; the accepted exceptions are in [layers.md](layers.md).

## 1. Database access in routes

| File | What is wrong | Where it should go |
|---|---|---|
| `src/modules/pulls/routes.ts` | Selects, upserts, deletes and inserts in handlers; passes `container.db` to repository functions | Queries into `pulls/repository.ts`, called from a new `pulls/service.ts` |
| `src/modules/polling/routes.ts` | Looks up the repo, upserts PRs, updates `lastPolledAt` | A polling service plus repository methods |
| `src/modules/settings/routes.ts` | Reads and upserts `settings` rows | A new settings service and repository |
| `src/modules/workspace/routes.ts` | Selects repos and maps them to a DTO; also skips `withTypeProvider` | A service over a repository; mapping in `helpers.ts` |

```sh
grep -a -rnE "container\.db|from 'drizzle-orm'|db/schema" src/modules --include=routes.ts
```

## 2. Adapters, facade or queue called from routes

| File | What is wrong | Where it should go |
|---|---|---|
| `src/modules/pulls/routes.ts` | Calls GitHub (`container.github()`) | `pulls` service |
| `src/modules/polling/routes.ts` | Calls GitHub | polling service |
| `src/modules/settings/routes.ts` | Reads and writes `container.secrets`, builds GitHub and LLM clients to test a key | settings service ("verify, then save" is one use case) |
| `src/modules/repo-intel/routes.ts` | Calls `container.repoIntel` and `container.jobs.enqueue` | methods on `RepoIntelService` |

```sh
grep -a -rnE "container\.(github|githubWithToken|llm|llmWithKey|embedder|git|codeIndex|secrets|repoIntel|jobs|invalidateSecretCaches)\b" src/modules --include=routes.ts
```

## 3. Business logic in routes

| File | What is wrong | Where it should go |
|---|---|---|
| `src/modules/pulls/routes.ts` | GitHub sync policy, diff-stat backfill, score grouping, offline fallback | `pulls` service; pure parts into `helpers.ts` |
| `src/modules/polling/routes.ts` | A second copy of the PR upsert, already drifted: it does not set `openedAt` | one shared upsert in a repository |

```sh
grep -a -rnE "onConflictDoUpdate|for \(const .* of " src/modules --include=routes.ts
```

## 4. Multi-statement writes without a transaction

| File | What is wrong | Where it should go |
|---|---|---|
| `src/modules/pulls/routes.ts` | Deletes then re-inserts PR files and commits. The surrounding `catch` treats any error, database ones included, as "GitHub offline" | one transaction in the repository; `try` around the GitHub call only |
| `src/modules/repo-intel/repository.ts` | Delete-then-insert of index data | a transaction inside the repository method |
| `src/modules/agents/repository.ts` | Agent write and version snapshot are separate statements | a transaction around both |
| `src/modules/reviews/repository/run.repo.ts` | Deletes a run's review and then the run as separate statements | a transaction around both |

No code in `src` opens a transaction, so the second command prints nothing.

```sh
grep -a -rnE "\.delete\(t\." src/modules
grep -a -rn "\.transaction(" src
```

## 5. Drizzle outside a repository

| File | What is wrong | Where it should go |
|---|---|---|
| `src/modules/settings/feature-models.ts` | Queries `settings` directly | a settings repository |
| `src/modules/reviews/diff-loader.ts`, `src/modules/reviews/run-executor.ts`, `src/modules/repos/helpers.ts` | Import `db/schema` for row types | row types from `db/rows.ts` |

```sh
grep -a -rnE "from 'drizzle-orm'|db/schema" src/modules --exclude=routes.ts --exclude=repository.ts --exclude=*.repo.ts
```

## 6. Application code importing concrete adapter code

The functions are pure, but the import points outward.

| File | Imports | Where it should go |
|---|---|---|
| `src/modules/reviews/diff-loader.ts` | `adapters/git/diff-parser` | domain code, or behind a port |
| `src/modules/repo-intel/service.ts` | `adapters/codeindex/extract`, `adapters/astgrep` | behind a port on the container |
| `src/modules/repo-intel/pipeline/full.ts`, `incremental.ts` | the same two | the same |

```sh
grep -a -rnE "(from |^} from )'[./]+/adapters/" src/modules
```

`repo-map.ts` also imports from `adapters/`, but only the `Tokenizer` type, which is allowed.

## 7. Outward code importing inward modules

| File | Imports | Where it should go |
|---|---|---|
| `src/adapters/astgrep/index.ts` | `modules/repo-intel/constants` | constants beside the adapter or shared |
| `src/adapters/depgraph/index.ts` | `modules/repo-intel/constants` | the same |
| `src/adapters/auth/local.ts` | `db/seed` (an adapter depending on the seed script) | constants in a neutral file |

```sh
grep -a -rnE "from '[./]+/(modules/|db/seed)" src/adapters
```

## 8. Rules or DTO mapping in repositories

| File | What is wrong | Where it should go |
|---|---|---|
| `src/modules/agents/repository.ts` | Decides whether to bump the version and snapshot | `agents/service.ts` |
| `src/modules/reviews/repository/run.repo.ts` | Returns snake_case API DTOs | `helpers.ts`, called by the service |

```sh
grep -a -rnE "isConfigChange|run_id:" src/modules --include=repository.ts --include=*.repo.ts
```

## 9. Workspace scope dropped

| File | What is wrong | Where it should go |
|---|---|---|
| `src/modules/reviews/routes.ts` | Run events, cancel and trace call `getContext` and discard `workspaceId` | pass it to the service and filter by it |
| `src/modules/repo-intel/routes.ts` | Index state and resync do not check that the repo belongs to the workspace | check ownership in the service |

```sh
grep -a -rnE "^\s*await getContext\(" src/modules --include=routes.ts
```

Some matches are fine: routes whose data is not per workspace.

## 10. Missing test doubles

`server/CLAUDE.md` asks for a mock per container adapter. `src/adapters/mocks.ts` has none for `DepGraph`, `Tokenizer` or `RepoIntel`.

```sh
grep -a -nE "implements (DepGraph|Tokenizer|RepoIntel)\b" src/adapters/mocks.ts
```

The command prints nothing while the gap exists.

## Keeping this file current

Entries name files, not line numbers. When a command no longer finds an entry, delete the entry and add a patch entry to [CHANGELOG.md](../CHANGELOG.md).
