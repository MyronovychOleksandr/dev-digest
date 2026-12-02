---
name: frontend-architecture
description: "ALWAYS invoke when adding, moving, splitting or renaming files in client/ (pages, components, hooks, helpers, constants, tests), or when deciding where frontend code belongs. Do not create or relocate any file under client/src without this skill."
metadata:
  version: "1.0.0"
---

# Frontend architecture (`client/`)

Where code lives in `client/` and how it is split. It records the conventions the repo already follows. Performance is out of scope.

## When to apply

- Adding a page, component, hook, helper, constant or test under `client/src`
- Splitting a large component, or moving or renaming files
- A second consumer appears for something that is local today
- Reviewing a diff for placement and import direction

## Precedence

1. `client/CLAUDE.md` (styling, i18n, data, security, test rules). It wins over every skill.
2. This skill: placement and organization.
3. `react-best-practices` and `next-best-practices`: component design, hooks, Next.js file conventions. Where `react-best-practices` suggests Tailwind classes, Axios, Vite or `useApiQuery`, follow `client/CLAUDE.md` instead.

## Where things go

Paths are relative to `client/src`.

| What | Where |
|---|---|
| Route entry | `app/<route>/page.tsx`, kept thin |
| Component used by one route | `app/<route>/_components/<Name>/` |
| Sub-component of one component | `<Name>/_components/<Child>/` |
| Component used across routes | `components/<kebab-case>/` |
| UI primitive | `@devdigest/ui` (`vendor/ui`), imported from the barrel |
| Pure function | `helpers.ts` beside its consumers, or `lib/<topic>.ts` |
| Constant | `constants.ts` beside its consumers |
| Server data (queries, mutations) | `lib/hooks/<domain>.ts` on top of `lib/api.ts` |
| UI behaviour hook for one component | beside it (see `components/app-shell/hooks/`) |
| User-facing string | `client/messages/en/<namespace>.json` |
| Unit or component test | beside the file under test |
| Browser flow | `e2e/` |

## Core rules

1. **Start local.** Put code next to its only consumer. Do not create a shared module for a possible future use.
2. **Second consumer: move it up** to the nearest level both consumers share. Move it, do not import it from where it was.
3. **Imports go up, never sideways or down.** A file may use its own folder, the `_components`, `helpers.ts` and `constants.ts` of its ancestors, and shared code. It must not reach into a sibling's or a child route's private files.
4. **Shared code never imports from `app/`.**
5. **Components render.** Calculations go to pure functions, React-bound logic to hooks, requests to `lib/hooks`.
6. **A function that calls no hooks is not a hook.** No `use` prefix; it belongs in `helpers.ts` or `lib/`.
7. **`index.ts` is one folder's public entry.** No new barrels that re-export many folders.
8. **Do not refactor unasked.** Existing deviations are not examples to copy, and not a reason to widen your diff. Mention them instead.

## Details (read the one you need)

| Question | File |
|---|---|
| Page component or shared? When to move it up? | [references/placement.md](references/placement.md) |
| How to split a component, name files, write `index.ts`? | [references/components.md](references/components.md) |
| Where do business logic, helpers, constants and data go? | [references/logic.md](references/logic.md) |
| Where do tests go? | [references/testing.md](references/testing.md) |

## Related skills

- `react-best-practices`: component size and props limits, state, effects
- `next-best-practices`: special files, route segments, RSC boundaries
- `react-testing-library`: how to write the tests

Sources and rationale: [README.md](README.md). History: [CHANGELOG.md](CHANGELOG.md).
