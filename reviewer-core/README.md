# `@devdigest/reviewer-core` — the review engine

Pure review logic: **diff → prompt → LLM → grounded findings**. No database,
GitHub, or filesystem; the only side effect is an LLM call through an **injected**
`LLMProvider`, which is what makes it mock-testable.

In the starter the **server** (`@devdigest/api`) is its only consumer — for local
reviews in the studio. (The CI runner that runs the same engine in GitHub Actions
is added back in the Export-to-CI milestone, M6.) The server wires it via a tsconfig
path alias (`@devdigest/reviewer-core` → `../reviewer-core/src`) and consumes the
TypeScript **source** directly (tsx in dev, vitest in tests). The package never
emits JS — its `build` is a type-check.

## Pipeline

```mermaid
flowchart LR
  IN["inputs<br/>diff · system prompt · repo map"] --> PROMPT["assemblePrompt()<br/>prompt.ts"]
  PROMPT --> WRAP["wrapUntrusted() + INJECTION_GUARD<br/>fence untrusted content vs prompt injection"]
  WRAP --> LLM["LLMProvider (injected)<br/>llm/openrouter.ts"]
  LLM --> STRUCT["structured output<br/>llm/structured.ts<br/>Zod → JSON Schema · parse-with-repair"]
  STRUCT --> GROUND["groundFindings()<br/>grounding.ts<br/>mechanical citation gate vs the diff"]
  GROUND --> OUT["Review<br/>verdict · score · grounded findings"]
```

The grounding step is the mandatory gate: a finding that doesn't cite a real line
in the diff is dropped, so the engine can't hallucinate locations. The score is
recomputed deterministically from the **surviving** findings, not trusted from the
model. `review/run.ts` orchestrates the run (single-pass by default).

The server passes the diff, system prompt, PR description, repo-intel context
(`repoMap`, `callers`) and the agent's active `skills`. The `memory` and `specs`
slots are for later milestones. An empty slot leaves its section out of the
prompt. There is also a `reduce()`/map-reduce path and a `toReview()` CI payload
helper.

### Skills

`skills` is `PromptSkill[]` (`{ name, type, body }`), already filtered and ordered
by the caller. Each becomes a `<skill name="…" type="…">` block under
`## Skills / rules`; the array order is the block order.

- Skills are operator-approved review rules, so they are not wrapped in
  `<untrusted>`. `SKILL_GUARD`, added to the system message only when there are
  skills, keeps them below the security rules and the response format.
- `formatSkillBlock` breaks any `skill` or `untrusted` tag inside a body, and a
  `<skill` tag in the task line is broken too (it quotes the PR title).
- Without skills the prompt is the same as if the feature did not exist.

## Public API

Exported from `src/index.ts`: `assemblePrompt` / `wrapUntrusted` /
`formatSkillBlock` / `PromptSkill` (prompt),
`groundFindings` / `groundingSummary` (grounding), `toJsonSchema` / `extractJson`
/ `parseWithRepair` (structured output), plus the `run` entrypoint and
`reduce`. Contracts (`Review`, `Finding`, `Verdict`, …) come from
`@devdigest/shared`.

## Testing

`npm test` (vitest) — hermetic units with a stubbed `LLMProvider`: prompt
assembly, the grounding gate, `toReview` selection, and a full `run`. No keys,
no network. `npm run typecheck` doubles as the build. See
[`../TESTING.md`](../TESTING.md).
