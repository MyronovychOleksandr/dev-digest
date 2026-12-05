# Insights: reviewer-core

## What Works

## What Doesn't Work

## Codebase Patterns

- 2026-12-02 [pattern] The task line reaches the user message outside `<untrusted>` although it quotes the author-controlled PR title → any new delimiter that carries authority (like `<skill>`) must also be broken in `task`, and in `wrapUntrusted` closers use a case- and space-insensitive match. Evidence: server/src/modules/reviews/helpers.ts:94, reviewer-core/src/prompt.ts:137

## Tool & Library Notes

## Recurring Errors & Fixes

## Session Notes

## Open Questions
