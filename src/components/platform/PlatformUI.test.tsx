import "../../i18n";
import { useState } from "react";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ContextTagPicker, MethodTabs, ScopeFilters } from "./PlatformUI";
import { applyScopeToParams, csvCell, scopeApiFilters, scopeFromParams } from "./platformUtils";
import type { EvaluationMethod, ScopeSelection } from "../../types/platform";

function TagForm() {
  const [tags, setTags] = useState<string[]>([]);
  return <ContextTagPicker value={tags} options={["Madhyamaka", "Theravāda", "Vinaya, volume 1"]} onChange={setTags} allowCustom />;
}

describe("context and language selection", () => {
  it("uses selectable pills without checkbox lists and supports clearing a selected context", async () => {
    const user = userEvent.setup();
    render(<TagForm />);
    await user.click(screen.getByRole("button", { name: "Context" }));
    const pills = screen.getByRole("group", { name: "Select context tags" });
    expect(within(pills).queryByRole("checkbox")).not.toBeInTheDocument();
    await user.click(within(pills).getByRole("button", { name: "Madhyamaka" }));
    expect(within(pills).getByRole("button", { name: "Madhyamaka" })).toHaveAttribute("aria-pressed", "true");
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("group", { name: "Select context tags" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Context" })).toHaveFocus();
    await user.click(screen.getByRole("button", { name: "Remove Madhyamaka" }));
    expect(screen.queryByLabelText("Selected context tags")).not.toBeInTheDocument();
  });
  it("searches existing tags and adds a specific topic without switching categories", async () => {
    const user = userEvent.setup();
    render(<TagForm />);
    await user.click(screen.getByRole("button", { name: "Context" }));
    await user.type(screen.getByRole("searchbox", { name: "Search context tags" }), "Heart Sutra");
    expect(screen.queryByRole("button", { name: "Theravāda" })).not.toBeInTheDocument();
    await user.keyboard("{Enter}");
    expect(screen.getByRole("button", { name: "Remove Heart Sutra" })).toBeInTheDocument();
  });
  it("supports a single-language Q&A scope and clears same-as-input when the input is cleared", async () => {
    function LanguageForm() {
      const [value, onChange] = useState<ScopeSelection>({ input_language: "", output_language: "", tags: [] });
      return <><ScopeFilters value={value} onChange={onChange} options={{ tasks: [], languages: [{ code: "en", label: "English" }, { code: "bo", label: "Tibetan" }], tags: [], methods: [] }} /><output aria-label="Resolved scope">{JSON.stringify(scopeApiFilters(value))}</output></>;
    }
    const user = userEvent.setup();
    render(<LanguageForm />);
    await user.selectOptions(screen.getByRole("combobox", { name: "Input language" }), "en");
    await user.selectOptions(screen.getByRole("combobox", { name: "Output language" }), "same");
    expect(screen.getByLabelText("Resolved scope")).toHaveTextContent('"input_language":"en","output_language":"en"');
    await user.selectOptions(screen.getByRole("combobox", { name: "Input language" }), "");
    expect(screen.getByRole("combobox", { name: "Output language" })).toHaveValue("");
  });
  it("round trips punctuation in tags and preserves other filter choices", () => {
    const selection = { input_language: "bo", output_language: "same", tags: ["Vinaya, volume 1", "Madhyamaka"] };
    const params = applyScopeToParams(new URLSearchParams("method=ai&q=translate"), selection);
    expect(params.get("method")).toBe("ai");
    expect(params.get("q")).toBe("translate");
    expect(scopeFromParams(params)).toEqual(selection);
  });
});

it("lets users choose all three methods with consistent human/AI terminology", async () => {
  function Methods() {
    const [method, setMethod] = useState<EvaluationMethod>("human");
    return <MethodTabs value={method} onChange={setMethod} />;
  }
  const user = userEvent.setup();
  render(<Methods />);
  expect(screen.queryByRole("button", { name: "All" })).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Human grading" })).toHaveAttribute("aria-pressed", "true");
  await user.click(screen.getByRole("button", { name: "AI grading" }));
  expect(screen.getByRole("button", { name: "AI grading" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "Human grading" })).toHaveAttribute("aria-pressed", "false");
  await user.click(screen.getByRole("button", { name: "Rule-based grading" }));
  expect(screen.getByRole("button", { name: "Rule-based grading" })).toHaveAttribute("aria-pressed", "true");
});

it("adds an optional All choice without losing the concrete voting and scoring methods", async () => {
  function Methods() {
    const [method, setMethod] = useState<EvaluationMethod | "all">("all");
    return <MethodTabs includeAll value={method} onChange={setMethod} />;
  }
  const user = userEvent.setup();
  render(<Methods />);
  expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["All", "Human grading", "AI grading", "Rule-based grading"]);
  await user.click(screen.getByRole("button", { name: "AI grading" }));
  expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "false");
  expect(screen.getByRole("button", { name: "AI grading" })).toHaveAttribute("aria-pressed", "true");
  await user.click(screen.getByRole("button", { name: "All" }));
  expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
  expect(screen.getByRole("button", { name: "AI grading" })).toHaveAttribute("aria-pressed", "false");
});

it("escapes untrusted names when exporting leaderboard CSV", () => {
  expect(csvCell('=HYPERLINK("https://outside.test")')).toBe('"\'=HYPERLINK(""https://outside.test"")"');
  expect(csvCell(-2.5)).toBe('"-2.5"');
});
