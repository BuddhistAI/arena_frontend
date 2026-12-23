import "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import Docs from "./Docs";
import prompt from "../content/docs/create-a-benchmark-prompt.md?raw";
import instructions from "../content/docs/create-a-benchmark-ai.md?raw";

const open = () => render(
  <QueryClientProvider client={new QueryClient()}>
    <MemoryRouter initialEntries={["/docs#create-a-benchmark"]}><Docs /></MemoryRouter>
  </QueryClientProvider>,
);

describe("Docs: create a benchmark with your AI", () => {
  it("copies the text for the person's AI, which links to the instructions", async () => {
    const user = userEvent.setup();
    open();
    expect(screen.getByRole("heading", { level: 2 })).toHaveTextContent("Create a benchmark with your AI");
    await user.click(screen.getByRole("button", { name: "Copy the text" }));
    expect(await navigator.clipboard.readText()).toBe(prompt.trim());
    expect(prompt).toContain("https://buddhistai.org/llms/create-a-benchmark.md");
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
