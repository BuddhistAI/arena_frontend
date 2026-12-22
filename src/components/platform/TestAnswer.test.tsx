import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { platformApi } from "../../api/platform";
import { evaluationFixture, leaderboardFixture } from "../../test/platformFixtures";
import type { Evaluation, PlatformLeaderboard } from "../../types/platform";
import { LanguagePicker } from "./LanguagePicker";
import { TestAnswer, TestFacts } from "./TestAnswer";

vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: false, isLoading: false, currentUser: null }) }));
const onLatest = vi.fn();
const onQuestions = vi.fn();
beforeEach(() => { vi.spyOn(platformApi, "samples").mockResolvedValue({ items: [] } as never); });

function show(evaluation: Partial<Evaluation>, leaderboard: Partial<PlatformLeaderboard>, runId: string | null = null) {
  cleanup();
  const test = { ...evaluationFixture, ...evaluation };
  const results = { ...leaderboardFixture, ...leaderboard };
  render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter>
    <TestFacts evaluation={test} leaderboard={results} />
    <TestAnswer evaluation={test} leaderboard={results} runId={runId} onLatest={onLatest} onQuestions={onQuestions} />
  </MemoryRouter></QueryClientProvider>);
}
const rows = (...scores: number[]) => scores.map((score, index) => ({ ...leaderboardFixture.rows[index % 3], name: `AI ${index + 1}`, model_id: `ai/${index}`, configuration_id: undefined, skill_name: null, rank: index + 1, score }));
const chart = () => screen.queryByRole("list", { name: /^Ranking: / });

describe("the top of the page of a test", () => {
  it("names the best AI, how far it is ahead, the Best value and what the number does not say", () => {
    show({}, {});
    expect(screen.getByRole("heading", { name: "Which AI did best?" })).toBeVisible();
    expect(screen.getByText(/^\d+ wins in 100 comparisons \(estimate\) · \d+ more wins in 100 than number 2 \(this can be chance\) · compared 40 times · \$/)).toBeVisible();
    expect(screen.getByText("Shows which answers were preferred, not how many are correct.")).toBeVisible();
    expect(screen.getByText(/^\d+ fewer wins in 100 than number 1 .* for one answer$/)).toBeVisible();
    // The text on the number stands once, open.
    expect(screen.getByText(/^A grader \(a person or an AI\)/)).toBeVisible();
    expect(screen.queryByRole("button", { name: /^More about/ })).not.toBeInTheDocument();
  });

  it("names all that share the first place, and none before a vote has enough grades", () => {
    show({ best_value: null }, { rows: rows(1200, 1200, 1200, 1200, 1000) });
    expect(screen.getByText(/They have the same result\.$/)).toBeVisible();
    expect(screen.getByText("and 1 more")).toBeVisible();
    expect(screen.getAllByText("AI 3")).toHaveLength(2);
    expect(screen.getAllByText("AI 4")).toHaveLength(1);
    show({ top_performing: null, best_value: null }, { result_summary: { ...evaluationFixture.result_summary!, status: "in_progress", least_votes: 3, minimum_votes_per_model: 10 } });
    expect(screen.getByText("No best AI yet: some AIs have too few votes.")).toBeVisible();
    expect(screen.queryByText(/wins in 100 comparisons \(estimate\) ·/)).not.toBeInTheDocument();
    expect(chart()).toBeVisible();
  });

  it("compares nothing with one AI", () => {
    show({ best_value: null }, { rows: rows(1200) });
    expect(screen.getByText(/^Only one AI took this test\./)).toBeVisible();
    expect(screen.queryByText(/1,?200/)).not.toBeInTheDocument();
    expect(chart()).not.toBeInTheDocument();
  });

  it("takes who graded, the date and the numbers from the open results, and says when they are an older run", async () => {
    show({ methods: ["human", "ai"], ranking_preview: { method: "ai", run_id: "new", metric_label: "Elo rating", higher_is_better: true, rows: [] } },
      { method: "ai", run_id: "old", reference_mode: "reference", result_summary: { ...evaluationFixture.result_summary!, method: "ai", status: "completed", case_count: 12, evaluated_at: "2026-10-02T00:00:00Z" } }, "old");
    expect(screen.getByText(/^12 passages to translate .* An AI graded the answers\. The AI that graded had reference translations to compare with\.$/)).toBeVisible();
    expect(screen.getByText("Oct 2, 2026 · 3 AIs compared")).toBeVisible();
    expect(screen.queryByText("Best value")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("button", { name: "Show latest results" }));
    expect(onLatest).toHaveBeenCalled();
  });

  it("shows an example only when there is a public question, and leads other work to its items", async () => {
    vi.mocked(platformApi.samples).mockResolvedValue({ items: [{ id: "1", input: "What is the view of the Middle Way?" }] } as never);
    show({ task: "question_answer" }, {});
    expect(await screen.findByText("What is the view of the Middle Way?")).toBeVisible();
    vi.mocked(platformApi.samples).mockRejectedValue(new Error("down"));
    show({ task: "question_answer" }, {});
    await waitFor(() => expect(platformApi.samples).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("Example question")).not.toBeInTheDocument();
    show({ task: "ocr" }, {});
    await userEvent.click(screen.getByRole("button", { name: "See the pages of this test" }));
    expect(onQuestions).toHaveBeenCalled();
  });
});

describe("the language in the title", () => {
  const languages = [["en", "English"], ["fr", "French"], ["bo", "Tibetan"], ["zh", "Chinese"]].map(([code, label]) => ({ code, label }));
  const options = () => screen.getAllByRole("option").map((option) => option.textContent);
  const onChange = vi.fn();
  const picker = (counts?: { tests: Map<string, number>; unstated: number }) => {
    cleanup();
    render(<LanguagePicker id="p" value="en" label={(name) => `${name}. Change the language`} languages={languages} counts={counts} onChange={onChange} />);
    return userEvent.click(screen.getByRole("button", { name: "English. Change the language" }));
  };

  it("puts the languages with results first, and finds one by its name or code", async () => {
    await picker({ tests: new Map([["bo", 3], ["en", 1]]), unstated: 2 });
    expect(options()).toEqual(["All languages", "Tibetan3 tests", "English1 test", "French", "Chinese"]);
    expect(screen.getByRole("group", { name: "No results marked" })).toHaveTextContent("2 tests do not state their language.");
    await userEvent.type(screen.getByRole("combobox"), "FR");
    expect(options()).toEqual(["French"]);
    await userEvent.type(screen.getByRole("combobox"), "x");
    expect(screen.getByText("No language found.")).toBeVisible();
  });

  it("works with the keyboard, and gives the focus back to the title", async () => {
    await picker({ tests: new Map([["bo", 3], ["en", 1]]), unstated: 0 });
    // It starts at the language in use.
    await userEvent.keyboard("{ArrowUp}{Enter}");
    expect(onChange).toHaveBeenLastCalledWith("bo");
    expect(screen.getByRole("button")).toHaveFocus();
    await userEvent.keyboard("{Enter}");
    expect(screen.getByRole("listbox")).toBeVisible();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("listbox")).not.toBeInTheDocument();
    expect(screen.getByRole("button")).toHaveFocus();
  });

  it("has no groups and no numbers when not all tests are known", async () => {
    await picker();
    expect(options()).toEqual(["All languages", "English", "French", "Tibetan", "Chinese"]);
    expect(screen.queryByRole("group")).not.toBeInTheDocument();
  });
});
