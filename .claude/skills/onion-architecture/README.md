# onion-architecture: sources and rationale

Background for people maintaining the skill. The rules are in [SKILL.md](SKILL.md).

The skill records what `server/` already does. External sources explain and support those conventions; where they disagree with the repo, the repo wins, and `server/CLAUDE.md` wins over both.

## Sources

Fetched on 2026-12-02 by a helper agent; the takeaways come from its summary, so check the page before quoting it. `*` marks a page that was truncated on fetch.

| # | Source | Taken from it |
|---|---|---|
| 1 | [Palermo: The Onion Architecture, part 1](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-1/) (2008) | Coupling points to the center; interface inside, database implementation at the edge; not meant for small applications |
| 2 | [Palermo: part 2](https://jeffreypalermo.com/2008/07/the-onion-architecture-part-2/) (2008) | A controller reaches persistence only through an interface |
| 3 | [Palermo: part 3](https://jeffreypalermo.com/2008/08/the-onion-architecture-part-3/) (2008) | The four tenets; the core runs without infrastructure |
| 4 | [Martin: The Clean Architecture](https://blog.cleancoder.com/uncle-bob/2012/08/13/the-clean-architecture.html) (2012) | The Dependency Rule; do not pass database rows inward |
| 5 | [Cockburn: Hexagonal architecture](https://alistair.cockburn.us/hexagonal-architecture/) (2005) | Ports and adapters; mock adapters for tests |
| 6 | [Graça: Onion Architecture](https://herbertograca.com/2017/09/21/onion-architecture/) (2017) | Outer layers depend on inner ones; testability |
| 7 | [Fowler: Presentation Domain Data Layering](https://martinfowler.com/bliki/PresentationDomainDataLayering.html) (2015) | Split by domain module first, layers inside it |
| 8 | [Fowler: Service Layer](https://martinfowler.com/eaaCatalog/serviceLayer.html) | The service holds the operation and its transaction control |
| 9 | [Fowler: Repository](https://martinfowler.com/eaaCatalog/repository.html) | A repository sits between domain and data mapping |
| 10 | [Seemann: Composition Root](https://blog.ploeh.dk/2011/07/28/CompositionRoot/) (2011) | Compose object graphs in one place near the entry point |
| 11 | [Seemann: Service Locator is an anti-pattern](https://blog.ploeh.dk/2010/02/03/ServiceLocatorisanAnti-Pattern/)* (2010) | Hidden dependencies (see differences below) |
| 12 | [Fastify: Encapsulation](https://fastify.dev/docs/latest/Reference/Encapsulation/) | Why a decorator on the root instance is visible to every module |
| 13 | [Fastify: Decorators](https://fastify.dev/docs/latest/Reference/Decorators/) | `decorate` semantics |
| 14 | [fastify-type-provider-zod](https://github.com/turkerdev/fastify-type-provider-zod) | Covers route schemas only; version 5 and later needs Zod 4, the repo uses 4.0.2 with Zod 3 |
| 15 | [dependency-cruiser: rules reference](https://raw.githubusercontent.com/sverweij/dependency-cruiser/HEAD/doc/rules-reference.md)* | `forbidden` from/to rules, if the layers are ever enforced automatically |
| 16 | [256Taras: Fastify + Drizzle starter](https://github.com/256Taras/fastify-typescript-drizzle-starter-kit) | A router, queries and mutations, repository layering on a close stack; add complexity only when needed |
| 17 | [Stemmler: Organizing app logic](https://khalilstemmler.com/articles/software-design-architecture/organizing-app-logic/) (2019) | Which kind of logic belongs to which layer |

## Deliberate differences from the sources

| Topic | Sources say | This skill says | Why |
|---|---|---|---|
| Skipping layers | 3: any outer layer may call any inner one | A route goes only through a service | Goal of the skill: keep database and adapter calls out of routes |
| Passing the container | 10 and 11: reference it only in the composition root | Services receive the `Container` | Existing convention |
| Repository interfaces | 1 and 3: inner layers define them | Repositories are concrete classes | Existing convention |
| Row types | 4: do not pass rows inward | `db/rows.ts` types are used in services | Existing convention |
| Domain layer | 1, 3: an object model at the center | No `domain/` folder | The repo has none |

## Weak spots

- No authoritative source was found for layering a Fastify and Drizzle application specifically; source 16 is one community project.
- The rule on transactions is not backed by existing code: nothing in `server/src` uses one.
- Nothing enforces these rules automatically. [references/violations.md](references/violations.md) has grep commands only.
- `server/test/` is not typechecked, and `settings-test-connection.test.ts` imports types from a `src/domain/ports/` that does not exist. It is not evidence of a planned layout.

## Boundaries with other skills

- `fastify-best-practices` owns routes, plugins, hooks and error handling.
- `drizzle-orm-patterns` owns schema, queries, transactions and migrations.
- `zod` owns schema definition and parsing.

## Maintaining

Bump `metadata.version` in `SKILL.md` and add a [CHANGELOG.md](CHANGELOG.md) entry: major when a rule is reversed or removed, minor when a rule is added, patch for wording, examples and the violations list.
