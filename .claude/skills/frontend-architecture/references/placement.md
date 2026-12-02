# Placement: route-local or shared

Paths are relative to `client/src`.

## Levels

Code starts at the lowest level and moves up only when a consumer outside that level appears.

| Level | Components | Functions and constants |
|---|---|---|
| One component | `<Name>/_components/<Child>/` | `<Name>/helpers.ts`, `<Name>/constants.ts` |
| One route segment and its children | `app/<segment>/_components/<Name>/` | `app/<segment>/helpers.ts`, `constants.ts` |
| Whole app | `components/<kebab-case>/` | `lib/<topic>.ts` |

Examples in the repo:

- `app/repos/[repoId]/pulls/helpers.ts`: `severityCounts` serves `FindingsCell` and `FindingsPreview`, so it sits at the segment root.
- `app/agents/_components/AgentCard/`: used by `/agents` and by `agents/[id]/page.tsx`, so it sits in the parent segment.
- `components/run-cost-badge/`, `lib/format-run.ts`: shared across the app.

The `_` prefix keeps a folder out of routing. For route segments and special files see `next-best-practices` (`file-conventions.md`).

## Import direction

```
vendor (@devdigest/ui, @devdigest/shared)  <-  lib, components  <-  app
```

- Allowed: your own folder, your ancestors' `_components` / `helpers.ts` / `constants.ts`, and shared code.
- Not allowed: a sibling component's internals, a child route's or another route's `_components`, and any import from `app/` inside `lib/` or `components/`.
- Use `@/...` for shared code and relative paths inside a route tree.

Nothing lints this today, so check it by reading the import lines.

## Second consumer: move it up

When something local gets a second consumer outside its level, move it to the nearest level that contains both. Do not import it from its old private place.

### Illustration from the repo: `lineLabel`

`lineLabel` was written for `FindingCard`, on the PR detail route:

```
app/repos/[repoId]/pulls/
├── helpers.ts                              <- nearest common level
├── _components/FindingsPreview/            <- second consumer (PR list)
└── [number]/_components/FindingCard/
    └── helpers.ts                          <- lineLabel lives here today
```

The PR list's hover card needed the same line format and imports it downward:

```ts
// pulls/_components/FindingsPreview/FindingsPreview.tsx
import { lineLabel } from "../../[number]/_components/FindingCard/helpers";
```

Why it matters: renaming or restructuring `FindingCard`, a private part of a child route, now breaks the PR list.

What the rule says to do:

1. Move `lineLabel` to `pulls/helpers.ts`, the nearest level above both consumers.
2. Point both imports there.
3. If a consumer outside `pulls/` appears later, move it again, to `lib/`.

The code still has the downward import. Treat it as a known deviation: do not copy the pattern, and fix it only when asked or when the task already changes these files.

## Before moving something up

- The second consumer must exist now, not be expected.
- The two uses must mean the same thing. If they only look alike and would change for different reasons, keep two copies.
- When the last-but-one consumer disappears, move the code back down.
