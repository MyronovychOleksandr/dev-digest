# Routing: files to skills

A file gets the skills of **every** row it matches. A skill sees only the files routed to it.

## By path

| Files | Skills |
|---|---|
| `client/src/**`, `client/next.config.mjs` | `frontend-architecture`, `react-best-practices` |
| `client/src/app/**`, `client/next.config.mjs` | `next-best-practices` |
| `client/**/*.test.{ts,tsx}`, `client/src/test/**` | `react-testing-library` |
| `server/src/**` | `onion-architecture` |
| `server/src/{app,server}.ts`, `server/src/modules/**/routes.ts`, Fastify plugins and hooks in `server/src/platform/` | `fastify-best-practices` |
| `server/src/modules/**/repository*` (file or folder), `server/src/**/*.repo.ts`, `server/src/db/**` | `drizzle-orm-patterns` |
| `server/src/db/schema.ts`, `server/src/db/schema/**` | `postgresql-table-design` |
| `reviewer-core/src/**` | `onion-architecture` (it is domain code and must stay pure) |
| `*.{ts,tsx}` in `client/`, `server/`, `reviewer-core/`, `e2e/` | `typescript-expert`, `security` |

## By content

| Files | Skills |
|---|---|
| Import `zod` | `zod` |
| Markdown with a `mermaid` block | `mermaid-diagram` |

## Never dispatched

| Skill | Why |
|---|---|
| `engineering-insights` | It writes to files; this review is read-only |
| `pr-self-review` | This skill |

## Files no skill reviews

These get only the repository-wide checks:

- `server/src/db/migrations/**` (generated)
- lock files
- `client/next-env.d.ts`
- skills listed in `skills-lock.json`

Any other file that matches no row is listed in the report under "No skill", so it does not look reviewed.
