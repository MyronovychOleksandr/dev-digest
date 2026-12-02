import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import type { Skill } from "@devdigest/shared";
import messages from "../../../../../../../messages/en/skills.json";
import { SkillCard } from "./SkillCard";

afterEach(cleanup);

const SKILL: Skill = {
  id: "s1",
  name: "secret-gate",
  description: "Flag committed secrets.",
  type: "security",
  source: "imported_file",
  body: "rules",
  enabled: false,
  version: 1,
};

function renderCard(skill: Skill) {
  const onOpen = vi.fn();
  const onToggle = vi.fn();
  render(
    <NextIntlClientProvider locale="en" messages={{ skills: messages }}>
      <SkillCard skill={skill} active={false} onOpen={onOpen} onToggle={onToggle} />
    </NextIntlClientProvider>,
  );
  return { onOpen, onToggle };
}

describe("SkillCard", () => {
  it("marks an imported, still disabled skill as needing vetting", () => {
    renderCard(SKILL);
    expect(screen.getByText("needs vetting")).toBeInTheDocument();
    expect(screen.getByText("Imported")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "secret-gate" })).toHaveAttribute("href", "/skills/s1");
  });

  it("drops the mark once the skill is enabled", () => {
    renderCard({ ...SKILL, enabled: true });
    expect(screen.queryByText("needs vetting")).not.toBeInTheDocument();
  });

  it("toggles without opening the skill", () => {
    const { onOpen, onToggle } = renderCard({ ...SKILL, source: "manual" });
    fireEvent.click(screen.getByRole("switch"));
    expect(onToggle).toHaveBeenCalledWith(true);
    expect(onOpen).not.toHaveBeenCalled();
  });

  it("locks the switch while an imported skill needs vetting", () => {
    const { onOpen, onToggle } = renderCard(SKILL);
    const toggle = screen.getByRole("switch");
    expect(toggle).toBeDisabled();
    expect(screen.getByTitle("Open and review before enabling")).toContainElement(toggle);
    fireEvent.click(toggle);
    expect(onToggle).not.toHaveBeenCalled();
    expect(onOpen).not.toHaveBeenCalled();
  });
});
