# Components: folder, splitting, naming

Paths are relative to `client/src`.

## Page files

`page.tsx` reads as an entry point. The clearest form renders one view component:

```tsx
import { AgentsListView } from "./_components/AgentsListView";

export default function AgentsPage() {
  return <AgentsListView />;
}
```

See `app/agents/page.tsx` and `app/settings/[section]/page.tsx`. Some pages compose several route components and hold logic themselves (`app/repos/[repoId]/pulls/page.tsx` filters and sorts inline). Do not add more of that: new view logic goes into a component, a hook or a helper.

## Component folder

```
<Name>/
├── <Name>.tsx          component (required)
├── index.ts            public entry (required)
├── <Name>.test.tsx     test
├── styles.ts           export const s = { ... }
├── constants.ts
├── helpers.ts          pure functions
└── _components/        sub-components used only here
```

Create an optional file only when there is something to put in it.

## When to split

Size and prop limits are in `react-best-practices` (Component Design). This skill adds where the pieces go:

| What you extract | Where it goes |
|---|---|
| A part with its own state, data or test | `_components/<Child>/` folder |
| A tab, panel or modal of a view | its own folder under the view's `_components/` |
| A tiny presentational piece used only in this file | stays in the file |
| Several tiny pieces shared by sibling sub-components | one file in `_components/` (`RunTraceDrawer/_components/atoms.tsx`) |
| Calculation or formatting | `helpers.ts` |
| Effects and subscriptions that belong together | a hook |
| Inline style objects | `styles.ts` |

Split along responsibility, not line count alone: each piece should be nameable by what it shows or does. If the only name you can find is `<Name>Part2`, the boundary is wrong.

`components/app-shell/` is a worked example: a thin orchestrator component with its concerns in `hooks/`.

## Naming

| Item | Convention | Example |
|---|---|---|
| Route component folder and file | PascalCase | `_components/FindingCard/FindingCard.tsx` |
| Shared component folder | kebab-case, file PascalCase | `components/run-cost-badge/RunCostBadge.tsx` |
| Multi-component shared folder | kebab-case folder, PascalCase subfolders | `components/diff-viewer/DiffViewer/` |
| `lib` module | kebab-case | `lib/format-run.ts` |
| Hook file inside a component | camelCase with `use` | `hooks/useGlobalShortcuts.ts` |
| Fixed names | `helpers.ts`, `constants.ts`, `styles.ts`, `index.ts` | |

There are no `utils.ts` files. Use `helpers.ts` locally and a topic name in `lib/`.

## `index.ts`

```ts
export { RunCostBadge, default } from "./RunCostBadge";
```

- Export the component and the types its consumers need, nothing else.
- Import a component folder through its `index.ts`. Inside the folder, import files directly, so there is no cycle through the entry.
- Do not add barrels that gather many folders. `@devdigest/ui` and `lib/hooks` already exist and stay.
