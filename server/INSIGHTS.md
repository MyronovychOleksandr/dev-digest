# Insights: server

## What Works

## What Doesn't Work

## Codebase Patterns

- 2026-11-26 [pattern] A run row turns terminal (`completeAgentRun`) before its trace is saved, so right after `waitForPrRuns` returns, `GET /runs/:id/trace` can still 404 → in tests poll the trace route until 200. Evidence: server/src/modules/reviews/run-executor.ts:249, server/src/modules/reviews/run-executor.ts:297, server/test/helpers/runs.ts:23
- 2026-11-30 [pattern] A review row is inserted before its run turns `done`, so reading `reviews` alone can pick up a review of an unfinished run → when only successful reviews must count, left-join `agent_runs` and require `run_id IS NULL` (seeded reviews) or `status = 'done'`. The PR list's score/cost query does not filter this way. Evidence: server/src/modules/reviews/run-executor.ts:224, server/src/modules/reviews/run-executor.ts:249, server/src/modules/pulls/repository.ts:23
- 2026-11-30 [pattern] Correction to 2026-11-30 "A review row is inserted": only the PR list's score query still reads reviews unfiltered; cost is now summed from `agent_runs` with `status = 'done'`. Evidence: server/src/modules/pulls/routes.ts:124, server/src/modules/pulls/repository.ts:21
- 2026-11-30 [pattern] A run that ends in the executor as failed or cancelled stores `tokens_in`/`tokens_out` = 0, while a running or boot-reaped run keeps NULL → treat 0 and NULL alike as "no usage" when showing or aggregating tokens. Evidence: server/src/modules/reviews/run-executor.ts:87, server/src/modules/reviews/run-executor.ts:312, server/src/modules/reviews/repository/run.repo.ts:108

## Tool & Library Notes

- 2026-11-26 [tool] The integration test "run all enabled agents" mocks only the openai LLM, but seeded agents use openrouter → with a real `OPENROUTER_API_KEY` it can make paid calls. Run `*.it.test.ts` with `USERPROFILE`/`HOME` set to an empty dir (hides `~/.devdigest/secrets.json`), the API key env vars set empty, and `DOCKER_CONFIG` pointing at the real `~/.docker`. Evidence: server/test/reviews.it.test.ts:400
- 2026-12-02 [tool] CI installs with pnpm 10 (`--frozen-lockfile`), while a newer local pnpm (12.23 seen) rewrites unrelated peer annotations in `pnpm-lock.yaml` on `pnpm add` → after adding a dependency, restore the lock file and regenerate it with `npx -y pnpm@10 install --lockfile-only`, then check the diff only adds lines. Evidence: .github/workflows/server-unit.yml:47, server/pnpm-lock.yaml:50
- 2026-12-02 [tool] Windows PowerShell 5.1 `Compress-Archive` stores zip entry names with `\`, not `/` → split archive paths on both; the skill importer does so for base names but not for the folder name or the `__MACOSX/` check. Evidence: server/src/modules/skills/helpers.ts:61, server/src/modules/skills/helpers.ts:227
- 2026-12-02 [tool] Correction to 2026-12-02 "Windows PowerShell 5.1": the skill importer now splits entry paths on both separators in one place (`pathParts`) → reuse it for any new archive path logic. Evidence: server/src/modules/skills/helpers.ts:227, server/test/skills-import.test.ts:95
- 2026-12-02 [tool] `fflate` `unzipSync` does not report encryption: an entry with the "encrypted" flag set is returned as bytes without an error → check the flag in the zip central directory before trusting the content. Evidence: server/src/modules/skills/helpers.ts:49, server/src/modules/skills/helpers.ts:107

## Recurring Errors & Fixes

- 2026-11-26 [error] On Windows 8 unit tests fail for platform reasons: 6 in `indexer-pipeline` (ENOENT, the helper splits paths on `/` only) and 2 in `git-adapter-safety` (backslash paths, CRLF checkout) → do not treat them as a regression from unrelated changes. Evidence: server/test/indexer-pipeline.test.ts:142, server/test/git-adapter-safety.test.ts:45, server/test/git-adapter-safety.test.ts:68

## Session Notes

## Open Questions
