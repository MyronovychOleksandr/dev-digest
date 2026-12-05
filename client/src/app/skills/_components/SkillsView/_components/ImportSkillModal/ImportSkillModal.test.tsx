import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import messages from "../../../../../../../messages/en/skills.json";
import { ImportSkillModal } from "./ImportSkillModal";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const PREVIEW = {
  name: "error-codes",
  description: "",
  type: "convention",
  body: "Use 422. <!-- hidden note -->",
  source_path: "error-codes/SKILL.md",
  ignored_files: ["error-codes/run.sh"],
  warnings: ["The file contains HTML comments, which a rendered preview hides."],
};

function stubFetch(handler: (path: string) => { status?: number; body: unknown }) {
  const calls: { path: string; body: Record<string, unknown> }[] = [];
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) => {
    const path = new URL(url).pathname;
    calls.push({ path, body: init?.body ? JSON.parse(String(init.body)) : {} });
    const { status = 200, body } = handler(path);
    return new Response(JSON.stringify(body), { status });
  });
  return calls;
}

function renderModal() {
  const onImported = vi.fn();
  const onClose = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <NextIntlClientProvider locale="en" messages={{ skills: messages }}>
        <ImportSkillModal onClose={onClose} onImported={onImported} />
      </NextIntlClientProvider>
    </QueryClientProvider>,
  );
  return { onImported, onClose };
}

function choose(file: File) {
  fireEvent.change(screen.getByLabelText("Skill file"), { target: { files: [file] } });
}

const saveButton = () => screen.getByRole("button", { name: /Save skill/ });

describe("ImportSkillModal", () => {
  it("previews without saving, shows the body as written, then saves on confirm", async () => {
    const calls = stubFetch((path) =>
      path === "/skills/import/preview" ? { body: PREVIEW } : { status: 201, body: { id: "s1" } },
    );
    const { onImported } = renderModal();
    expect(saveButton()).toBeDisabled();

    choose(new File(["zip-bytes"], "codes.zip"));
    expect(await screen.findByText("Use 422. <!-- hidden note -->")).toBeInTheDocument();
    expect(screen.getByText("error-codes/run.sh")).toBeInTheDocument();
    expect(screen.getByText(PREVIEW.warnings[0]!)).toBeInTheDocument();
    expect(calls).toEqual([
      {
        path: "/skills/import/preview",
        body: { filename: "codes.zip", content_base64: btoa("zip-bytes") },
      },
    ]);

    // The file had no description, and the API requires one.
    expect(saveButton()).toBeDisabled();
    fireEvent.change(screen.getByLabelText("Description"), { target: { value: "Flag wrong codes." } });
    fireEvent.click(saveButton());

    await waitFor(() => expect(onImported).toHaveBeenCalledWith("s1"));
    expect(calls[1]).toEqual({
      path: "/skills",
      body: {
        name: "error-codes",
        description: "Flag wrong codes.",
        type: "convention",
        body: PREVIEW.body,
        source: "imported_file",
      },
    });
  });

  it("saves nothing when cancelled", async () => {
    const calls = stubFetch(() => ({ body: PREVIEW }));
    const { onClose } = renderModal();
    choose(new File(["x"], "a.md"));
    await screen.findByText("Read from error-codes/SKILL.md");
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onClose).toHaveBeenCalled();
    expect(calls.map((c) => c.path)).toEqual(["/skills/import/preview"]);
  });

  it.each([
    ["another file type", new File(["x"], "run.sh"), "Choose a .md or .zip file."],
    ["an oversized file", new File([new Uint8Array(1_048_577)], "a.md"), "The file is larger than 1 MB."],
  ])("refuses %s without uploading it", async (_label, file, message) => {
    const calls = stubFetch(() => ({ body: PREVIEW }));
    renderModal();
    choose(file);
    expect(await screen.findByRole("alert")).toHaveTextContent(message);
    expect(calls).toHaveLength(0);
  });

  it("shows the parse error and lets another file be chosen", async () => {
    stubFetch(() => ({ status: 422, body: { error: { message: "The archive is damaged" } } }));
    renderModal();
    choose(new File(["x"], "a.zip"));
    expect(await screen.findByRole("alert")).toHaveTextContent("The archive is damaged");
    expect(screen.getByLabelText("Skill file")).toBeEnabled();
  });
});
