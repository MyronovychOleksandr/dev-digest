import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { Skill } from "@devdigest/shared";
import messages from "../../../../../../../messages/en/skills.json";
import { ToastProvider } from "../../../../../../lib/toast";
import { SkillEditor } from "./SkillEditor";

let tab = "config";
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useSearchParams: () => new URLSearchParams({ tab }),
}));

afterEach(() => {
  cleanup();
  tab = "config";
});

const SKILL: Skill = {
  id: "s1",
  name: "dto-naming",
  description: "Flag camelCase response keys.",
  type: "convention",
  source: "manual",
  body: "# Naming\nUse snake_case.",
  enabled: true,
  version: 2,
};

function tree(qc: QueryClient) {
  return (
    <QueryClientProvider client={qc}>
      <NextIntlClientProvider locale="en" messages={{ skills: messages }}>
        <ToastProvider>
          <SkillEditor skill={SKILL} />
        </ToastProvider>
      </NextIntlClientProvider>
    </QueryClientProvider>
  );
}

const saveButton = () => screen.getByRole("button", { name: /Save skill/ });

describe("SkillEditor", () => {
  it("enables Save only for a valid change", () => {
    render(tree(new QueryClient()));
    expect(saveButton()).toBeDisabled();

    const name = screen.getByLabelText("Name");
    fireEvent.change(name, { target: { value: "Not Kebab" } });
    expect(saveButton()).toBeDisabled();
    expect(screen.getByText(messages.form.errors.name)).toBeInTheDocument();

    fireEvent.change(name, { target: { value: "dto-names" } });
    expect(saveButton()).toBeEnabled();
  });

  it("keeps the unsaved body across tabs and previews it", () => {
    const qc = new QueryClient();
    const { rerender } = render(tree(qc));
    fireEvent.change(screen.getByDisplayValue(/Use snake_case/), {
      target: { value: "## Draft heading" },
    });

    tab = "preview";
    rerender(tree(qc));
    expect(screen.getByRole("heading", { name: "Draft heading" })).toBeInTheDocument();

    tab = "config";
    rerender(tree(qc));
    expect(screen.getByDisplayValue("## Draft heading")).toBeInTheDocument();
  });
});
