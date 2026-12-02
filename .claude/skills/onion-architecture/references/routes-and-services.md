# Routes, services, repositories

`modules/repos/` is the module to copy. `modules/agents/` also has thin routes.

## Route

Does: declare the zod schema, call `getContext`, call the service, choose the status code, throw an `AppError` subclass for a missing result.

Does not: query, call GitHub or an LLM, loop over results to persist them, decide a fallback or a retry.

```ts
// modules/repos/routes.ts
const service = new RepoService(app.container);

app.post('/repos', { schema: { body: RepoInput } }, async (req, reply) => {
  const { workspaceId, userId } = await getContext(app.container, req);
  const { repo, created } = await service.add(workspaceId, userId, req.body.url);
  reply.status(created ? 201 : 200);
  return repo;
});
```

Registering job handlers at plugin load (`service.registerCloneJobHandler()`) is a service call and is fine.

## Service

Takes the `Container` in its constructor and builds its own repository:

```ts
// modules/repos/service.ts
export class RepoService {
  private repo: RepoRepository;

  constructor(private container: Container) {
    this.repo = new RepoRepository(container.db);
  }
}
```

`container.db` appears in a service only to construct a repository. The service holds the use case: deduplication, ordering of side effects, enqueueing jobs, what to do when an integration fails.

When a use case catches an error to degrade (offline GitHub, missing key), wrap only the external call. A `try` that also covers database writes hides real failures.

## Repository

The only place with Drizzle. Queries are scoped by `workspaceId`; a method that is deliberately unscoped says so (see `RepoRepository.workspaceIdFor`). Writes that must succeed together belong in one transaction inside the repository: see `drizzle-orm-patterns`.

## Mapping to the API shape

Do it in `helpers.ts` (`toRepoDto`), called by the service. Not in the route and not in the repository.

## How to write each part

Not repeated here: `fastify-best-practices` for routes and plugins, `drizzle-orm-patterns` for queries and transactions, `zod` for schemas. Route rules specific to this repo are in `server/CLAUDE.md`.
