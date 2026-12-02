# frontend-architecture: sources and rationale

Background for people maintaining the skill. The rules are in [SKILL.md](SKILL.md).

The skill records what `client/` already does. External sources explain and support those conventions; where they disagree with the repo, the repo wins, and `client/CLAUDE.md` wins over both.

## Sources

Read on 2026-12-02. `*` marks a long page that was truncated on fetch: part of the takeaway comes from an automatic summary, so check the page before quoting it.

| # | Source | Taken from it |
|---|---|---|
| 1 | [Next.js 15: Project structure](https://nextjs.org/docs/15/app/getting-started/project-structure) | Colocation inside `app/`, `_folder` private folders, route groups; the framework does not impose a structure, so pick one and stay with it |
| 2 | [Bulletproof React: project structure](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-structure.md) | One-way dependencies from shared code to the app layer; no cross-feature imports; `import/no-restricted-paths` as a way to enforce it |
| 3 | [Bulletproof React: project standards](https://github.com/alan2207/bulletproof-react/blob/master/docs/project-standards.md) | `@/*` absolute imports; one file-name casing rule, enforced by a linter |
| 4 | [Robin Wieruch: React folder structure](https://www.robinwieruch.de/react-folder-structure/) (updated 2026-05) | Growth from one file to a component folder; colocated tests; promote a util at two or more consumers and demote it again; `index` as a public API |
| 5 | [Kent C. Dodds: Colocation](https://kentcdodds.com/blog/colocation)* (2019) | Keep code as close as possible to where it is used; tests beside their subject, end-to-end tests apart; a helper stays in its file until someone else needs it |
| 6 | [Kent C. Dodds: AHA Programming](https://kentcdodds.com/blog/aha-programming) (2020) | Avoid hasty abstractions; duplication is cheaper than the wrong abstraction |
| 7 | [React: Thinking in React](https://react.dev/learn/thinking-in-react) | One responsibility per component; split along the data model; minimal state |
| 8 | [React: Reusing logic with custom Hooks](https://react.dev/learn/reusing-logic-with-custom-hooks)* | `use` prefix only for functions that call hooks; hooks for concrete use cases |
| 9 | [React: You might not need an Effect](https://react.dev/learn/you-might-not-need-an-effect)* | Where logic goes: render, event handler or a shared function |
| 10 | [Juntao Qiu on martinfowler.com: Modularizing React applications](https://martinfowler.com/articles/modularizing-react-apps.html)* (2023) | View apart from logic; domain rules in modules without React; network access in its own module; named constants |
| 11 | [TkDodo: Effective React Query keys](https://tkdodo.eu/blog/effective-react-query-keys) (updated 2022) | Keys live beside their queries, not in one global file |
| 12 | [TkDodo: The Query Options API](https://tkdodo.eu/blog/the-query-options-api) (2024) | Keep key and query function together |
| 13 | [TkDodo: Please stop using barrel files](https://tkdodo.eu/blog/please-stop-using-barrel-files) (2024) | Barrels cause cycles; import siblings by file path |

Supporting, for single ideas only:

| Source | Taken from it |
|---|---|
| [Feature-Sliced Design: overview](https://feature-sliced.design/docs/get-started/overview) | Import only from layers below |
| [Feature-Sliced Design: with Next.js](https://feature-sliced.design/docs/guides/tech/with-nextjs) | Thin route files |

## Reviewed and not used

| Source | Why not |
|---|---|
| [Next.js: Data security](https://nextjs.org/docs/app/guides/data-security) | About a server-side data access layer; `client/` calls the Fastify API |
| [Testing Library: Guiding principles](https://testing-library.com/docs/guiding-principles) | Says nothing about where tests live |
| [Vitest: Test filtering](https://vitest.dev/guide/filtering) | Says nothing about where tests live |
| [Google TypeScript style guide](https://google.github.io/styleguide/tsguide.html) | General TypeScript style that conflicts with the repo (file naming, default exports) |

## Deliberate differences from the sources

| Topic | Sources say | This skill says | Why |
|---|---|---|---|
| `index.ts` | 2 and 13 against, 4 for | Keep one per component folder; no new gathering barrels | Existing convention |
| File names | 3 and 4: kebab-case | PascalCase component folders, kebab-case shared folders and `lib` | Existing convention |
| Query hooks | 11 and 12: beside the feature | `lib/hooks/<domain>.ts` | Rule in `client/CLAUDE.md` |
| Architecture | Feature-Sliced Design layers | Not adopted | Would require restructuring `client/` |

## Weak spots

No authoritative source was found on where constants go, or on `utils` versus `helpers`. Those rules rest on the repo's convention alone.

## Boundaries with other skills

- `react-best-practices` owns component design, size limits, state and effects.
- `next-best-practices` owns Next.js file conventions and RSC boundaries.
- `react-testing-library` owns how tests are written.

## Maintaining

Bump `metadata.version` in `SKILL.md` and add a [CHANGELOG.md](CHANGELOG.md) entry: major when a rule is reversed or removed, minor when a rule is added, patch for wording and examples. If the `lineLabel` import gets fixed, update the illustration in `references/placement.md`.
