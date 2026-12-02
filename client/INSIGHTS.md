# Insights: client

## What Works

- 2026-12-02 [works] For a list that saves on every click, give the mutation a per-record `scope` (saves run in click order), write the cache in `onMutate`, and refetch that list only when `isMutating` is 1 → otherwise a refetch between queued saves undoes what the user sees. Evidence: client/src/lib/hooks/agents.ts:106, client/src/lib/hooks/agents.ts:118

## What Doesn't Work

## Codebase Patterns

## Tool & Library Notes

- 2026-11-30 [tool] `fireEvent.scroll(window)` gives a capture-phase listener `e.target === window`, and `element.contains(window)` throws "parameter 1 is not of type 'Node'" in jsdom → check `e.target instanceof Node` before `contains`, do not just cast. Evidence: client/src/app/repos/[repoId]/pulls/_components/FindingsCell/FindingsCell.tsx:28

## Recurring Errors & Fixes

- 2026-11-26 [error] Tests that move FindingCard focus print React's "Updating a style property during rerender (borderColor) … (borderLeftColor)" → it is not caused by your change. It is a real defect: a focus-only update of `borderColor` also overwrites the left side, so a card that loses focus should lose its severity stripe colour (confirmed with jsdom style semantics, not in a browser). Evidence: client/src/app/repos/[repoId]/pulls/[number]/_components/FindingCard/styles.ts:10, client/src/app/repos/[repoId]/pulls/[number]/_components/FindingCard/styles.ts:13

## Session Notes

## Open Questions

- 2026-11-26 [question] `RunStatus` is mounted only while `liveRunIds` is non-empty, and that list comes from a 4 s poll. If the poll empties it before the SSE stream closes, `onDone` (the PR page's query invalidations) may never fire. Not reproduced → verify before relying on `onDone` for freshness. Evidence: client/src/app/repos/[repoId]/pulls/[number]/_components/FindingsTab/FindingsTab.tsx:82, client/src/lib/hooks/reviews.ts:33
