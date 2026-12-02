---
name: onion-architecture
description: "ALWAYS invoke when adding or changing a route, service, repository, adapter or DI wiring in server/. Do not write a route handler or call the database or an adapter in server/src without this skill."
metadata:
  version: "1.0.0"
---

# Onion architecture (`server/`)

Which layer backend code belongs to, and which way it may depend. It records the conventions the repo already follows and says where existing code does not follow them.

## When to apply

- Adding or changing a route, service, repository or module under `server/src`
- Adding an external integration (network, process, filesystem, LLM, secrets)
- Wiring something into `platform/container.ts`
- Reviewing a server diff for dependency direction

## Precedence

1. `server/CLAUDE.md` (module anatomy, routes, DI, security, tests). It wins over every skill.
2. This skill: layers and dependency direction.
3. `fastify-best-practices`, `drizzle-orm-patterns`, `zod`: how to write the route, query or schema.

## Rings

```
routes.ts  ->  service.ts  ->  domain (pure code, contracts, ports)
                   |                         ^
                   v                         |
             repository.ts, adapters/  ------+
             wired by platform/container.ts
```

There is no `domain/` folder. Do not create one. Domain means `reviewer-core`, the contracts and ports in `vendor/shared`, and a module's pure `helpers.ts`, `status.ts`, `constants.ts`.

## Where things go

Paths are relative to `server/src`.

| What | Where |
|---|---|
| HTTP: schema, workspace context, status code | `modules/<name>/routes.ts` |
| Use case, orchestration, job handlers | `modules/<name>/service.ts` |
| SQL (Drizzle) | `modules/<name>/repository.ts` |
| Pure rules and mapping | `modules/<name>/helpers.ts` |
| Literals | `modules/<name>/constants.ts` |
| External-service interface | `vendor/shared/adapters.ts` |
| Internal-tool interface | beside the adapter in `adapters/<name>/` |
| Implementation of an interface | `adapters/<name>/` |
| Construction and wiring | `platform/container.ts` |
| Test double | `adapters/mocks.ts` |

## Core rules

1. **Dependencies point inward.** Route calls service; service calls repositories, ports and domain code. Nothing inner imports something outer.
2. **A route is transport only:** zod schema, `getContext`, a service call, the status code. No `container.db`, `drizzle-orm`, `db/schema`, repository, adapter, `container.repoIntel` or `container.jobs`. One exception: bridging `container.runBus` to SSE. If a module has no `service.ts` and the route needs data or an adapter, add one.
3. **A service owns the use case.** No Fastify `req`/`reply`, no SQL, no `process.env`. It reaches the outside world through container getters, which return ports.
4. **Drizzle stays in repositories.** Scope queries by `workspaceId`. A repository stores and loads; decisions stay in the service.
5. **Domain code is pure:** no I/O, no container, no framework.
6. **Do not import from `adapters/` in a module,** except a port type. Only `platform/container.ts` constructs implementations.
7. **A new integration** needs all of: interface, implementation, container getter, `ContainerOverrides` field, mock in `adapters/mocks.ts`.
8. **Adapters never import from `modules/`.**
9. **Do not refactor unasked.** Existing deviations are not examples to copy, and not a reason to widen your diff. Tell the user about the ones you touch.

## Details (read the one you need)

| Question | File |
|---|---|
| What may import what? What are the exceptions? | [references/layers.md](references/layers.md) |
| What goes in the route, service and repository? | [references/routes-and-services.md](references/routes-and-services.md) |
| How do I add an adapter, or replace one in a test? | [references/di-and-adapters.md](references/di-and-adapters.md) |
| Which existing code breaks these rules? | [references/violations.md](references/violations.md) |

## Related skills

- `fastify-best-practices`: plugins, hooks, schemas, error handling
- `drizzle-orm-patterns`: queries, transactions, migrations
- `zod`: schema definition and parsing

Sources and rationale: [README.md](README.md). History: [CHANGELOG.md](CHANGELOG.md).
