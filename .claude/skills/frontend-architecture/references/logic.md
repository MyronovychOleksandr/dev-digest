# Logic, helpers, constants, data

Paths are relative to `client/src`.

## Where does this logic go?

Ask in order and stop at the first yes:

1. Does it request or change server data? → `lib/hooks/<domain>.ts`.
2. Does it call React hooks? → a hook, beside its only component; shared ones in `lib/`.
3. Is it a calculation, mapping, formatting or rule with no React? → pure function in `helpers.ts` or `lib/<topic>.ts`.
4. Does it only respond to one user action in one component? → an event handler in that component.

Whether something needs an effect at all is covered by `react-best-practices` (useEffect Rules).

## Business logic

The client's rules are small: bucketing a PR by size, counting findings by severity, formatting cost. Keep each one a named pure function that takes data and returns data (`sizeOf`, `severityCounts`, `formatCost`). It must be testable without rendering.

Rules that decide what gets stored or what a review means belong to the API or `reviewer-core`, not the client.

Pure modules do not import React, hooks or translation functions. Return a key or a value and let the component translate it (`STATUS_META` holds `labelKey`, not text).

## `helpers.ts` or `lib/`

| | `helpers.ts` | `lib/<topic>.ts` |
|---|---|---|
| Scope | one component folder or route segment | whole app |
| Name | fixed | the topic (`format-run`, `github-urls`, `model-label`) |
| May import | its level's `constants.ts`, ancestors, shared | shared code only |

Move from the first to the second by the rule in [placement.md](placement.md).

## Constants

- Put in `constants.ts`: lookup maps (status → colour and label key), thresholds, column and filter lists, timeouts.
- Name thresholds and magic numbers (`SIZE_SMALL_MAX`, `SKELETON_ROWS`).
- Keep a constant in the component file when only that file uses it and it reads better there.
- Never put these in `constants.ts`: user-facing text (goes to `messages/`), theme colour values (use CSS variables), secrets.
- There is no app-wide constants file. A shared constant lives with the `lib/` module it belongs to.

## Types

- Contract types come from `@devdigest/shared` with `import type` only (see `client/CLAUDE.md`); `lib/types.ts` re-exports them.
- A type used by one component stays in its file.

## Data

- Components and pages call hooks from `@/lib/hooks` (or a domain file such as `@/lib/hooks/reviews`). They do not call `api`, `fetch` or `useQuery` directly.
- A new endpoint gets a hook in the matching domain file; a new domain gets a new file, re-exported from `lib/hooks/index.ts`.
- Query keys are written inline in those files. Keep a query and the invalidations of its key consistent. Do not introduce a key factory for one change.
- Error and toast behaviour is defined in `client/CLAUDE.md`.

## Providers and app-wide state

React context and providers live in `lib/` (`providers.tsx`, `theme.tsx`, `toast.tsx`, `repo-context.tsx`). State that only one route needs stays in that route.
