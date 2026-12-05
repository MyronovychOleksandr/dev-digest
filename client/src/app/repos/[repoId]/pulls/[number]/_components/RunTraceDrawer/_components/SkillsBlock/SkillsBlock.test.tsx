import { describe, it, expect, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { RunTrace } from "@devdigest/shared";
import messages from "../../../../../../../../../../messages/en/runs.json";
import { SkillsBlock } from "./SkillsBlock";

afterEach(cleanup);

const TEXT = '<skill name="dto-naming" type="convention">\nUse snake_case.\n</skill>';

function trace(extra: Partial<RunTrace["prompt_assembly"]>, calls: string[] = ["single-pass"]): RunTrace {
  return {
    config: { agent: "API", model: "gpt-4.1", source: "local" },
    stats: { duration_ms: 1, tokens_in: 1, tokens_out: 1, findings: 0, grounding: "0/0 passed" },
    prompt_assembly: { system: "s", skills: TEXT, user: "u", ...extra },
    tool_calls: calls.map((meta) => ({ tool: "review_file", args: "a.ts", meta, ms: 1 })),
    raw_output: "",
    memory_pulled: [],
    specs_read: [],
    log: [],
  };
}

const USED = [
  { id: "2", name: "error-codes", version: 3, tokens: 1100 },
  { id: "1", name: "dto-naming", version: 1, tokens: 140 },
];

function renderBlock(value: RunTrace) {
  return render(
    <NextIntlClientProvider locale="en" messages={{ runs: messages }}>
      <SkillsBlock trace={value} text={TEXT} />
    </NextIntlClientProvider>,
  );
}

describe("SkillsBlock", () => {
  it("shows the count and tokens, then each skill in prompt order", () => {
    renderBlock(trace({ skills_used: USED, skills_tokens: 1240 }));
    expect(screen.getByText("2 skills · ≈1,240 tokens")).toBeInTheDocument();

    fireEvent.click(screen.getByText("Skills (dynamic)"));
    expect(screen.getAllByRole("listitem").map((li) => li.textContent)).toEqual([
      "error-codes · v3 · ≈1,100 tokens",
      "dto-naming · v1 · ≈140 tokens",
    ]);
    expect(screen.getByText(/Use snake_case/)).toBeInTheDocument();
  });

  it("says the block repeats in every call of a map-reduce run", () => {
    const calls = ["map-reduce", "map-reduce", "map-reduce"];
    renderBlock(trace({ skills_used: USED.slice(1), skills_tokens: 140 }, calls));
    expect(screen.getByText("1 skill · ≈140 tokens · per call × 3 calls")).toBeInTheDocument();
  });

  it("shows only the text for a trace saved without skill details", () => {
    renderBlock(trace({}));
    fireEvent.click(screen.getByText("Skills (dynamic)"));
    expect(screen.queryByText(/≈/)).not.toBeInTheDocument();
    expect(screen.queryByRole("listitem")).not.toBeInTheDocument();
    expect(screen.getByText(/Use snake_case/)).toBeInTheDocument();
  });
});
