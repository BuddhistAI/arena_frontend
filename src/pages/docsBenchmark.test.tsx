import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Docs from "./Docs";
import prompt from "../content/docs/create-a-benchmark-prompt.md?raw";
import skillPrompt from "../content/docs/improve-a-skill-prompt.md?raw";
import instructions from "../content/docs/create-a-benchmark-ai.md?raw";

const open = (section = "create-a-benchmark") => render(
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={[`/docs#${section}`]}><Docs /></MemoryRouter>
  </QueryClientProvider>,
);

describe("Docs: texts for your own AI", () => {
  it("copies the text for the person's AI, which links to the instructions", async () => {
    const user = userEvent.setup();
    open();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Create a benchmark with your AI");
    await user.click(screen.getByRole("button", { name: "Copy the text" }));
    expect(await navigator.clipboard.readText()).toBe(prompt.trim());
    expect(prompt).toContain("https://buddhistai.org/llms/create-a-benchmark.md");
  });

  it("has a second text, to create and improve a skill", async () => {
    const user = userEvent.setup();
    open("improve-a-skill");
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Create and improve a skill with your AI");
    await user.click(screen.getByRole("button", { name: "Copy the text" }));
    expect(await navigator.clipboard.readText()).toBe(skillPrompt.trim());
    expect(skillPrompt).toContain("https://buddhistai.org/llms/improve-a-skill.md");
  });

  it("copies the whole instructions for an AI that cannot open links", async () => {
    const user = userEvent.setup();
    open();
    const details = screen.getByText("If your AI cannot open the link, open the instructions here").closest("details")!;
    await user.click(within(details).getByText("Copy the instructions"));
    expect(await navigator.clipboard.readText()).toBe(instructions.trim());
  });

  it("says so when the browser does not allow copying", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("not allowed"));
    open();
    await user.click(screen.getByRole("button", { name: "Copy the text" }));
    expect(screen.getByRole("alert")).toHaveTextContent("Select it and copy it yourself.");
  });
});
