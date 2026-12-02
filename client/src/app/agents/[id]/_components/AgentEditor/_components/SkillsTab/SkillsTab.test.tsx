import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor, within } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Agent, Skill } from "@devdigest/shared";
import agents from "../../../../../../../../messages/en/agents.json";
import skillMessages from "../../../../../../../../messages/en/skills.json";
import { SkillsTab } from "./SkillsTab";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const skill = (id: string, name: string, enabled = true): Skill => ({
  id,
  name,
  description: `${name} rules`,
  type: "custom",
  source: "manual",
  body: "b",
  enabled,
  version: 1,
});

const SKILLS = [skill("a", "alpha"), skill("b", "bravo"), skill("c", "charlie", false)];

/** An API holding the links in memory; returns the saved payloads. */
function stubApi() {
  let links = [
    { agent_id: "ag1", skill_id: "b", order: 0, enabled: true },
    { agent_id: "ag1", skill_id: "a", order: 1, enabled: false },
  ];
  const saved: [string, boolean][][] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const path = new URL(url).pathname;
    if (init?.method === "POST") {
      const next = JSON.parse(String(init.body)).links as { skill_id: string; enabled: boolean }[];
      saved.push(next.map((l) => [l.skill_id, l.enabled]));
      links = next.map((l, order) => ({ ...l, order, agent_id: "ag1" }));
    }
    return new Response(JSON.stringify(path === "/skills" ? SKILLS : links));
  });
  return saved;
}

async function renderTab() {
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="en" messages={{ agents, skills: skillMessages }}>
        <SkillsTab agent={{ id: "ag1" } as Agent} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
  await screen.findByText("1 of 3 enabled");
}

const rows = () => screen.getAllByTestId("skill-row");
const order = () => rows().map((row) => within(row).getByText(/alpha|bravo|charlie/).textContent);
const box = (name: string) => screen.getByRole("checkbox", { name });
const button = (name: string) => screen.getByRole("button", { name });

describe("SkillsTab", () => {
  it("lists linked skills in order, then the rest, and flags a globally disabled one", async () => {
    stubApi();
    await renderTab();
    expect(order()).toEqual(["bravo", "alpha", "charlie"]);
    expect(box("bravo")).toHaveAttribute("aria-checked", "true");
    expect(box("alpha")).toHaveAttribute("aria-checked", "false");
    expect(within(rows()[2]!).getByText("disabled globally")).toBeInTheDocument();
    // Only linked skills can be moved.
    expect(screen.queryByRole("button", { name: "Move charlie up" })).not.toBeInTheDocument();
    expect(button("Move bravo up")).toBeDisabled();
  });

  it("keeps positions on switch-off and appends on the first switch-on", async () => {
    const saved = stubApi();
    await renderTab();

    fireEvent.click(box("bravo"));
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0]).toEqual([["b", false], ["a", false]]);

    fireEvent.click(box("charlie"));
    await waitFor(() => expect(saved).toHaveLength(2));
    expect(saved[1]).toEqual([["b", false], ["a", false], ["c", true]]);
  });

  it("saves quick successive changes in click order, each on top of the last", async () => {
    const saved = stubApi();
    await renderTab();

    fireEvent.click(box("alpha"));
    await screen.findByText("2 of 3 enabled");
    fireEvent.click(button("Move alpha up"));

    await waitFor(() => expect(saved).toHaveLength(2));
    expect(saved[1]).toEqual([["a", true], ["b", true]]);
    await waitFor(() => expect(order()).toEqual(["alpha", "bravo", "charlie"]));
  });

  it("reorders by drag and drop", async () => {
    const saved = stubApi();
    await renderTab();
    const [bravo, alpha] = rows();

    fireEvent.dragStart(alpha!);
    fireEvent.dragOver(bravo!);
    fireEvent.drop(bravo!);

    await waitFor(() => expect(saved).toEqual([[["a", false], ["b", true]]]));
  });

  it("pauses reordering while filtering", async () => {
    stubApi();
    await renderTab();
    fireEvent.change(screen.getByLabelText("Filter skills…"), { target: { value: "alp" } });
    expect(order()).toEqual(["alpha"]);
    expect(screen.queryByRole("button", { name: "Move alpha up" })).not.toBeInTheDocument();
    expect(screen.getByText("Clear the filter to reorder.")).toBeInTheDocument();
  });
});
