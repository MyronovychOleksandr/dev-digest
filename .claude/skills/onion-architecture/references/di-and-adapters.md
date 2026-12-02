# DI container and adapters

Paths are relative to `server/src`.

## The container

`platform/container.ts` is hand-written: one `Container` per app, lazy getters, no DI library. `app.ts` creates it and decorates it onto the root instance as `app.container`.

- Routes pass it on: `new XService(app.container)`. They use it directly only for `getContext`.
- Services receive the whole container. This is the current convention; keep it.
- Synchronous getters (`git`, `codeIndex`, `repoIntel`, `depgraph`, `tokenizer`) and asynchronous ones that need a secret (`github()`, `llm(id)`, `embedder()`).
- After saving a new key, call `invalidateSecretCaches()`.

## Ports

| Kind | Interface lives in | Examples |
|---|---|---|
| External service | `vendor/shared/adapters.ts` | `LLMProvider`, `GitHubClient`, `GitClient`, `CodeIndex`, `Embedder`, `SecretsProvider`, `AuthProvider` |
| Internal tool | beside the adapter | `DepGraph`, `Tokenizer` |
| Module facade | the module's `types.ts` | `RepoIntel` |

`@devdigest/shared` has two copies (see the root `CLAUDE.md`): apply a contract change to both.

Secrets are read only through `SecretsProvider`, never `process.env`.

## Adding an integration

All five (rule in `server/CLAUDE.md`):

1. Interface, in the place the table above gives.
2. Implementation in `adapters/<name>/`. It takes keys and paths as constructor arguments and imports nothing from `modules/`.
3. Getter in `platform/container.ts`, returning the interface type.
4. Field in `ContainerOverrides`, checked first by the getter.
5. Mock in `adapters/mocks.ts`.

A constant that both an adapter and a module need goes with the adapter or into shared code, not into the module.

## Replacing an adapter in a test

Pass `overrides` when building the app or the container, with the mocks from `adapters/mocks.ts`. Do not overwrite private fields of a service, and do not stub modules by path.

## Passing a port inward

`reviews/run-executor.ts` is the pattern: it resolves `container.llm(...)` and hands the provider to the pure `reviewPullRequest` from `reviewer-core`. The engine never reaches for infrastructure itself.
