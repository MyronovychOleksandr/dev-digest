# Layers and import direction

Paths are relative to `server/src`.

## Rings, from the inside out

| Ring | Lives in |
|---|---|
| Domain | `reviewer-core`, `vendor/shared` (contracts and ports), module `helpers.ts` / `status.ts` / `constants.ts` |
| Application | module `service.ts` and its collaborators (`reviews/run-executor.ts`, `repo-intel/pipeline/`) |
| Edge: inbound | module `routes.ts` |
| Edge: outbound | module `repository.ts`, `adapters/` |
| Composition root | `platform/container.ts`, `app.ts`, `modules/index.ts` |

## What may import what

| From | May use | Must not use |
|---|---|---|
| `routes.ts` | its service, `_shared/`, `platform/errors`, shared contracts | `drizzle-orm`, `db/`, any repository, `adapters/` |
| `service.ts` | its repository, helpers, constants, `Container`, shared ports, `reviewer-core`, port types from `adapters/` | `drizzle-orm`, concrete adapters, Fastify types |
| `repository.ts` | `drizzle-orm`, `db/`, shared contracts, pure helpers | services, routes, adapters |
| helpers, constants | shared contracts, other pure code | anything that does I/O |
| `adapters/` | shared ports, shared utilities (below), third-party libraries | `modules/` |
| `reviewer-core` | shared contracts, its own files | anything under `server/src` except `vendor/shared` |

## Across modules

- Do not import another module's repository or service. Shared repositories are exposed on the container (`container.agentsRepo`, `container.reviewRepo`).
- Use repo-intel only through its facade, `container.repoIntel` (rule in `server/CLAUDE.md`).

## Accepted exceptions

| Where | Why it is fine |
|---|---|
| `platform/container.ts` imports adapters, repositories, services | It is the composition root |
| `app.ts` runs `select 1` for `/health/ready` and constructs `ReviewService` | Boot and health wiring |
| `platform/{errors,resilience,structured,contained-read}` imported by services and adapters | Shared utilities with no business rules |
| `adapters/auth/local.ts` and `platform/jobs.ts` use Drizzle | Persistence at the edge |
| `reviews/routes.ts` subscribes to `container.runBus` | SSE transport bridge |
| `db/` (client, schema, migrate, seed) | Infrastructure itself |

## Database row types

Services and helpers already use `*Row` types from `db/rows.ts`. This is the current convention: keep using it, and do not add a mapping layer for its own sake. Do not import `db/schema` outside repositories, even for a type.
