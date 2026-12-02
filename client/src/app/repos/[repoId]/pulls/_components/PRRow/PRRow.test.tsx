import { describe, it, expect, afterEach, vi } from "vitest";
import { render, screen, cleanup, fireEvent, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { PrFindingPreview, PrMeta } from "@devdigest/shared";
import messages from "../../../../../../../messages/en/prReview.json";
import { COLUMN_KEYS, GRID } from "../../constants";
import { PRRow } from "./PRRow";

const push = vi.hoisted(() => vi.fn());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  push.mockClear();
});

function renderRow(o: Partial<PrMeta>) {
  const pr: PrMeta = {
    number: 482,
    title: "Add rate limiting",
    author: "marisa.koch",
    branch: "feat/rl",
    base: "main",
    head_sha: "a1b2c3d4",
    additions: 10,
    deletions: 2,
    files_count: 1,
    status: "reviewed",
    score: 61,
    ...o,
  };
  return render(
    <NextIntlClientProvider locale="en" messages={{ prReview: messages }}>
      <PRRow pr={pr} repoId="r1" />
    </NextIntlClientProvider>,
  );
}

describe("PRRow — cost column", () => {
  it("shows the total cost of the PR's successful runs", () => {
    renderRow({ cost_usd: 0.012 });
    expect(screen.getByTitle("Total cost of successful runs")).toHaveTextContent("$0.012");
  });

  it.each([null, undefined])("shows a dash when the cost is %s", (cost_usd) => {
    renderRow({ cost_usd });
    expect(screen.getByTitle("Total cost of successful runs")).toHaveTextContent("—");
    expect(screen.queryByText(/\$/)).not.toBeInTheDocument();
  });

  it("keeps header columns, grid tracks and row cells in step", () => {
    const { container } = renderRow({ cost_usd: 0.012 });
    expect(GRID.split(" ")).toHaveLength(COLUMN_KEYS.length);
    expect(container.firstElementChild!.children).toHaveLength(COLUMN_KEYS.length);
    expect(messages.list.columns.cost).toBe("Cost");
  });
});

const preview: PrFindingPreview[] = [
  {
    title: "Hardcoded secret",
    severity: "CRITICAL",
    category: "security",
    file: "src/config.ts",
    start_line: 11,
    end_line: 11,
    confidence: 0.95,
    rationale: "A live key is committed.",
  },
  {
    title: "Missing rate limit",
    severity: "CRITICAL",
    category: "bug",
    file: "src/api.ts",
    start_line: 4,
    end_line: 9,
    confidence: 0.7,
    rationale: "The route is unbounded.",
  },
  {
    title: "Slow lookup",
    severity: "WARNING",
    category: "perf",
    file: "src/db.ts",
    start_line: 20,
    end_line: 20,
    confidence: 0.6,
    rationale: "This scans the whole table.",
  },
];

const withFindings: Partial<PrMeta> = {
  findings_critical: 2,
  findings_warning: 4,
  findings_suggestion: 0,
  findings_preview: preview,
};

describe("PRRow — findings column", () => {
  const cell = (container: HTMLElement) =>
    container.firstElementChild!.children[COLUMN_KEYS.indexOf("findings")] as HTMLElement;
  const trigger = () => screen.getByRole("img", { name: "2 Critical" }).parentElement!;
  const heading = () => screen.queryByText("6 findings");

  it("sits between score and status among eight columns", () => {
    const { container } = renderRow(withFindings);
    expect(COLUMN_KEYS).toHaveLength(8);
    expect(COLUMN_KEYS.slice(3, 6)).toEqual(["score", "findings", "status"]);
    expect(cell(container)).toContainElement(trigger());
    expect(messages.list.columns.findings).toBe("Findings");
  });

  it("hides the levels without findings", () => {
    const { container } = renderRow(withFindings);
    const levels = within(cell(container)).getAllByRole("img");
    expect(levels.map((l) => l.getAttribute("aria-label"))).toEqual(["2 Critical", "4 Warning"]);
    expect(levels.map((l) => l.textContent)).toEqual(["2", "4"]);
  });

  it.each([null, 0])("shows a dash and no preview when every count is %s", (count) => {
    const { container } = renderRow({
      findings_critical: count,
      findings_warning: count,
      findings_suggestion: count,
      findings_preview: count === null ? null : [],
    });
    expect(cell(container)).toHaveTextContent("—");
    expect(within(cell(container)).queryByRole("img")).not.toBeInTheDocument();
    fireEvent.mouseEnter(cell(container).firstElementChild!);
    expect(screen.queryByText(/finding/)).not.toBeInTheDocument();
  });

  it("opens the preview on hover and closes it when the pointer leaves", () => {
    renderRow(withFindings);
    expect(heading()).not.toBeInTheDocument();

    fireEvent.mouseEnter(trigger());
    expect(heading()).toBeInTheDocument();
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent("Hardcoded secret");
    expect(cards[0]).toHaveTextContent("src/config.ts:11");
    expect(cards[0]).toHaveTextContent("95% conf");
    expect(cards[0]).toHaveTextContent("A live key is committed.");
    expect(cards[1]).toHaveTextContent("src/api.ts:4-9");
    expect(within(cards[2]!).getByTitle("Warning")).toBeInTheDocument();

    fireEvent.mouseLeave(trigger());
    expect(heading()).not.toBeInTheDocument();
  });

  it("stays open while the pointer moves into the preview", () => {
    renderRow(withFindings);
    fireEvent.mouseEnter(trigger());
    fireEvent.mouseOut(trigger(), { relatedTarget: screen.getByText("Slow lookup") });
    expect(heading()).toBeInTheDocument();
  });

  it("closes on a page scroll or resize, not on a scroll inside the preview", () => {
    renderRow(withFindings);

    fireEvent.mouseEnter(trigger());
    fireEvent.scroll(screen.getByText("6 findings"));
    expect(heading()).toBeInTheDocument();
    fireEvent.scroll(window);
    expect(heading()).not.toBeInTheDocument();

    fireEvent.mouseEnter(trigger());
    fireEvent(window, new Event("resize"));
    expect(heading()).not.toBeInTheDocument();
  });

  it("makes no request on hover", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    renderRow(withFindings);
    fireEvent.mouseEnter(trigger());
    expect(heading()).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("does not open the PR on a click in the preview, unlike a click on the row", () => {
    const { container } = renderRow(withFindings);
    fireEvent.mouseEnter(trigger());
    fireEvent.click(screen.getByText("Hardcoded secret"));
    expect(push).not.toHaveBeenCalled();

    fireEvent.click(container.firstElementChild!);
    expect(push).toHaveBeenCalledWith("/repos/r1/pulls/482");
  });
});
