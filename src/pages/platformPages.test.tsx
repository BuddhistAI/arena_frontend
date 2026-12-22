import i18n from "../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router-dom";
import { act, cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import FindAI from "./FindAI";
import EvaluateAI from "./EvaluateAI";
import PlatformLeaderboards from "./PlatformLeaderboards";
import { compareEvaluationResults, platformLanguageName } from "../components/platform/platformUtils";
import { platformApi } from "../api/platform";
import { apiUrl, challengeApi } from "../api/challenge";
import type { Challenge } from "../types/challenge";
import type { Evaluation, EvaluationFilters } from "../types/platform";
import {
  blindAiEvaluationFixture,
  completedAiResultFixture,
  completedFirstEvaluationsFixture,
  ongoingHumanEvaluationFixture,
  ongoingHumanResultFixture,
  evaluationFixture,
  leaderboardFixture,
  optionsFixture,
  overviewEvaluationsFixture,
  overviewLeaderboardsFixture,
  referenceAiEvaluationFixture,
  unrankedHumanEvaluationFixture,
} from "../test/platformFixtures";

const auth = vi.hoisted(() => ({ isAuthenticated: false, isLoading: false, currentUser: null as { id: string } | null, getToken: vi.fn().mockResolvedValue(null), login: vi.fn(), logout: vi.fn(), error: null }));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => auth }));

function Location() { return <output data-testid="location">{useLocation().search}</output>; }
function page(children: ReactNode, route: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}>{children}<Location /></MemoryRouter></QueryClientProvider>);
}

beforeEach(() => {
  window.localStorage.clear();
  auth.isAuthenticated = false;
  auth.isLoading = false;
  auth.currentUser = null;
  auth.getToken.mockResolvedValue(null);
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network call in test")));
  vi.spyOn(platformApi, "options").mockResolvedValue(optionsFixture);
  vi.spyOn(platformApi, "evaluations").mockResolvedValue({ items: [evaluationFixture], total: 1 });
  vi.spyOn(platformApi, "discovery").mockResolvedValue({ items: [evaluationFixture], total: 1 });
  vi.spyOn(platformApi, "evaluation").mockResolvedValue(evaluationFixture);
  vi.spyOn(platformApi, "leaderboard").mockResolvedValue(leaderboardFixture);
});

function isRanked(item: Evaluation, filters: EvaluationFilters) {
  return Boolean(item.can_view_results && item.top_performing &&
    (!filters.method || item.top_performing.method === filters.method));
}

/** Filters, sorts and pages the way the server does. */
function overviewCatalog(items: Evaluation[], filters: EvaluationFilters = {}) {
  const matches = items.filter((item) =>
    (!filters.task || [filters.task].flat().includes(item.task)) &&
    (!filters.input_language || item.input_language === filters.input_language) &&
    (!filters.output_language || item.output_language === filters.output_language) &&
    (!filters.tags?.length || filters.tags.every((tag) => item.tags.includes(tag))) &&
    (!filters.method || item.methods.includes(filters.method)) &&
    (!filters.ranked_only || isRanked(item, filters)) &&
    (!filters.unranked_only || !isRanked(item, filters)),
  ).sort(compareEvaluationResults);
  const offset = filters.offset ?? 0;
  return { items: matches.slice(offset, offset + (filters.limit ?? 50)), total: matches.length };
}

function mockOverview(items = overviewEvaluationsFixture) {
  vi.mocked(platformApi.evaluations).mockImplementation(async (filters) => overviewCatalog(items, filters));
  vi.mocked(platformApi.evaluation).mockImplementation(async (id) => {
    const evaluation = items.find((item) => item.id === id);
    if (!evaluation) throw new Error("Evaluation not present in synthetic catalog");
    return evaluation;
  });
  vi.mocked(platformApi.leaderboard).mockImplementation(async (id, method, _signal, _signedIn, runId) => {
    const board = overviewLeaderboardsFixture[id];
    if (!board || board.method !== method) throw new Error("Unexpected synthetic leaderboard request");
    return runId && method === "ai" ? { ...board, run_id: runId } : board;
  });
}

/** The language in the title of Best AI for your work. */
const languageButton = (key: "language" | "from" = "language") => document.getElementById(`find-${key}`);
async function pick(user: ReturnType<typeof userEvent.setup>, code: string, key?: "language" | "from") {
  await user.click(languageButton(key)!);
  await user.click(within(screen.getByRole("listbox")).getByRole("option", { name: new RegExp(`^${code ? platformLanguageName(code) : i18n.t("site.find.picker.all")}`) }));
}

describe("Best AI for your work", () => {
  beforeEach(() => {
    vi.spyOn(platformApi, "discoveryTasks").mockResolvedValue({ items: [
      { task: "translation", count: 2 }, { task: "toc_extraction", count: 1 },
    ] });
  });

  /** The box of an empty state, found by its heading. */
  const emptyBox = async (name: RegExp) => within((await screen.findByRole("heading", { name })).closest("section")!);

  it("shows each evaluation as a small card whose whole surface opens the same run's results", async () => {
    const study = { ...blindAiEvaluationFixture, task: "proofreading", best_value: null,
      ranking_preview: { ...blindAiEvaluationFixture.ranking_preview!, method: "ai" as const, metric_label: "Elo rating", higher_is_better: true, run_id: "frozen",
        rows: leaderboardFixture.rows.map(row => ({...row, model_id: "shared"})) } };
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [study], total: 1 });
    page(<FindAI />, "/find");
    const card = within(await screen.findByRole("article", { name: study.name }));
    const link = card.getByRole("link", { name: study.name });
    expect(link).toHaveAttribute("href", expect.stringContaining("/evaluations?evaluation="));
    expect(link).toHaveAttribute("href", expect.stringContaining("run_id=frozen"));
    expect(card.getByText(study.top_performing!.name)).toBeVisible();
    // Who judged, when, how much was tested and how many AIs, in one line.
    expect(card.getByText(/^Graded by an AI · .+ · 50 items · Best 3 of 15 AIs$/)).toBeVisible();
    // The full table, tabs and examples live on the results page.
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
    expect(card.queryAllByRole("button")).toHaveLength(0);
    // The numbers depend on all the AIs of the same run.
    expect(await card.findByText("60")).toBeVisible();
    expect(platformApi.leaderboard).toHaveBeenCalledExactlyOnceWith(study.id, "ai", expect.any(AbortSignal), false, "frozen");
  });

  it("says who judged people's votes: invited graders or anyone", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [
      evaluationFixture, { ...evaluationFixture, id: "team-study", name: "Team study", participant_access: "team" as const },
    ], total: 2 });
    page(<FindAI />, "/find");
    const open = within(await screen.findByRole("article", { name: evaluationFixture.name }));
    expect(open.getByText(/^Graded by everyone · /)).toBeVisible();
    const team = within(screen.getByRole("article", { name: "Team study" }));
    expect(team.getByText(/^Graded by invited people · /)).toBeVisible();
  });

  it("offers ways forward, scoped to the task and languages, when a task has no test", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [], total: 0 });
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [], total: 0 });
    page(<FindAI />, "/find?task=proofreading&input_language=bo&output_language=bo");
    const box = await emptyBox(/^No test yet for Proofreading/);
    expect(box.getByRole("link", { name: "See what works" })).toHaveAttribute("href", "/what-works?task=proofreading");
    // One box leads on; the box at the end of the page would say the same again.
    expect(screen.queryByRole("region", { name: "Your work is not here yet?" })).not.toBeInTheDocument();
    expect(box.getByRole("link", { name: "Get help with a test" })).toHaveAttribute("href", "/evaluations/help");
    const create = new URL(box.getByRole("link", { name: "Start a test" }).getAttribute("href")!, "https://example.org");
    expect(create.pathname).toBe("/evaluations/new");
    expect(screen.queryByText("Test model Alpha")).not.toBeInTheDocument();
  });

  it("says when evaluations for the task are still collecting results, and offers to grade them", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [], total: 0 });
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [{ ...unrankedHumanEvaluationFixture, status: "published" as const, participant_access: "public" as const }], total: 1 });
    page(<FindAI />, "/find?task=question_answer");
    const box = await emptyBox(/^1 test for Buddhist Knowledge is still collecting results/);
    expect(box.getByRole("link", { name: "Grade answers for these tests" })).toHaveAttribute("href", "/evaluate?task=question_answer&input_language=&output_language=");
    expect(platformApi.evaluations).toHaveBeenCalledWith(expect.objectContaining({ unranked_only: true, task: ["question_answer"] }), expect.any(AbortSignal), false);
  });

  it("does not invent a recommendation when the filters leave no evidence, and offers to clear them", async () => {
    vi.mocked(platformApi.evaluations).mockImplementation(async (filters) =>
      filters?.method ? { items: [], total: 0 } : { items: [evaluationFixture], total: 1 });
    vi.mocked(platformApi.discovery).mockImplementation(async (filters) =>
      filters?.method ? { items: [], total: 0 } : { items: [evaluationFixture], total: 1 });
    const user = userEvent.setup();
    page(<FindAI />, "/find?task=translation&method=ai");
    const box = await emptyBox(/^No result with these filters for Buddhist Translation/);
    expect(screen.queryByText("Test model Alpha")).not.toBeInTheDocument();
    await user.click(box.getByRole("button", { name: "Clear filters" }));
    expect((await screen.findAllByText("Test model Alpha"))[0]).toBeVisible();
    expect(screen.getByTestId("location")).toHaveTextContent("task=translation");
    expect(screen.getByTestId("location")).not.toHaveTextContent("method=");
  });

  it("shows the most efficient AI and its cost only when the costs are confirmed", async () => {
    page(<FindAI />, "/find?task=translation");
    const panel = within(await screen.findByRole("article", { name: evaluationFixture.name }));
    // The number stands at its bar; a pick has what sets it apart and its votes.
    expect(await panel.findByText(/^\d+ wins in 100 comparisons, \d+ more than number 2 · \$0\.0\d+ for one answer$/)).toBeVisible();
    // One label for each pick, and one at the bar of the Most efficient.
    expect(panel.getAllByText(/^(Best performance|Most efficient)$/).map((label) => label.textContent)).toEqual(["Best performance", "Most efficient", "Most efficient"]);
    expect(panel.getByText(/^\d+ fewer wins in 100 than number 1 · \$0\.0\d+ for one answer$/)).toBeVisible();
    expect(panel.getByText(/^Most efficient is the cheapest of the AIs close to the top\./)).not.toBeVisible();
    await userEvent.click(panel.getByRole("button", { name: "More about: Most efficient" }));
    expect(panel.getByText(/^Most efficient is the cheapest of the AIs close to the top\./)).toBeVisible();
    cleanup();
    // A small ranking has its Most efficient too.
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{ ...evaluationFixture, task: "proofreading" }], total: 1 });
    page(<FindAI />, "/find");
    const card = within(await screen.findByRole("article", { name: evaluationFixture.name }));
    expect(await card.findByText("Most efficient")).toBeVisible();
    // In the ranking, and as the pick.
    expect(card.getAllByText("Test model Beta")).toHaveLength(2);
    expect(card.getByText(/for one answer$/)).toBeVisible();
    cleanup();

    const note = "Average response costs and Most efficient are unavailable until billing for the run that generated these answers is confirmed complete.";
    vi.mocked(platformApi.leaderboard).mockResolvedValue({ ...leaderboardFixture, method: "ai", cost_note: note, candidate_cost_complete: false });
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{ ...evaluationFixture, cost_note: note,
      top_performing: { ...evaluationFixture.top_performing!, method: "ai" },
      best_value: { ...evaluationFixture.best_value!, method: "ai" } }], total: 1 });
    page(<FindAI />, "/find?task=translation");
    const pending = within(await screen.findByRole("article", { name: evaluationFixture.name }));
    expect(await pending.findByText("Test model Beta")).toBeVisible();
    expect(pending.queryByText(/\$/)).not.toBeInTheDocument();
    // Never an AI from costs that are not confirmed.
    expect(pending.getByText("Most efficient").parentElement!.parentElement).toHaveTextContent(/To be decidedCosts not confirmed yet$/);
    cleanup();
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{ ...evaluationFixture, task: "proofreading", cost_note: note }], total: 1 });
    page(<FindAI />, "/find");
    const small = within(await screen.findByRole("article", { name: evaluationFixture.name }));
    expect(small.queryByText(/Most efficient|\$/)).not.toBeInTheDocument();
  });

  it("still opens old links that asked for the Most efficient first", async () => {
    const user = userEvent.setup();
    page(<FindAI />, "/find?prefer=value");
    expect(await screen.findByRole("article", { name: "Buddhist Translation" })).toBeVisible();
    expect(screen.queryByRole("button", { name: "Most efficient" })).not.toBeInTheDocument();
    await user.click(within(screen.getByRole("navigation", { name: "What do you need AI to do?" })).getByRole("link", { name: "Buddhist Translation" }));
    expect(screen.getByTestId("location")).toHaveTextContent(/^\?task=translation$/);
  });

  it("shows the best model and its skill for the exact selected context", async () => {
    page(<FindAI />, "/find?task=translation&input_language=bo&output_language=en&tag=Madhyamaka");
    const panel = within(await screen.findByRole("article", { name: evaluationFixture.name }));
    expect(panel.getAllByText("With the skill Test translation skill")[0]).toBeVisible();
    expect(await panel.findByText(/ more than number 2/)).toBeVisible();
    expect(screen.getByRole("heading", { level: 2, name: /^Buddhist Translation from Tibetan/ })).toBeVisible();
    expect(screen.getByRole("region", { name: "Translation from Tibetan into English" })).toBeVisible();
    // Context filters the list; a language only decides what comes first.
    expect(platformApi.discovery).toHaveBeenCalledWith(expect.objectContaining({ tags: ["Madhyamaka"], input_language: undefined }), expect.any(AbortSignal), false);
  });

  it.each(["human", "ai"] as const)(
    "shows in how many comparisons the %s pick was, never as votes it won, and flags a single one", async (method) => {
      vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{
        ...evaluationFixture, top_performing: { ...evaluationFixture.top_performing!, method, sample_count: 1 },
      }], total: 1 });
      vi.mocked(platformApi.leaderboard).mockResolvedValue({ ...leaderboardFixture, method,
        rows: leaderboardFixture.rows.map((row, index) => (index ? row : { ...row, sample_count: 1 })) });
      page(<FindAI />, "/find?task=translation");
      expect(await screen.findByText(/ more than number 2/)).toBeInTheDocument();
      expect(screen.getAllByText(/^1 comparison$/)[0]).toBeInTheDocument();
      expect(screen.getByText(/^Early result/)).toBeInTheDocument();
      expect(screen.queryByText(/1 vote/)).not.toBeInTheDocument();
    });

  it("does not infer a pick's missing vote count from the evaluation's battle count", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{
      ...evaluationFixture, best_value: null, top_performing: { ...evaluationFixture.top_performing!, sample_count: null },
    }], total: 1 });
    vi.mocked(platformApi.leaderboard).mockResolvedValue({ ...leaderboardFixture,
      rows: leaderboardFixture.rows.map((row, index) => (index ? row : { ...row, sample_count: null })) });
    page(<FindAI />, "/find?task=translation");
    expect(await screen.findByText(/ more than number 2/)).toBeInTheDocument();
    expect(screen.queryByText(/\d+ grades?$/)).not.toBeInTheDocument();
    expect(screen.queryByText(/^Early result/)).not.toBeInTheDocument();
  });

  it("shows what is right in place of an error rate, and does not call scored examples votes", async () => {
    const metric_label = "Character Error Rate (CER)";
    const evaluation = { ...evaluationFixture, task: "ocr", input_language: "", output_language: "", methods: ["script" as const],
      top_performing: { ...evaluationFixture.top_performing!, method: "script" as const, sample_count: 1, score: 0.229, metric_label, avg_cost_usd: null } };
    const board = (scores: number[]) => ({ ...leaderboardFixture, method: "script" as const, metric_label, higher_is_better: false,
      rows: scores.map((score, index) => ({ ...leaderboardFixture.rows[index], score, avg_cost_usd: null })) });
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [evaluation], total: 1 });
    vi.mocked(platformApi.leaderboard).mockResolvedValue(board([0.229, 0.31, 0.7]));
    page(<FindAI />, "/find?task=ocr&task=transcription&input_language=");
    let panel = within(await screen.findByRole("article", { name: evaluationFixture.name }));
    const bars = () => within(panel.getByRole("list", { name: `Ranking: ${evaluationFixture.name}` }));
    expect(await bars().findByText("30.0")).toBeVisible();
    expect(bars().getByText("77.1")).toBeVisible();
    expect(panel.getByText("77.1 characters right, out of 100, 8.1 more than number 2")).toBeVisible();
    // How the number is made is behind (i).
    expect(panel.getByText(/^This is 100 minus the mistakes per 100 characters\./)).not.toBeVisible();
    await userEvent.click(panel.getByRole("button", { name: "More about: Best performance" }));
    expect(panel.getByText(/^This is 100 minus the mistakes per 100 characters\./)).toBeVisible();
    expect(panel.getByText("No cost data for this kind of test")).toBeVisible();
    expect(panel.getByText(/Scanned pages? to turn into text\. Language not stated\. Topics: Madhyamaka · Graded by a computer program$/i)).toBeVisible();
    expect(screen.getByRole("link", { name: "Send your AI's answers" })).toHaveAttribute("href", "/evaluate?method=script");
    expect(panel.queryByText(/votes?|comparison/)).not.toBeInTheDocument();
    expect(panel.queryByText(/^Early result/)).not.toBeInTheDocument();
    cleanup();
    // More than 100 mistakes in 100 characters: less than nothing is right, so it shows the mistakes.
    vi.mocked(platformApi.leaderboard).mockResolvedValue(board([0.229, 0.31, 1.2]));
    page(<FindAI />, "/find?task=ocr&task=transcription&input_language=");
    panel = within(await screen.findByRole("article", { name: evaluationFixture.name }));
    expect(await bars().findByText("120.0")).toBeVisible();
    expect(panel.getByText("Mistakes per 100 characters.")).toBeVisible();
    expect(panel.getByText("22.9 · Mistakes per 100 characters, 8.1 ahead of number 2")).toBeVisible();
  });

  it("leads a task with the test that compares the most AIs, and draws all of them as bars", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [ongoingHumanEvaluationFixture, blindAiEvaluationFixture], total: 2 });
    vi.mocked(platformApi.leaderboard).mockImplementation(async (id) => overviewLeaderboardsFixture[id]);
    page(<FindAI />, "/find?task=question_answer");
    const panel = within(await screen.findByRole("article", { name: blindAiEvaluationFixture.name }));
    const bars = within(panel.getByRole("list", { name: `Ranking: ${blindAiEvaluationFixture.name}` }));
    await waitFor(() => expect(bars.getAllByRole("listitem")).toHaveLength(15));
    expect(bars.getAllByRole("listitem")[0]).toHaveTextContent("Test model Alpha");
    expect(panel.getByText(/Thin line: how far a number can move by chance$/)).toBeVisible();
    expect(panel.queryByText(/not at zero/)).not.toBeInTheDocument();
    expect(panel.queryByText(/^Best \d+ of/)).not.toBeInTheDocument();
    expect(panel.getByRole("link", { name: "See the full results" })).toHaveAttribute("href", expect.stringContaining(`evaluation=${blindAiEvaluationFixture.id}`));
    // The other test of the task follows as a small ranking.
    expect(within(screen.getByRole("article", { name: ongoingHumanEvaluationFixture.name })).queryByRole("link", { name: "See the full results" })).not.toBeInTheDocument();
    expect(platformApi.leaderboard).toHaveBeenCalledTimes(2);
  });

  it("keeps the best AI when the whole ranking cannot be loaded, and offers to try again", async () => {
    vi.mocked(platformApi.leaderboard).mockRejectedValue(new Error("down"));
    const rows = leaderboardFixture.rows;
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{ ...evaluationFixture,
      ranking_preview: { method: "human", metric_label: "Elo rating", higher_is_better: true, rows },
      result_summary: { ...evaluationFixture.result_summary!, method: "human", entry_count: 8 } }], total: 1 });
    page(<FindAI />, "/find?task=translation");
    const panel = within(await screen.findByRole("article", { name: evaluationFixture.name }));
    const again = await panel.findByRole("button", { name: "Try again" });
    // What an Elo rating means depends on all the AIs: no bars without them.
    expect(panel.queryByRole("list", { name: /^Ranking/ })).not.toBeInTheDocument();
    expect(panel.getByText(rows[0].name)).toBeVisible();
    vi.mocked(platformApi.leaderboard).mockResolvedValue(leaderboardFixture);
    await userEvent.click(again);
    expect(within(await panel.findByRole("list", { name: `Ranking: ${evaluationFixture.name}` })).getAllByRole("listitem")).toHaveLength(3);
  });

  it("takes the best AI from the whole ranking when that is newer than the list, and then shows no Most efficient", async () => {
    const [alpha, beta, gamma] = leaderboardFixture.rows;
    vi.mocked(platformApi.leaderboard).mockResolvedValue({ ...leaderboardFixture, rows: [{ ...beta, rank: 1, score: 1300 }, { ...alpha, rank: 2, score: 1290 }, gamma] });
    page(<FindAI />, "/find?task=translation");
    const panel = within(await screen.findByRole("article", { name: evaluationFixture.name }));
    expect(await panel.findByText(/, 2 more than number 2/)).toBeVisible();
    expect(panel.getByText("Best performance").parentElement!.parentElement).toHaveTextContent("Test model Beta");
    expect(panel.getByText("Most efficient").parentElement!.parentElement).toHaveTextContent(/To be decided$/);
  });

  it("makes one ranking of the tests in one language and with one scale, and shows each of them below", async () => {
    const one = { ...evaluationFixture, id: "one", name: "Test one", tags: ["Tibetan Buddhism", "Madhyamaka"] };
    const two = { ...evaluationFixture, id: "two", name: "Test two", tags: ["Theravāda"] };
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [one, two, { ...one, id: "other", name: "Test from Pali", input_language: "pi" }], total: 3 });
    const [alpha, beta, gamma] = leaderboardFixture.rows;
    vi.mocked(platformApi.leaderboard).mockImplementation(async (id) => ({ ...leaderboardFixture, evaluation_id: id,
      rows: id === "two" ? [{ ...beta, rank: 1, score: 1400 }, { ...alpha, rank: 2, score: 1000 }] : [alpha, beta, gamma] }));
    page(<FindAI />, "/find?task=translation");
    const panel = within(await screen.findByRole("article", { name: "Buddhist Translation" }));
    const bars = within(await panel.findByRole("list", { name: "Ranking: Buddhist Translation" }));
    // Only the AIs that took both, by their average: 50 and 50 with a small lead in one test, 91 to 9 in the other.
    await waitFor(() => expect(bars.getAllByRole("listitem").map((bar) => bar.textContent)).toEqual([expect.stringMatching(/Beta.*69/), expect.stringMatching(/Alpha.*31/)]));
    // Who graded, and each test with its date and its results.
    expect(panel.getByText("The average of 2 tests:")).not.toBeVisible();
    await userEvent.click(panel.getByRole("button", { name: "More about: Best performance" }));
    expect(panel.getByText("The average of 2 tests:")).toBeVisible();
    expect(panel.getAllByRole("link", { name: /^Test / }).map((link) => link.getAttribute("href"))).toEqual(["/evaluations?evaluation=one&method=human", "/evaluations?evaluation=two&method=human"]);
    expect(panel.getByText("Each tradition counts the same. Only AIs that took all these tests are ranked: 2. Their wins are calculated again among these AIs, so they can differ from the numbers in each test.")).toBeVisible();
    expect(panel.getByText("Tibetan Buddhism · Theravāda · Madhyamaka · Tibetan → English · Graded by everyone")).toBeVisible();
    expect(panel.queryByText(/\$.* for one answer$/)).not.toBeInTheDocument();
    expect(panel.getByText("See each test below")).toBeVisible();
    for (const name of ["Test one", "Test two"])
      expect(within(screen.getByRole("article", { name })).getByText("Counts in the score for Buddhist Translation")).toBeVisible();
    expect(within(screen.getByRole("article", { name: "Test from Pali" })).queryByText(/^Counts in/)).not.toBeInTheDocument();
  });

  it("names no most efficient AI and no cost when the full ranking says that costs are not confirmed", async () => {
    vi.mocked(platformApi.leaderboard).mockResolvedValue({ ...leaderboardFixture, candidate_cost_complete: false });
    page(<FindAI />, "/find?task=translation");
    expect(await screen.findByText("Costs not confirmed yet")).toBeVisible();
    expect(within(screen.getByRole("article")).queryByText(/\$.* for one answer$/)).not.toBeInTheDocument();
  });

  it("says when a ranking can still change, and which skill an AI worked with", async () => {
    const rows = leaderboardFixture.rows.map((row, index) => ({ ...row, model_id: "shared", name: "Same model", skill_name: index ? null : "Sutra skill" }));
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{ ...evaluationFixture, best_value: null,
      ranking_preview: { method: "human", metric_label: "Elo rating", higher_is_better: true, rows },
      result_summary: { method: "human", status: "in_progress", evaluated_at: null, date_kind: null, has_results: true, entry_count: 3, case_count: 50, comparison_count: null, completed_count: null, total_count: null } }], total: 1 });
    vi.mocked(platformApi.leaderboard).mockResolvedValue({ ...leaderboardFixture, rows });
    page(<FindAI />, "/find?task=translation");
    const card = within(await screen.findByRole("article", { name: evaluationFixture.name }));
    expect(card.getByText("Open for grading")).toBeVisible();
    // Once at the pick, and once at its bar.
    await waitFor(() => expect(card.getAllByText("With the skill Sutra skill")).toHaveLength(2));
  });

  it("makes no average of the tests under Other", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: ["Letters", "Chat"].map((name) => ({ ...evaluationFixture, id: name, name, task: "other" })), total: 2 });
    page(<FindAI />, "/find?task=other");
    expect(await screen.findByRole("article", { name: "Letters" })).toBeVisible();
    expect(screen.queryByText("About this score")).not.toBeInTheDocument();
    expect(screen.queryByText(/^Counts in/)).not.toBeInTheDocument();
  });

  it("says why a test graded without the correct answers does not lead", async () => {
    const graded = (id: string, name: string, reference_mode: "blind" | "reference") => ({ ...evaluationFixture, id, name, reference_mode, top_performing: { ...evaluationFixture.top_performing!, method: "ai" as const } });
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [graded("one", "Without answers", "blind"), graded("two", "With answers", "reference")], total: 2 });
    page(<FindAI />, "/find?task=translation");
    expect(await screen.findByRole("article", { name: "With answers" })).toBeVisible();
    expect(within(screen.getByRole("article", { name: "Without answers" })).getByText("Not in the ranking for Buddhist Translation: the AI that graded did not have the correct answers.")).toBeVisible();
    cleanup();
    // Under a ranking in another language, that is not the reason.
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [graded("one", "Without answers", "blind"), graded("two", "With answers", "reference"), { ...evaluationFixture, id: "bo", name: "Into Tibetan", output_language: "bo" }], total: 3 });
    page(<FindAI />, "/find?task=translation&output_language=bo");
    expect(await screen.findByRole("article", { name: "Into Tibetan" })).toBeVisible();
    expect(screen.getByRole("article", { name: "Without answers" })).toBeVisible();
    expect(screen.queryByText(/^Not in the ranking/)).not.toBeInTheDocument();
  });

  describe("Overview", () => {
    const column = async (name: string) => within(await screen.findByRole("article", { name }));
    const ocr = { ...evaluationFixture, id: "ocr", name: "Pages", task: "ocr", input_language: "bo", output_language: "bo" };

    it("puts the best three AIs of each kind of work side by side, with the numbers of the full ranking", async () => {
      vi.mocked(platformApi.discovery).mockResolvedValue({ items: [evaluationFixture, ocr], total: 2 });
      vi.mocked(platformApi.leaderboard).mockImplementation(async (id) => id !== "ocr" ? leaderboardFixture : { ...leaderboardFixture, method: "script", metric_label: "Character Error Rate (CER)", higher_is_better: false,
        rows: [0.04, 0.1, 0.5, 0.9].map((score, index) => ({ ...leaderboardFixture.rows[2], rank: index + 1, name: `Reader ${index + 1}`, model_id: `reader-${index}`, score })) });
      page(<FindAI />, "/find?output_language=");
      expect((await screen.findAllByRole("article")).map((card) => document.getElementById(card.getAttribute("aria-labelledby")!)!.textContent))
        .toEqual(["Buddhist Knowledge", "Speech transcription (STT)", "Image transcription (OCR)", "Buddhist Translation"]);
      const pages = await column("Image transcription (OCR)");
      const bars = within(await pages.findByRole("list", { name: "Ranking: Image transcription (OCR)" })).getAllByRole("listitem");
      expect(bars.map((bar) => bar.textContent)).toEqual(["96.0", "90.0", "50.0"].map((text) => expect.stringContaining(text)));
      // From zero: half as many characters right is a bar of about half the length.
      expect(bars.map((bar) => bar.querySelector<HTMLElement>("[data-bar]")!.style.height)).toEqual(["96%", "90%", "50%"].map((part) => expect.stringContaining(part)));
      expect(pages.getByText("Characters right, out of 100")).toBeVisible();
      expect(pages.queryByText(/were preferred/)).not.toBeInTheDocument();
      // Its tab opens at the language of what is shown here.
      expect(pages.getByRole("link", { name: /^See the ranking of 4 AIs/ })).toHaveAttribute("href", "/find?task=ocr&input_language=bo");
      const translation = await column("Buddhist Translation");
      expect(await translation.findByText(/more wins? in 100 than number 2 \(this can be chance\)/)).toBeVisible();
      expect(translation.getByText(/^Most efficient/).parentElement).toHaveTextContent("Most efficient: Test model Beta");
      expect(pages.getByText(/^Most efficient/).parentElement).toHaveTextContent("Most efficient: To be decided");
      expect(translation.getByRole("link", { name: /^See the ranking of 3 AIs/ }).getAttribute("href")).toMatch(/^\/find\?task=translation&(?=.*input_language=bo)(?=.*output_language=en)/);
      // What the panel shows does not stand below it again.
      expect(screen.queryByRole("heading", { name: "Other results" })).not.toBeInTheDocument();
    });

    it("shows what has no result, and how to help", async () => {
      page(<FindAI />, "/find");
      const knowledge = await column("Buddhist Knowledge");
      expect(knowledge.getByText("No public result yet.")).toBeVisible();
      expect(knowledge.queryByRole("listitem")).not.toBeInTheDocument();
      expect(knowledge.getByRole("link", { name: "See how to help" })).toHaveAttribute("href", "/find?task=question_answer");
      await userEvent.click(knowledge.getByRole("link", { name: "See how to help" }));
      await waitFor(() => expect(within(screen.getByRole("navigation", { name: "What do you need AI to do?" })).getByRole("link", { name: /^Buddhist Knowledge/ })).toHaveAttribute("aria-current", "true"));
    });

    it("keeps the place of every kind of work when a filter hides its results", async () => {
      page(<FindAI />, "/find?tag=Madhyamaka");
      expect((await column("Speech transcription (STT)")).getByText("No result with these filters.")).toBeVisible();
      cleanup();
      // With a filter nobody can say that a language has no results at all.
      vi.mocked(platformApi.discovery).mockResolvedValue({ items: [ocr], total: 1 });
      page(<FindAI />, "/find?tag=Madhyamaka");
      const pages = await column("Image transcription (OCR)");
      expect(pages.getByText("No results in this language with these filters.")).toBeVisible();
      expect(pages.queryByText(/No results in English/)).not.toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: "Clear filters" })[0]).toBeVisible();
    });

    it("shows no numbers of another language, only links to those results", async () => {
      vi.mocked(platformApi.discovery).mockResolvedValue({ items: [evaluationFixture, ocr, { ...ocr, id: "stt", name: "Voices", task: "transcription", input_language: "", output_language: "" }], total: 3 });
      page(<FindAI />, "/find");
      const pages = await column("Image transcription (OCR)");
      expect(pages.getByText("No results in English yet.")).toBeVisible();
      expect(pages.queryByRole("list", { name: /^Ranking/ })).not.toBeInTheDocument();
      expect(pages.getByRole("link", { name: "See Tibetan results" })).toHaveAttribute("href", "/find?task=ocr&input_language=bo");
      const recordings = await column("Speech transcription (STT)");
      expect(recordings.getByText("No results in English yet.")).toBeVisible();
      expect(recordings.getByRole("link", { name: "See results with no language stated" })).toHaveAttribute("href", "/find?task=transcription&input_language=");
      expect((await column("Buddhist Translation")).queryByText(/No results in English/)).not.toBeInTheDocument();
      // The links lead to them; they do not stand below the panel again.
      expect(screen.queryByRole("heading", { name: "Other results" })).not.toBeInTheDocument();
      await userEvent.click(pages.getByRole("link", { name: "See Tibetan results" }));
      expect(await screen.findByRole("list", { name: "Ranking: Pages" })).toBeVisible();
      expect(languageButton()).toHaveAttribute("value", "bo");
    });

    it("offers to try again when the results of a kind of work do not load", async () => {
      vi.mocked(platformApi.leaderboard).mockRejectedValue(new Error("down"));
      page(<FindAI />, "/find");
      const translation = await column("Buddhist Translation");
      const again = await translation.findByRole("button", { name: "Try again" });
      vi.mocked(platformApi.leaderboard).mockResolvedValue(leaderboardFixture);
      await userEvent.click(again);
      expect(await translation.findByRole("list", { name: "Ranking: Buddhist Translation" })).toBeVisible();
    });
  });

  it("opens the tests still collecting results whatever languages were chosen, and does not call hidden results unfinished", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [], total: 0 });
    const hidden = { ...evaluationFixture, can_view_results: false, top_performing: null };
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [hidden, { ...evaluationFixture, id: "stt", task: "transcription" }], total: 2 });
    page(<FindAI />, "/find?task=ocr&task=transcription");
    const box = await emptyBox(/^1 test for Transcription is still collecting results\.$/);
    expect(box.getByRole("link", { name: "Explore these tests" })).toHaveAttribute("href", "/evaluations?task=transcription&input_language=&output_language=");
    cleanup();
    // With tests of both kinds, the link opens both.
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: ["ocr", "transcription"].map((task) => ({ ...evaluationFixture, id: task, task })), total: 2 });
    page(<FindAI />, "/find?task=ocr&task=transcription");
    expect((await emptyBox(/^2 tests for Transcription are still/)).getByRole("link", { name: "Explore these tests" })).toHaveAttribute("href", "/evaluations?input_language=&output_language=");
    cleanup();
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [hidden], total: 1 });
    page(<FindAI />, "/find?task=translation");
    await emptyBox(/^Only the team can see the results of the tests for Buddhist Translation\.$/);
    cleanup();
    // A test that stopped collects nothing any more.
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [{ ...evaluationFixture, result_summary: { ...evaluationFixture.result_summary!, status: "incomplete" as const } }], total: 1 });
    page(<FindAI />, "/find?task=translation");
    await emptyBox(/^No results yet for Buddhist Translation\.$/);
  });

  it("does not say that a task has no test when it has some without results", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [], total: 0 });
    vi.mocked(platformApi.evaluations).mockImplementation(async (filters) => ({ items: [], total: filters?.unranked_only ? 0 : 1 }));
    page(<FindAI />, "/find?task=transcription");
    await emptyBox(/^No results yet for Speech transcription \(STT\)\.$/);
    expect(languageButton()).toBeVisible();
    cleanup();
    // Without any test, a language or a filter would change nothing.
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [], total: 0 });
    page(<FindAI />, "/find?task=transcription");
    await emptyBox(/^No test yet for Speech transcription/);
    expect(languageButton()).toBeNull();
    expect(screen.queryByRole("button", { name: /^Filters/ })).not.toBeInTheDocument();
    // Open filters stay: a person may be typing in them.
    cleanup();
    const user = userEvent.setup();
    page(<FindAI />, "/find?task=proofreading&q=s");
    await emptyBox(/^No test yet for Proofreading/);
    await user.type(screen.getByRole("searchbox"), "{Backspace}");
    expect(screen.getByRole("searchbox")).toHaveFocus();
    expect(screen.getByTestId("location")).not.toHaveTextContent("q=");
  });

  it("leads Transcription with one ranking for scanned pages and one for recordings", async () => {
    const test = (id: string, task: string, input_language = "en") => ({ ...evaluationFixture, id, name: `Test ${id}`, task, input_language });
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [test("pages", "ocr"), test("speech", "transcription"), test("more", "ocr", "bo")], total: 3 });
    page(<FindAI />, "/find?task=ocr&task=transcription");
    const large = await screen.findAllByRole("list", { name: /^Ranking: / });
    const labels = (lists: HTMLElement[]) => lists.map((list) => list.getAttribute("aria-label"));
    expect(labels(large)).toEqual(["Ranking: Test speech", "Ranking: Test pages"]);
    expect(screen.getByRole("article", { name: "Test more" })).toBeVisible();
    cleanup();
    // With recordings in the language only, scanned pages have a link to the others.
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [test("pages", "ocr", ""), test("speech", "transcription", "bo"), test("old", "transcription", "")], total: 3 });
    page(<FindAI />, "/find?task=ocr&task=transcription&input_language=bo");
    await screen.findAllByRole("list", { name: /^Ranking: / });
    const others = within(screen.getByRole("region", { name: "Other results" }));
    expect(labels(screen.getAllByRole("list", { name: /^Ranking: / }))).toEqual(["Ranking: Test speech"]);
    expect(others.getByRole("article", { name: "Test old" })).toBeVisible();
    const pages = within(screen.getByRole("region", { name: "Image transcription (OCR)" }));
    expect(pages.getByText("No results in Tibetan yet.")).toBeVisible();
    expect(pages.getByRole("link", { name: "See English results" })).toHaveAttribute("href", "/find?task=ocr&input_language=en");
  });

  it("links to a listed test that has no recorded language", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{ ...evaluationFixture, task: "ocr", input_language: "", output_language: "" }], total: 1 });
    page(<FindAI />, "/find?task=ocr&task=transcription&input_language=bo");
    expect(await screen.findByText("No results in Tibetan yet.")).toBeVisible();
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole("link", { name: "See results with no language stated" }));
    expect(await screen.findByRole("article")).toBeVisible();
  });

  it("does not repeat the name of a submitted skill under itself", async () => {
    const rows = leaderboardFixture.rows.map((row, index) => (index ? row : { ...row, name: "Sutra skill", skill_name: "Sutra skill" }));
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{ ...evaluationFixture, best_value: null,
      ranking_preview: { method: "human", metric_label: "Elo rating", higher_is_better: true, rows } }], total: 1 });
    vi.mocked(platformApi.leaderboard).mockResolvedValue({ ...leaderboardFixture, rows });
    page(<FindAI />, "/find");
    expect((await screen.findAllByText("Sutra skill"))[0]).toBeVisible();
    expect(screen.queryByText("With the skill Sutra skill")).not.toBeInTheDocument();
  });

  it("shows an error, not an empty task, when the tests that collect results cannot be loaded", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [], total: 0 });
    vi.mocked(platformApi.evaluations).mockRejectedValue(new Error("down"));
    page(<FindAI />, "/find?task=translation");
    expect(await screen.findByRole("alert")).toBeVisible();
    expect(screen.queryByText("No test yet for Buddhist Translation.")).not.toBeInTheDocument();
  });

  it("has a tab for each main task, with only the language fields each needs", async () => {
    const user = userEvent.setup();
    page(<FindAI />, "/find");
    await screen.findAllByText("Test model Alpha");
    const tabs = within(screen.getByRole("navigation", { name: "What do you need AI to do?" }));
    const fields = () => [...document.querySelectorAll("#find-from, #find-language")].map(({ id }) => id);
    expect(tabs.getAllByRole("link").map((tab) => tab.textContent)).toEqual(["Overview", "Buddhist Translation", "Toc extraction",
      ...["Buddhist Knowledge", "Speech transcription (STT)", "Image transcription (OCR)", "Summarization", "Text correction", "Text segmentation", "Search & retrieval"].map((name) => `${name}(no results yet)`),
      "My task is not here"]);
    expect(tabs.getByRole("link", { name: "Overview" })).toHaveAttribute("aria-current", "true");
    expect(fields()).toEqual(["find-language"]);

    await user.click(tabs.getByRole("link", { name: "Buddhist Translation" }));
    await waitFor(() => expect(platformApi.discovery).toHaveBeenLastCalledWith(expect.objectContaining({ task: ["translation"] }), expect.any(AbortSignal), false));
    expect(tabs.getByRole("link", { name: "Buddhist Translation" })).toHaveAttribute("aria-current", "true");
    expect(languageButton("from")).toHaveAttribute("value", "");
    expect(languageButton()).toHaveAttribute("value", "en");
    await pick(user, "bo", "from");
    expect(screen.getByTestId("location")).toHaveTextContent("input_language=bo");

    // Knowledge asks only for the language of the answers.
    await user.click(tabs.getByRole("link", { name: /^Buddhist Knowledge/ }));
    expect(fields()).toEqual(["find-language"]);
    expect(screen.getByTestId("location")).not.toHaveTextContent("input_language");
    await waitFor(() => expect(platformApi.discovery).toHaveBeenLastCalledWith(expect.objectContaining({ task: ["question_answer"], input_language: undefined }), expect.any(AbortSignal), false));

    // Images and speech need different AIs, so each has its own tab.
    await user.click(tabs.getByRole("link", { name: /^Speech transcription/ }));
    await waitFor(() => expect(platformApi.discovery).toHaveBeenLastCalledWith(expect.objectContaining({ task: ["transcription"] }), expect.any(AbortSignal), false));
    expect(tabs.getAllByRole("link", { current: true }).map((tab) => tab.textContent)).toEqual([expect.stringMatching(/^Speech transcription/)]);
    cleanup();
    // An old link to both opens one page.
    page(<FindAI />, "/find?task=ocr&task=transcription");
    expect(screen.getAllByRole("link", { current: true }).map((tab) => tab.textContent)).toEqual([expect.stringMatching(/^Speech/), expect.stringMatching(/^Image/)]);
  });

  describe("the language of the site", () => {
    const inLanguage = (id: string, output_language: string, more: Partial<Evaluation> = {}) => ({ ...evaluationFixture, id, name: `Test ${id}`, output_language, ...more });
    const names = (region: string) => within(screen.getByRole("region", { name: region })).getAllByRole("article").map((card) => document.getElementById(card.getAttribute("aria-labelledby")!)!.textContent);
    afterEach(async () => { await i18n.changeLanguage("en"); });

    it.each([["en", "en"], ["bo", "bo"], ["zh-Hans", "zh"], ["zh-Hant", "zh"]])("starts with results in it (%s), and hides no other test", async (locale, code) => {
      await i18n.changeLanguage(locale);
      vi.mocked(platformApi.discovery).mockResolvedValue({ items: ["en", "bo", "zh"].map((language) => inLanguage(language, language)), total: 3 });
      page(<FindAI />, "/find?task=translation");
      const cards = await screen.findAllByRole("article");
      expect(cards[0]).toHaveAccessibleName(`Test ${code}`);
      expect(cards).toHaveLength(3);
      expect(languageButton()).toHaveAttribute("value", code);
    });

    it("says plainly when it has no result, and links to the closest ones first", async () => {
      await i18n.changeLanguage("en");
      vi.mocked(platformApi.discovery).mockResolvedValue({ items: [inLanguage("zh", "zh", { input_language: "en" }), inLanguage("bo", "bo")], total: 2 });
      page(<FindAI />, "/find?task=translation&input_language=bo");
      expect(await screen.findByText(/^No results for translation from Tibetan into English yet\./)).toBeVisible();
      // From Tibetan is closer than neither language.
      const region = within(screen.getByRole("region", { name: "Buddhist Translation" }));
      expect(region.getAllByRole("link").map((link) => link.textContent)).toEqual(["Translation from Tibetan into Tibetan", "Translation from English into Chinese"]);
      expect(screen.queryByRole("article")).not.toBeInTheDocument();
    });

    it("keeps the person's own choice, all languages too, until the site's language changes", async () => {
      const user = userEvent.setup();
      const items = ["en", "bo"].map((language) => inLanguage(language, language, { task: "question_answer" }));
      vi.mocked(platformApi.discovery).mockResolvedValue({ items, total: 2 });
      page(<FindAI />, "/find?task=question_answer");
      await screen.findAllByRole("article");
      expect(names("Results in English")).toEqual(["Test en"]);
      await pick(user, "bo");
      expect(names("Results in Tibetan")).toEqual(["Test bo"]);
      expect(names("Other results")).toEqual(["Test en"]);
      cleanup();
      page(<FindAI />, "/find?task=question_answer");
      expect(languageButton()).toHaveAttribute("value", "bo");
      await pick(user, "");
      expect(await screen.findByRole("region", { name: "Results in all languages" })).toBeVisible();
      cleanup();
      page(<FindAI />, "/find?task=question_answer");
      expect(languageButton()).toHaveAttribute("value", "");
      cleanup();
      // An address with a language wins.
      page(<FindAI />, "/find?task=question_answer&output_language=bo");
      expect(languageButton()).toHaveAttribute("value", "bo");
      cleanup();
      await i18n.changeLanguage("zh-Hans");
      page(<FindAI />, "/find?task=question_answer");
      expect(languageButton()).toHaveAttribute("value", "zh");
    });

    it("starts at the new language when the site's language changes on the open page", async () => {
      const user = userEvent.setup();
      page(<FindAI />, "/find?tag=Madhyamaka");
      await screen.findAllByRole("article");
      await pick(user, "bo");
      await act(async () => { await i18n.changeLanguage("zh-Hans"); });
      expect(languageButton()).toHaveAttribute("value", "zh");
      expect(screen.getByTestId("location")).toHaveTextContent("?tag=Madhyamaka");
    });

    it("keeps the language a translation is from when another tab's language changes", async () => {
      const user = userEvent.setup();
      page(<FindAI />, "/find?task=translation");
      await screen.findAllByRole("article");
      await pick(user, "bo", "from");
      const tabs = within(screen.getByRole("navigation", { name: "What do you need AI to do?" }));
      await user.click(tabs.getByRole("link", { name: /^Buddhist Knowledge/ }));
      await pick(user, "");
      await user.click(tabs.getByRole("link", { name: "Buddhist Translation" }));
      expect(languageButton("from")).toHaveAttribute("value", "bo");
      expect(languageButton()).toHaveAttribute("value", "");
    });

    it("gives Test AIs only the languages the person chose", async () => {
      const user = userEvent.setup();
      page(<FindAI />, "/find?task=translation");
      await screen.findAllByRole("article");
      await pick(user, "bo", "from");
      expect(JSON.parse(window.localStorage.getItem("buddhistai.language-preferences.v1")!)).toEqual({ input_language: "bo", output_language: "" });
      expect(languageButton()).toHaveAttribute("value", "en");
    });

    it("reads an old link that names the one language of a tab the other way", async () => {
      page(<FindAI />, "/find?task=ocr&to=bo");
      expect(languageButton()).toHaveAttribute("value", "bo");
      cleanup();
      page(<FindAI />, "/find?task=question_answer&input_language=bo");
      expect(languageButton()).toHaveAttribute("value", "bo");
    });

    it("does not say that a language has no results when a filter hides them", async () => {
      vi.mocked(platformApi.discovery).mockResolvedValue({ items: [inLanguage("zh", "zh")], total: 1 });
      page(<FindAI />, "/find?task=translation&method=ai");
      expect(await screen.findByText("No results in this language with these filters.")).toBeVisible();
      expect(screen.queryByText(/No results for translation/)).not.toBeInTheDocument();
      expect(screen.getAllByRole("button", { name: "Clear filters" })).toHaveLength(2);
    });

    it("reads an old link, and keeps its other language when one changes", async () => {
      const user = userEvent.setup();
      page(<FindAI />, "/find?from=bo&to=en");
      await screen.findAllByRole("article");
      await pick(user, "bo");
      expect(screen.getByTestId("location")).toHaveTextContent("?input_language=bo&output_language=bo");
    });

    it("reads a transcription's language from its material, whatever else is recorded", async () => {
      vi.mocked(platformApi.discovery).mockResolvedValue({ items: [inLanguage("stt", "en", { task: "transcription" })], total: 1 });
      page(<FindAI />, "/find?task=transcription&input_language=bo");
      expect(await screen.findByRole("region", { name: "Results in Tibetan" })).toBeVisible();
      expect(screen.getByRole("heading", { level: 2, name: /^Speech transcription \(STT\) in Tibetan/ })).toBeVisible();
    });
  });

  it("has a tab for another task with results, and says when a task is not there", async () => {
    const user = userEvent.setup();
    page(<FindAI />, "/find");
    await screen.findAllByText("Test model Alpha");
    await user.click(await screen.findByRole("link", { name: "Toc extraction" }));
    await waitFor(() => expect(platformApi.discovery).toHaveBeenLastCalledWith(expect.objectContaining({ task: ["toc_extraction"] }), expect.any(AbortSignal), false));
    await user.click(screen.getByRole("link", { name: "My task is not here" }));
    const box = await emptyBox(/^Your task is not in the list yet$/);
    expect(box.getByRole("link", { name: "See what works" })).toHaveAttribute("href", "/what-works");
    expect(box.getByRole("link", { name: "Get help with a test" })).toBeVisible();
    // It is in the address, so Back and the menu leave it.
    expect(screen.getByTestId("location")).toHaveTextContent("?not_here=1");
    await user.click(screen.getByRole("link", { name: "Overview" }));
    expect((await screen.findAllByText("Test model Alpha"))[0]).toBeVisible();
  });

  it("keeps search, context, grading and the material behind More filters and counts the ones on", async () => {
    const user = userEvent.setup();
    page(<FindAI />, "/find");
    await screen.findAllByText("Test model Alpha");
    const more = screen.getByRole("button", { name: /^Filters/ });
    expect(more).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("combobox", { name: "Type of grading" })).not.toBeInTheDocument();
    await user.click(more);
    expect(screen.getByRole("combobox", { name: "Type of grading" })).toHaveValue("");
    expect(screen.getByRole("searchbox", { name: "Search tests" })).toBeVisible();
    await user.selectOptions(screen.getByRole("combobox", { name: "Language of the material" }), "bo");
    await waitFor(() => expect(platformApi.discovery).toHaveBeenLastCalledWith(expect.objectContaining({ input_language: "bo" }), expect.any(AbortSignal), false));
    cleanup();
    page(<FindAI />, "/find?tag=Madhyamaka&method=ai&q=Heart");
    // A filter already on is shown, never hidden.
    expect(await screen.findByRole("button", { name: /^Filters\s*3 filters on$/ })).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("combobox", { name: "Type of grading" })).toHaveValue("ai");
    await user.click(screen.getByRole("button", { name: "Clear filters" }));
    await waitFor(() => expect(screen.getByTestId("location")).toBeEmptyDOMElement());
  });

  it("folds the reading note to its warning and a button", async () => {
    const user = userEvent.setup();
    page(<FindAI />, "/find");
    await screen.findAllByText("Test model Alpha");
    const note = screen.getByRole("button", { name: /^How to read these results/ });
    expect(note).toHaveAttribute("aria-expanded", "false");
    expect(screen.getAllByText("Best performance is the best AI in one test, or on average in several.", { exact: false })).toHaveLength(2);
    await user.click(note);
    expect(note).toHaveAttribute("aria-expanded", "true");
    // Opened, the warning shows once, in the whole list.
    expect(screen.getAllByText("Best performance is the best AI in one test, or on average in several.", { exact: false })).toHaveLength(1);
  });

  it("keeps both languages of a shared link when its own tab is chosen", async () => {
    page(<FindAI />, "/find?task=translation&input_language=bo&output_language=zh");
    await screen.findByText("No results for translation from Tibetan into Chinese yet.");
    const tab = new URL(screen.getByRole("link", { name: "Buddhist Translation" }).getAttribute("href")!, "https://example.org");
    expect(Object.fromEntries(tab.searchParams)).toEqual({ task: "translation", input_language: "bo", output_language: "zh" });
  });

  it("resolves a same-language link", async () => {
    page(<FindAI />, "/find?input_language=bo&output_language=same");
    expect(await screen.findByRole("article", { name: "Buddhist Translation" })).toBeVisible();
    expect(languageButton()).toHaveAttribute("value", "bo");
  });

  it("links to the reading guide, Report, What works and the step before", async () => {
    page(<FindAI />, "/find");
    await screen.findAllByText("Test model Alpha");
    expect(screen.getByRole("link", { name: "How to read a ranking" })).toHaveAttribute("href", "/about#read-a-ranking");
    const end = within(screen.getByRole("navigation", { name: "More ways forward" }));
    expect(end.getByRole("link", { name: "Found an AI mistake?" })).toHaveAttribute("href", "/report");
    expect(end.getByRole("link", { name: "Send your AI's answers" })).toHaveAttribute("href", "/evaluate?method=script");
    expect(end.getByRole("link", { name: "See what works for other people" })).toHaveAttribute("href", "/what-works");
    const next = within(screen.getByRole("region", { name: "Your work is not here yet?" }));
    expect(next.getByRole("link", { name: "Create an exam paper" })).toHaveAttribute("href", "/tests/new");
    expect(next.getByRole("link", { name: "Help test AIs" })).toHaveAttribute("href", "/evaluations");
    cleanup();
    // Without a test graded by a computer program there is nothing to submit answers to.
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{ ...evaluationFixture, methods: ["human"] }], total: 1 });
    page(<FindAI />, "/find");
    await screen.findAllByText("Test model Alpha");
    expect(screen.queryByRole("link", { name: "Send your AI's answers" })).not.toBeInTheDocument();
  });
});

it("lists human voting first and offers the other methods under More filters", async () => {
  const user = userEvent.setup();
  page(<EvaluateAI />, "/evaluate");
  expect(await screen.findByText("Translation test evaluation")).toBeInTheDocument();
  expect(platformApi.evaluations).toHaveBeenLastCalledWith(expect.objectContaining({ method: "human" }), expect.any(AbortSignal), false);
  await user.click(screen.getByRole("button", { name: "More filters" }));
  const method = screen.getByRole("combobox", { name: "Filter by type of grading" });
  expect(within(method).getAllByRole("option").map((option) => option.textContent)).toEqual(["Human grading", "AI grading", "Rule-based grading"]);
  await user.selectOptions(method, "ai");
  await waitFor(() => expect(platformApi.evaluations).toHaveBeenLastCalledWith(expect.objectContaining({ method: "ai" }), expect.any(AbortSignal), false));
  expect(screen.getByRole("button", { name: /^More filters\s*1 filter on$/ })).toBeVisible();
  // Rule-based grading is a page of its own ("Send your AI's answers"), not a filter.
  await user.selectOptions(method, "script");
  await waitFor(() => expect(platformApi.evaluations).toHaveBeenLastCalledWith(expect.objectContaining({ method: "script" }), expect.any(AbortSignal), false));
  expect(screen.getByRole("heading", { level: 1, name: "Send your AI's answers" })).toBeVisible();
  expect(screen.queryByRole("button", { name: "Clear filters" })).not.toBeInTheDocument();
});

it("filters by task from one dropdown beside the search and says how many match", async () => {
  const user = userEvent.setup();
  page(<EvaluateAI />, "/evaluate");
  expect(await screen.findByText("Translation test evaluation")).toBeInTheDocument();
  expect(screen.queryByRole("group", { name: "Tasks" })).not.toBeInTheDocument();
  const task = screen.getByRole("combobox", { name: "Task" });
  expect(task).toHaveValue("");
  expect(within(task).getByRole("option", { name: "All tasks" })).toBeInTheDocument();
  await user.selectOptions(task, "translation");
  await waitFor(() => expect(platformApi.evaluations).toHaveBeenLastCalledWith(expect.objectContaining({ task: "translation" }), expect.any(AbortSignal), false));
  expect(await screen.findByText("Showing 1 test for Buddhist Translation")).toBeVisible();
  expect(screen.getByTestId("location")).toHaveTextContent("task=translation");
  await user.click(screen.getByRole("button", { name: "Clear filters" }));
  expect(task).toHaveValue("");
});

it("offers to continue voting in evaluations the signed-in person has voted in", async () => {
  auth.isAuthenticated = true;
  auth.currentUser = { id: "test-voter" };
  auth.getToken.mockResolvedValue("token");
  const voted = { ...evaluationFixture, id: "voted", name: "Voted study", arena_id: "voted-arena", status: "published" as const, can_participate: true };
  vi.mocked(platformApi.evaluations).mockImplementation(async (filters = {}) =>
    filters.voted ? { items: [voted], total: 1 } : { items: [evaluationFixture], total: 1 });
  page(<EvaluateAI />, "/evaluate");
  const section = await screen.findByRole("region", { name: "Continue grading" });
  expect(within(section).getByRole("link", { name: "Grade in Voted study" })).toHaveAttribute("href", "/arena?arena=voted-arena&start=1");
  expect(platformApi.evaluations).toHaveBeenCalledWith(expect.objectContaining({ voted: true, method: "human" }), expect.any(AbortSignal), true);
});

it("shows no continue-voting row to people who are not signed in", async () => {
  page(<EvaluateAI />, "/evaluate");
  expect(await screen.findByText("Translation test evaluation")).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Continue grading" })).not.toBeInTheDocument();
  expect(platformApi.evaluations).not.toHaveBeenCalledWith(expect.objectContaining({ voted: true }), expect.anything(), expect.anything());
});

describe("Evaluate AI dataset download", () => {
  const path = "/challenges/test-benchmark/download/dataset";
  const name = `Download dataset for ${evaluationFixture.name}`;
  const benchmark = (dataset_download_url: string | null) =>
    vi.spyOn(challengeApi, "getChallenges").mockResolvedValue({
      data: [{ id: "test-benchmark", dataset_download_url } as Challenge], message: "", success: true,
    });

  it("links each script scoring card to its benchmark's dataset", async () => {
    benchmark(path);
    page(<EvaluateAI />, "/evaluate?method=script");
    expect(await screen.findByRole("link", { name })).toHaveAttribute("href", apiUrl(path));
  });

  it("is not shown for voting methods", async () => {
    const list = benchmark(path);
    page(<EvaluateAI />, "/evaluate?method=human");
    expect(await screen.findByText(evaluationFixture.name)).toBeVisible();
    expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
    expect(list).not.toHaveBeenCalled();
  });

  it.each([
    ["the dataset is not built yet", null, evaluationFixture],
    ["only assigned reviewers may take part", path, { ...evaluationFixture, participant_access: "team" as const }],
  ])("is not shown when %s", async (_, url, evaluation) => {
    const list = benchmark(url);
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [evaluation], total: 1 });
    page(<EvaluateAI />, "/evaluate?method=script");
    expect(await screen.findByText(evaluation.name)).toBeVisible();
    await waitFor(() => expect(list).toHaveBeenCalled());
    await list.mock.results[0].value;
    expect(screen.queryByRole("link", { name })).not.toBeInTheDocument();
  });
});

describe("Evaluate AI opened for one test", () => {
  const other = { ...evaluationFixture, id: "other-evaluation", name: "Another test" };
  const route = `/evaluate?evaluation=${evaluationFixture.id}&method=human`;

  it("shows the selected evaluation first and the others below it, each once", async () => {
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [other], total: 1 });
    page(<EvaluateAI />, route);
    const selected = within(await screen.findByRole("region", { name: "Selected test" }));
    expect(await selected.findByRole("heading", { name: evaluationFixture.name })).toBeVisible();
    expect(selected.queryByRole("heading", { name: other.name })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Other tests" })).toBeVisible();
    expect(await screen.findByRole("heading", { name: other.name })).toBeVisible();
    expect(screen.getAllByRole("heading", { name: evaluationFixture.name })).toHaveLength(1);
  });

  it("says so when the selected evaluation does not use the chosen method", async () => {
    vi.mocked(platformApi.evaluation).mockResolvedValue({ ...evaluationFixture, methods: ["human"] });
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [{ ...other, methods: ["script"] }], total: 1 });
    page(<EvaluateAI />, `/evaluate?evaluation=${evaluationFixture.id}&method=script`);
    expect(await screen.findByText(/does not use this type of grading/)).toBeVisible();
    expect(await screen.findByRole("heading", { name: other.name })).toBeVisible();
  });
});

describe("Evaluate AI pages", () => {
  // Answers like the server: `limit` evaluations from `offset`, without `exclude`.
  function catalogue(size: number) {
    const all = Array.from({ length: size }, (_, index) => ({
      ...evaluationFixture, id: `e-${index + 1}`, name: `Evaluation ${index + 1}`,
    }));
    vi.mocked(platformApi.evaluations).mockImplementation(async ({ offset = 0, limit = 100, exclude } = {}) => {
      const matches = all.filter((item) => item.id !== exclude);
      return { items: matches.slice(offset, offset + limit), total: matches.length };
    });
    return all;
  }
  const names = () => screen.getAllByRole("article").map((card) => within(card).getByRole("heading").textContent);
  const numbered = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, index) => `Evaluation ${from + index}`);

  it("does not say that nothing matches while sign-in is being checked", async () => {
    auth.isLoading = true;
    page(<EvaluateAI />, "/evaluate");
    expect(await screen.findByText(/loading/i)).toBeInTheDocument();
    expect(screen.queryByText("No human grading tests match")).not.toBeInTheDocument();
    expect(platformApi.evaluations).not.toHaveBeenCalled();
  });

  it("asks the server for one page of twelve at a time", async () => {
    const user = userEvent.setup();
    catalogue(30);
    page(<EvaluateAI />, "/evaluate");
    expect(await screen.findByText("Showing 1–12 of 30")).toBeVisible();
    expect(names()).toEqual(numbered(1, 12));
    expect(screen.getByRole("button", { name: "Previous page" })).toBeDisabled();
    expect(platformApi.evaluations).toHaveBeenCalledTimes(1);
    expect(platformApi.evaluations).toHaveBeenLastCalledWith(expect.objectContaining({ limit: 12, offset: 0 }), expect.any(AbortSignal), false);

    await user.click(screen.getByRole("button", { name: "Next page" }));
    await waitFor(() => expect(names()).toEqual(numbered(13, 24)));
    expect(platformApi.evaluations).toHaveBeenLastCalledWith(expect.objectContaining({ limit: 12, offset: 12 }), expect.any(AbortSignal), false);
    expect(screen.getByTestId("location")).toHaveTextContent("page=2");

    await user.click(screen.getByRole("button", { name: "Page 3" }));
    await waitFor(() => expect(names()).toEqual(numbered(25, 30)));
    expect(screen.getByRole("button", { name: "Page 3" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("button", { name: "Next page" })).toBeDisabled();
  });

  it("keeps the order the server gives", async () => {
    vi.mocked(platformApi.evaluations).mockResolvedValue({ total: 2, items: [
      { ...evaluationFixture, id: "z", name: "Server first" }, { ...evaluationFixture, id: "a", name: "Server second" },
    ] });
    page(<EvaluateAI />, "/evaluate");
    expect(await screen.findByText("Server first")).toBeVisible();
    expect(names()).toEqual(["Server first", "Server second"]);
  });

  it("shows no page buttons when everything fits on one page", async () => {
    catalogue(12);
    page(<EvaluateAI />, "/evaluate");
    expect(await screen.findByText("Evaluation 12")).toBeVisible();
    expect(screen.queryByRole("navigation", { name: "Test pages" })).not.toBeInTheDocument();
  });

  it("opens the last page when the link asks for one that does not exist", async () => {
    catalogue(14);
    page(<EvaluateAI />, "/evaluate?page=99");
    expect(await screen.findByText("Showing 13–14 of 14")).toBeVisible();
    expect(names()).toEqual(numbered(13, 14));
    expect(screen.getByTestId("location")).toHaveTextContent("page=2");
  });

  it("returns to the first page when a filter changes", async () => {
    const user = userEvent.setup();
    catalogue(30);
    page(<EvaluateAI />, "/evaluate?page=3");
    expect(await screen.findByText("Showing 25–30 of 30")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "More filters" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Filter by type of grading" }), "ai");
    expect(screen.getByTestId("location")).not.toHaveTextContent("page=");
    await waitFor(() => expect(platformApi.evaluations).toHaveBeenLastCalledWith(expect.objectContaining({ method: "ai", offset: 0 }), expect.any(AbortSignal), false));
  });

  it("keeps the old page while the next loads, but never another method's cards", async () => {
    const user = userEvent.setup();
    const all = catalogue(30);
    page(<EvaluateAI />, "/evaluate");
    expect(await screen.findByText("Showing 1–12 of 30")).toBeVisible();
    let answer: (list: { items: Evaluation[]; total: number }) => void = () => {};
    vi.mocked(platformApi.evaluations).mockImplementation(() => new Promise((resolve) => { answer = resolve; }));

    await user.click(screen.getByRole("button", { name: "Next page" }));
    expect(names()).toEqual(numbered(1, 12));
    answer({ items: all.slice(12, 24), total: 30 });
    await waitFor(() => expect(names()).toEqual(numbered(13, 24)));

    await user.click(screen.getByRole("button", { name: "More filters" }));
    await user.selectOptions(screen.getByRole("combobox", { name: "Filter by type of grading" }), "ai");
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
    expect(screen.getByText("Loading…")).toBeVisible();
  });

  it("keeps twelve on each page below a selected test", async () => {
    const all = catalogue(25);
    vi.mocked(platformApi.evaluation).mockResolvedValue(all[4]);
    page(<EvaluateAI />, "/evaluate?evaluation=e-5&method=human");
    expect(await screen.findByText("Showing 1–12 of 24")).toBeVisible();
    await waitFor(() => expect(names()).toEqual(["Evaluation 5", ...numbered(1, 4), ...numbered(6, 13)]));
    expect(platformApi.evaluations).toHaveBeenLastCalledWith(expect.objectContaining({ exclude: "e-5" }), expect.any(AbortSignal), false);
  });
});

describe("scoped leaderboards", () => {
  it.each([false, true])("uses confirmed candidate billing (%s) for averages and value badges", async (complete) => {
    const note = "Average response costs and Most efficient are unavailable until billing for the run that generated these answers is confirmed complete.";
    const evaluation = {
      ...evaluationFixture, cost_note: complete ? null : note,
      recommendation_note: complete ? evaluationFixture.recommendation_note : `${note} ${evaluationFixture.recommendation_note}`,
      top_performing: { ...evaluationFixture.top_performing!, method: "ai" as const },
      best_value: { ...evaluationFixture.best_value!, method: "ai" as const },
    };
    vi.mocked(platformApi.evaluation).mockResolvedValue(evaluation);
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [evaluation], total: 1 });
    vi.mocked(platformApi.leaderboard).mockResolvedValue({
      ...leaderboardFixture, method: "ai", candidate_cost_complete: complete,
      cost_note: complete ? null : note,
      description: complete ? leaderboardFixture.description : `${leaderboardFixture.description} ${note}`,
    });
    page(<PlatformLeaderboards />, "/leaderboards?evaluation=test-evaluation&method=ai");
    expect(await screen.findByRole("list", { name: /^Ranking: / })).toHaveTextContent("Test model Alpha");
    const table = within(screen.getByRole("table"));
    if (complete) {
      expect(table.getByText("Most efficient")).toBeVisible();
      expect(table.getAllByText(/^\$/)).toHaveLength(2);
      expect(screen.getByText("Averages use recorded model responses; failed requests and judging are excluded.")).toBeVisible();
    } else {
      expect(table.queryByText("Most efficient")).not.toBeInTheDocument();
      expect(table.queryByText(/^\$/)).not.toBeInTheDocument();
      expect(table.getAllByText("Unavailable")).toHaveLength(3);
      expect(screen.getByText(note)).toBeVisible();
      expect(document.body.textContent?.split(note)).toHaveLength(2);
    }
  });
  it("hides UUID subtitles while preserving model names and meaningful provider identifiers", async () => {
    const submissionId = "550e8400-e29b-41d4-a716-446655440000";
    vi.mocked(platformApi.leaderboard).mockResolvedValue({
      ...leaderboardFixture,
      method: "script",
      rows: leaderboardFixture.rows.map((row, index) => index === 0 ? { ...row, model_id: submissionId } : row),
    });
    page(<PlatformLeaderboards />, "/leaderboards?evaluation=test-evaluation&method=script");
    await screen.findByRole("table");
    const table = within(screen.getByRole("table"));
    expect(table.queryByText(submissionId)).not.toBeInTheDocument();
    expect(table.getByText("test/beta")).toBeInTheDocument();
  });
  it("keeps unmeasured cost last in both cost sort directions", async () => {
    const user = userEvent.setup();
    page(<PlatformLeaderboards />, "/leaderboards?evaluation=test-evaluation&method=human");
    await screen.findByRole("table");
    const cost = screen.getByRole("button", { name: "Average cost" });
    await user.click(cost);
    let rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("Test model Beta");
    expect(rows[2]).toHaveTextContent("Test model Gamma");
    await user.click(cost);
    rows = within(screen.getByRole("table")).getAllByRole("row").slice(1);
    expect(rows[0]).toHaveTextContent("Test model Alpha");
    expect(rows[2]).toHaveTextContent("Not measured");
  });
  it("switches scoring method without switching evaluation or mislabeling the metric", async () => {
    vi.mocked(platformApi.leaderboard).mockImplementation(async (_id, method) => method === "script" ? { ...leaderboardFixture, method: "script", metric_label: "Character error rate", higher_is_better: false, rows: leaderboardFixture.rows.map((row, i) => ({ ...row, score: 0.02 + i * 0.01 })) } : leaderboardFixture);
    const user = userEvent.setup();
    page(<PlatformLeaderboards />, "/leaderboards?evaluation=test-evaluation&method=human");
    await screen.findByRole("table");
    await user.click(screen.getByRole("button", { name: "Rule-based grading" }));
    expect(await screen.findByRole("button", { name: "Character error rate" })).toBeInTheDocument();
    expect(screen.getByText("Lower is better")).toBeInTheDocument();
    expect(platformApi.leaderboard).toHaveBeenLastCalledWith("test-evaluation", "script", expect.any(AbortSignal), false, null);
  });
  it("keeps an evaluation-only legacy link on its first supported method", async () => {
    page(<PlatformLeaderboards />, "/leaderboards?evaluation=test-evaluation");
    await screen.findByRole("table");
    expect(screen.getByRole("button", { name: "Human grading" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "false");
    expect(platformApi.leaderboard).toHaveBeenLastCalledWith("test-evaluation", "human", expect.any(AbortSignal), false, null);
  });
  it.each(["", "&method=all"])("does not request or render team rankings for an unauthorized viewer (%s)", async (methodQuery) => {
    const restricted = { ...evaluationFixture, can_view_results: false, result_visibility: "team" as const, top_performing: null, best_value: null };
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [restricted], total: 1 });
    vi.mocked(platformApi.evaluation).mockResolvedValue(restricted);
    page(<PlatformLeaderboards />, `/leaderboards?evaluation=test-evaluation${methodQuery}`);
    expect(await screen.findByText("These results are shared with the team")).toBeInTheDocument();
    expect(platformApi.leaderboard).not.toHaveBeenCalled();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});

/** The list folds its types of grading into one choice among the filters. */
const gradingFilter = () => screen.getByRole("combobox", { name: "Type of grading" });

describe("all leaderboards", () => {
  const blindRegion = `${blindAiEvaluationFixture.name}, AI grading leaderboard`;
  const referenceRegion = `${referenceAiEvaluationFixture.name}, AI grading leaderboard`;

  it("defaults to All and shows both completed AI evaluations before unranked human tests", async () => {
    mockOverview();
    page(<PlatformLeaderboards />, "/leaderboards");

    const blind = await screen.findByRole("region", { name: blindRegion });
    const reference = await screen.findByRole("region", { name: referenceRegion });
    expect(gradingFilter()).toHaveValue("all");
    expect(screen.queryByRole("combobox", { name: "Test" })).not.toBeInTheDocument();
    expect(screen.getByRole("combobox", { name: "Input language" })).toBeVisible();
    expect(screen.getByRole("combobox", { name: "Output language" })).toBeVisible();
    expect(screen.getByRole("button", { name: "Context" })).toBeVisible();
    expect(screen.getByTestId("location")).toBeEmptyDOMElement();
    expect(within(blind).getByText("Test model Alpha", { exact: true })).toBeVisible();
    expect(within(reference).getByText("Test model Beta", { exact: true })).toBeVisible();

    const others = screen.getByRole("heading", { name: "Other tests" });
    expect(blind.compareDocumentPosition(others) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(reference.compareDocumentPosition(others) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(screen.getByText("Awaiting results", { exact: true })).toBeInTheDocument();
    // The summary view uses bounded catalogs instead of fetching every board.
    expect(platformApi.leaderboard).not.toHaveBeenCalled();
    const rankedCalls = vi.mocked(platformApi.evaluations).mock.calls.filter(([filters]) => filters?.ranked_only);
    expect(rankedCalls).toHaveLength(1);
    expect(rankedCalls[0][0]).toMatchObject({ per_method: true, limit: 10, offset: 0 });
    expect(platformApi.evaluations).toHaveBeenCalledTimes(2);
  });

  it("names the publisher on ranked cards and on other evaluations, and nothing when there is none", async () => {
    mockOverview(overviewEvaluationsFixture.map((item) =>
      item.id === blindAiEvaluationFixture.id ? { ...item, publisher: "test-ranked-owner" }
        : item.id === unrankedHumanEvaluationFixture.id ? { ...item, publisher: "test-other-owner" }
          : { ...item, publisher: null }));
    page(<PlatformLeaderboards />, "/leaderboards");

    const blind = await screen.findByRole("region", { name: blindRegion });
    const reference = screen.getByRole("region", { name: referenceRegion });
    expect(within(blind).getByText("@test-ranked-owner")).toBeVisible();
    expect(within(blind).getByText(/Published by/)).toBeVisible();
    expect(within(reference).queryByText(/Published by/)).not.toBeInTheDocument();
    const others = screen.getByRole("region", { name: "Other tests" });
    expect(within(others).getByText("@test-other-owner")).toBeVisible();
  });

  it("filters the All evaluations view by voting method and returns to both AI studies", async () => {
    mockOverview();
    const user = userEvent.setup();
    page(<PlatformLeaderboards />, "/leaderboards?method=all");
    await screen.findByRole("region", { name: blindRegion });

    await user.selectOptions(gradingFilter(), "Human grading");
    await waitFor(() => expect(screen.queryByRole("region", { name: blindRegion })).not.toBeInTheDocument());
    expect(screen.queryByRole("region", { name: referenceRegion })).not.toBeInTheDocument();
    expect(screen.getByText("Awaiting results", { exact: true })).toBeInTheDocument();
    await user.selectOptions(gradingFilter(), "AI grading");
    expect(await screen.findByRole("region", { name: blindRegion })).toBeVisible();
    expect(screen.getByRole("region", { name: referenceRegion })).toBeVisible();
    expect(screen.queryByText("Awaiting results", { exact: true })).not.toBeInTheDocument();
    await user.selectOptions(gradingFilter(), "All");
    expect(await screen.findByText("Awaiting results", { exact: true })).toBeInTheDocument();
    expect(screen.getByRole("region", { name: blindRegion })).toBeVisible();

    for (const [filters] of vi.mocked(platformApi.evaluations).mock.calls) {
      expect(filters?.method).not.toBe("all");
    }
    for (const [, , , method] of vi.mocked(platformApi.evaluation).mock.calls) {
      expect(method).not.toBe("all");
    }
  });

  it("removes cached human and script result cards when All is narrowed to AI grading", async () => {
    const human: Evaluation = { ...evaluationFixture, id: "test-ranked-human", name: "Ranked human translation", methods: ["human"] };
    const script: Evaluation = {
      ...evaluationFixture, id: "test-ranked-script", name: "Ranked script translation", methods: ["script"], best_value: null,
      top_performing: { ...evaluationFixture.top_performing!, method: "script", metric_label: "Character error rate", score: 0.02 },
    };
    mockOverview([human, ...overviewEvaluationsFixture, script]);
    const user = userEvent.setup();
    page(<PlatformLeaderboards />, "/leaderboards");
    const humanName = `${human.name}, Human grading leaderboard`;
    const scriptName = `${script.name}, Rule-based grading leaderboard`;
    await screen.findByRole("region", { name: humanName });
    await screen.findByRole("region", { name: scriptName });
    await screen.findByRole("region", { name: blindRegion });

    // The old queries remain in React Query's cache, but are outside this filter.
    await user.selectOptions(gradingFilter(), "AI grading");
    await waitFor(() => expect(screen.queryByRole("region", { name: humanName })).not.toBeInTheDocument());
    expect(screen.queryByRole("region", { name: scriptName })).not.toBeInTheDocument();
    expect(screen.getByRole("region", { name: blindRegion })).toBeVisible();
    expect(screen.getByRole("region", { name: referenceRegion })).toBeVisible();
    await user.selectOptions(gradingFilter(), "All");
    expect(await screen.findByRole("region", { name: humanName })).toBeVisible();
    expect(screen.getByRole("region", { name: scriptName })).toBeVisible();
  });

  it("lets the user escape the old empty human selection through both All controls", async () => {
    mockOverview();
    const user = userEvent.setup();
    page(<PlatformLeaderboards />, `/leaderboards?evaluation=${unrankedHumanEvaluationFixture.id}&method=human&run_id=stale-run`);
    expect(await screen.findByText("No ranked results yet")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "All tests" }));
    await user.selectOptions(gradingFilter(), "All");
    expect(await screen.findByRole("region", { name: blindRegion })).toBeVisible();
    expect(screen.getByRole("region", { name: referenceRegion })).toBeVisible();
    const params = new URLSearchParams(screen.getByTestId("location").textContent ?? "");
    expect(params.has("evaluation")).toBe(false);
    expect(params.has("run_id")).toBe(false);
    expect(vi.mocked(platformApi.evaluation).mock.calls.map(([id]) => id)).not.toContain("all");
  });

  it("opens the selected summary's full leaderboard without changing the test set or method", async () => {
    mockOverview();
    const user = userEvent.setup();
    page(<PlatformLeaderboards />, "/leaderboards");
    const reference = await screen.findByRole("region", { name: referenceRegion });
    const link = within(reference).getByRole("link", { name: "View results" });
    const target = new URL(link.getAttribute("href")!, "https://example.org");
    expect(target.searchParams.get("evaluation")).toBe(referenceAiEvaluationFixture.id);
    expect(target.searchParams.get("method")).toBe("ai");
    await user.click(link);

    const table = await screen.findByRole("table");
    expect(within(table).getAllByRole("row")[1]).toHaveTextContent("Test model Beta");
    expect(screen.getByRole("button", { name: "All tests" })).toBeVisible();
    // One way of grading: nothing to choose.
    expect(screen.queryByRole("button", { name: "AI grading" })).not.toBeInTheDocument();
    expect(platformApi.leaderboard).toHaveBeenLastCalledWith(referenceAiEvaluationFixture.id, "ai", expect.any(AbortSignal), false, null);
  });

  it("preserves explicit historical AI run links and clears that run for the latest one", async () => {
    mockOverview();
    const user = userEvent.setup();
    page(<PlatformLeaderboards />, `/leaderboards?evaluation=${blindAiEvaluationFixture.id}&method=ai&run_id=historical-test-run`);
    await screen.findByRole("table");
    expect(platformApi.leaderboard).toHaveBeenLastCalledWith(blindAiEvaluationFixture.id, "ai", expect.any(AbortSignal), false, "historical-test-run");

    await user.click(screen.getByRole("button", { name: "Show latest results" }));
    await waitFor(() => {
      const latest = vi.mocked(platformApi.leaderboard).mock.lastCall;
      expect(latest?.slice(0, 2)).toEqual([blindAiEvaluationFixture.id, "ai"]);
      expect(latest?.[4] ?? null).toBeNull();
    });
    const params = new URLSearchParams(screen.getByTestId("location").textContent ?? "");
    expect(params.get("evaluation")).toBe(blindAiEvaluationFixture.id);
    expect(params.has("run_id")).toBe(false);
  });

  it("shows the number of the chart beside the rating in the table, also after sorting", async () => {
    const user = userEvent.setup();
    vi.mocked(platformApi.evaluation).mockResolvedValue(evaluationFixture);
    // The page takes the costs out of a copy of the rows while they are not confirmed.
    vi.mocked(platformApi.leaderboard).mockResolvedValue({ ...leaderboardFixture, method: "ai", candidate_cost_complete: false });
    page(<PlatformLeaderboards />, `/leaderboards?evaluation=${evaluationFixture.id}&method=ai`);
    const table = within(await screen.findByRole("table"));
    const row = () => table.getByText("Test model Alpha").closest("tr")!;
    expect(row()).toHaveTextContent(/1,120\s*60 wins in 100/);
    await user.click(table.getByRole("button", { name: /^Elo rating/ }));
    expect(row()).toHaveTextContent(/1,120\s*60 wins in 100/);
  });

  it("shows every supported method for a selected evaluation without mixing Elo and script scores", async () => {
    vi.mocked(platformApi.leaderboard).mockImplementation(async (id, method) => ({
      ...leaderboardFixture,
      evaluation_id: id,
      method,
      metric_label: method === "script" ? "Character error rate" : "Elo rating",
      higher_is_better: method !== "script",
      rows: [{
        ...leaderboardFixture.rows[0],
        name: method === "human" ? "Human-choice model" : method === "ai" ? "AI-choice model" : "Script-choice model",
        score: method === "script" ? 0.02 : method === "human" ? 1120 : 1250,
      }],
    }));
    page(<PlatformLeaderboards />, `/leaderboards?evaluation=${evaluationFixture.id}&method=all`);

    const script = await screen.findByRole("region", { name: `${evaluationFixture.name}, Rule-based grading leaderboard` });
    const human = screen.getByRole("region", { name: `${evaluationFixture.name}, Human grading leaderboard` });
    const ai = screen.getByRole("region", { name: `${evaluationFixture.name}, AI grading leaderboard` });
    expect(await within(human).findByText("Human-choice model", { exact: true })).toBeVisible();
    expect(await within(ai).findByText("AI-choice model", { exact: true })).toBeVisible();
    expect(await within(script).findByText("Script-choice model", { exact: true })).toBeVisible();
    expect(within(script).getByText(/Character error rate/)).toBeVisible();
    expect(within(script).getByText(/Lower is better/i)).toBeVisible();
    expect(within(human).queryByText("Script-choice model", { exact: true })).not.toBeInTheDocument();
    expect([...new Set(vi.mocked(platformApi.leaderboard).mock.calls.map(([, method]) => method))].sort()).toEqual(["ai", "human", "script"]);
    expect(vi.mocked(platformApi.evaluation).mock.calls.every(([, , , method]) => method !== ("all" as string))).toBe(true);
  });

  it("keeps all method summaries for one evaluation and preserves All when that evaluation is selected", async () => {
    const recommendations = {
      human: { ...evaluationFixture.top_performing!, name: "Human-choice model", method: "human" as const },
      ai: { ...evaluationFixture.top_performing!, name: "AI-choice model", method: "ai" as const },
      script: { ...evaluationFixture.top_performing!, name: "Script-choice model", method: "script" as const, metric_label: "Character error rate", score: 0.02 },
    };
    // The server lists the evaluation once for each method, with its results.
    vi.mocked(platformApi.evaluations).mockImplementation(async (filters = {}) => {
      const items = filters.unranked_only ? [] : evaluationFixture.methods
        .filter((method) => !filters.method || method === filters.method)
        .map((method) => ({ ...evaluationFixture, top_performing: recommendations[method], best_value: null }));
      return { items, total: items.length };
    });
    vi.mocked(platformApi.leaderboard).mockImplementation(async (id, method) => ({
      ...leaderboardFixture,
      evaluation_id: id,
      method,
      metric_label: recommendations[method].metric_label,
      higher_is_better: method !== "script",
      rows: [{ ...leaderboardFixture.rows[0], name: recommendations[method].name, score: recommendations[method].score }],
    }));
    const user = userEvent.setup();
    page(<PlatformLeaderboards />, "/leaderboards");
    for (const label of ["Human grading", "AI grading", "Rule-based grading"]) {
      expect(await screen.findByRole("region", { name: `${evaluationFixture.name}, ${label} leaderboard` })).toBeVisible();
    }
    expect(platformApi.leaderboard).not.toHaveBeenCalled();
    expect(gradingFilter()).toHaveValue("all");

    await user.click(within(screen.getByRole("region", { name: `${evaluationFixture.name}, AI grading leaderboard` })).getByRole("link", { name: "View results" }));
    await user.click(screen.getByRole("button", { name: "All" }));
    expect(screen.getByRole("button", { name: "All" })).toHaveAttribute("aria-pressed", "true");
    await waitFor(() => expect(vi.mocked(platformApi.leaderboard).mock.calls.map(([, method]) => method).sort()).toEqual(["ai", "human", "script"]));
    expect(await screen.findByText("Human-choice model", { exact: true })).toBeVisible();
    expect(await screen.findByText("AI-choice model", { exact: true })).toBeVisible();
    expect(await screen.findByText("Script-choice model", { exact: true })).toBeVisible();
    const params = new URLSearchParams(screen.getByTestId("location").textContent ?? "");
    expect(params.get("evaluation")).toBe(evaluationFixture.id);
    expect(params.get("method")).toBe("all");
  });

  it("keeps language, context, and task filters effective in the All view", async () => {
    mockOverview();
    const user = userEvent.setup();
    page(<PlatformLeaderboards />, "/leaderboards?method=all&input_language=en&output_language=same&tag=Madhyamaka");
    await screen.findByRole("region", { name: blindRegion });
    const rankedCalls = vi.mocked(platformApi.evaluations).mock.calls.filter(([filters]) => filters?.ranked_only);
    expect(rankedCalls.every(([filters]) => filters?.input_language === "en" && filters.output_language === "en" && filters.tags?.includes("Madhyamaka"))).toBe(true);

    await user.selectOptions(screen.getByRole("combobox", { name: "Task" }), "translation");
    await waitFor(() => expect(screen.queryByRole("region", { name: blindRegion })).not.toBeInTheDocument());
    expect(screen.queryByRole("combobox", { name: "Test" })).not.toBeInTheDocument();
    expect(gradingFilter()).toHaveValue("all");
    await user.selectOptions(screen.getByRole("combobox", { name: "Task" }), "");
    expect(await screen.findByRole("region", { name: blindRegion })).toBeVisible();
    expect(screen.getByTestId("location")).not.toHaveTextContent("evaluation=");
  });

  describe("in pages", () => {
    const rankedItems = Array.from({ length: 23 }, (_, index) => ({
      ...blindAiEvaluationFixture,
      id: `test-ranked-${String(index + 1).padStart(2, "0")}`,
      name: `Ranked knowledge evaluation ${index + 1}`,
    }));
    const waitingItems = Array.from({ length: 12 }, (_, index) => ({
      ...unrankedHumanEvaluationFixture,
      id: `test-waiting-${String(index + 1).padStart(2, "0")}`,
      name: `Waiting evaluation ${index + 1}`,
    }));
    const rankingPages = () => screen.findByRole("navigation", { name: "Ranking pages" });
    const otherPages = () => screen.findByRole("navigation", { name: "Other test pages" });
    const rankedCards = () => screen.getAllByRole("region", { name: /leaderboard$/ });
    const rankedCard = (number: number) => screen.queryByRole("region", { name: `Ranked knowledge evaluation ${number}, AI grading leaderboard` });
    const searchParams = () => new URLSearchParams(screen.getByTestId("location").textContent ?? "");

    it("turns the pages of each list on its own", async () => {
      mockOverview([...rankedItems, ...waitingItems]);
      const user = userEvent.setup();
      page(<PlatformLeaderboards />, "/leaderboards");
      expect(await screen.findByText("Showing 1–10 of 23")).toBeVisible();
      expect(screen.getByText("Showing 1–10 of 12")).toBeVisible();
      expect(rankedCards()).toHaveLength(10);

      await user.click(within(await rankingPages()).getByRole("button", { name: "Page 3" }));
      expect(await screen.findByText("Showing 21–23 of 23")).toBeVisible();
      expect(rankedCards()).toHaveLength(3);
      expect(platformApi.evaluations).toHaveBeenLastCalledWith(expect.objectContaining({ ranked_only: true, per_method: true, limit: 10, offset: 20 }), expect.any(AbortSignal), false);
      expect(screen.getByText("Showing 1–10 of 12")).toBeVisible();

      await user.click(within(await otherPages()).getByRole("button", { name: "Next page" }));
      expect(await screen.findByText("Showing 11–12 of 12")).toBeVisible();
      expect(platformApi.evaluations).toHaveBeenLastCalledWith(expect.objectContaining({ unranked_only: true, limit: 10, offset: 10 }), expect.any(AbortSignal), false);
      expect(rankedCards()).toHaveLength(3);
      expect(searchParams().get("page")).toBe("3");
      expect(searchParams().get("others_page")).toBe("2");
      expect(platformApi.leaderboard).not.toHaveBeenCalled();

      await user.selectOptions(gradingFilter(), "AI grading");
      expect(await screen.findByText("Showing 1–10 of 23")).toBeVisible();
      expect(searchParams().has("page")).toBe(false);
      expect(searchParams().has("others_page")).toBe(false);
    });

    it("closes an open card with its own page, not with the other list's", async () => {
      mockOverview([...rankedItems, ...waitingItems]);
      const user = userEvent.setup();
      page(<PlatformLeaderboards />, "/leaderboards");
      await rankingPages();
      await user.click(within(rankedCard(1)!).getByRole("button", { name: "Expand card" }));
      await user.click(within(await otherPages()).getByRole("button", { name: "Next page" }));
      await screen.findByText("Showing 11–12 of 12");
      expect(rankedCard(1)).toHaveAttribute("data-expanded", "true");
      await user.click(within(await rankingPages()).getByRole("button", { name: "Next page" }));
      await screen.findByText("Showing 11–20 of 23");
      expect(rankedCard(1)).not.toBeInTheDocument();
      expect(searchParams().has("card")).toBe(false);
    });

    it.each([
      "evaluation=test-ranked-15&method=ai&tab=questions",
      "card=test-ranked-15&card_method=ai&card_tab=questions",
    ])("opens a linked card that is on another page (%s)", async (link) => {
      mockOverview([...rankedItems, ...waitingItems]);
      const user = userEvent.setup();
      page(<PlatformLeaderboards />, `/leaderboards?${link}`);
      await waitFor(() => expect(rankedCard(15)).toHaveAttribute("data-expanded", "true"));
      expect(rankedCards()[0]).toBe(rankedCard(15));
      expect(rankedCards()).toHaveLength(11);

      await user.click(within(await rankingPages()).getByRole("button", { name: "Next page" }));
      await screen.findByText("Showing 11–20 of 23");
      expect(rankedCards()).toHaveLength(10);
      expect(rankedCard(15)).toHaveAttribute("data-expanded", "false");
      expect(searchParams().has("card")).toBe(false);
      expect(searchParams().has("evaluation")).toBe(false);
    });

    it("shows every test of a long list in Best AI for your work, the first twelve at once", async () => {
      vi.mocked(platformApi.discovery).mockImplementation(async (filters) => overviewCatalog(rankedItems, { ...filters, ranked_only: true }));
      const user = userEvent.setup();
      page(<FindAI />, "/find?output_language=");
      await screen.findAllByRole("article");
      // Under the four kinds of work, one of them the average of all these tests.
      expect(screen.getAllByRole("article")).toHaveLength(4 + 12);
      await user.click(screen.getByRole("button", { name: "Show 11 more tests" }));
      expect(screen.getAllByRole("article")).toHaveLength(4 + 23);
      expect(platformApi.discovery).toHaveBeenLastCalledWith(expect.objectContaining({ limit: 100, offset: 0 }), expect.any(AbortSignal), false);
    });
  });

  it("does not reuse private summary results after the signed-in viewer signs out", async () => {
    auth.isAuthenticated = true;
    auth.currentUser = { id: "test-private-owner" };
    auth.getToken.mockResolvedValue("synthetic-test-token");
    const privateItems = overviewEvaluationsFixture.map((item) => ({ ...item, participant_access: "team" as const, result_visibility: "team" as const }));
    vi.mocked(platformApi.evaluations).mockImplementation(async (filters, _signal, signedIn) => overviewCatalog(signedIn ? privateItems : [], filters));
    const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    const view = () => <QueryClientProvider client={client}><MemoryRouter initialEntries={["/leaderboards"]}><PlatformLeaderboards /><Location /></MemoryRouter></QueryClientProvider>;
    const rendered = render(view());
    expect(await screen.findByRole("region", { name: blindRegion })).toBeVisible();
    expect(auth.getToken).toHaveBeenCalled();

    auth.isAuthenticated = false;
    auth.currentUser = null;
    rendered.rerender(view());
    expect(screen.queryByRole("region", { name: blindRegion })).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: referenceRegion })).not.toBeInTheDocument();
    await waitFor(() => expect(vi.mocked(platformApi.evaluations).mock.calls.some(([, , signedIn]) => signedIn === false)).toBe(true));
    expect(screen.queryByText("Test model Alpha", { exact: true })).not.toBeInTheDocument();
    expect(platformApi.leaderboard).not.toHaveBeenCalled();
  });
});


describe("completed evaluations and genuine result dates", () => {
  it("shows public completed studies first in Best AI for your work despite a newer human result", async () => {
    vi.mocked(platformApi.discovery).mockImplementation(async (filters) => overviewCatalog(completedFirstEvaluationsFixture, { ...filters, ranked_only: true }));
    page(<FindAI />, "/find?task=question_answer");
    const cards = await screen.findAllByRole("article");
    expect(cards.map((card) => document.getElementById(card.getAttribute("aria-labelledby")!)!.textContent)).toEqual([
      referenceAiEvaluationFixture.name, blindAiEvaluationFixture.name, ongoingHumanEvaluationFixture.name,
    ]);
    // Results still coming in say so; finished ones need no label.
    expect(within(cards[0]).queryByText(/Open for grading|In progress/)).not.toBeInTheDocument();
    expect(within(cards[1]).queryByText(/Open for grading|In progress/)).not.toBeInTheDocument();
    expect(within(cards[2]).getByText(/Open for grading|Early result/)).toBeVisible();
    expect(within(cards[1]).getByText(/of 15 AIs$/)).toBeVisible();
    expect(platformApi.discovery).toHaveBeenCalledWith(expect.any(Object), expect.any(AbortSignal), false);
    expect(auth.getToken).not.toHaveBeenCalled();
  });

  it("orders all leaderboard previews and dropdown options by completion before creation date", async () => {
    mockOverview(completedFirstEvaluationsFixture);
    page(<PlatformLeaderboards />, "/leaderboards");
    const human = await screen.findByRole("region", { name: `${ongoingHumanEvaluationFixture.name}, Human grading leaderboard` });
    const blind = await screen.findByRole("region", { name: `${blindAiEvaluationFixture.name}, AI grading leaderboard` });
    const reference = await screen.findByRole("region", { name: `${referenceAiEvaluationFixture.name}, AI grading leaderboard` });
    expect(reference.compareDocumentPosition(blind) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(blind.compareDocumentPosition(human) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(within(blind).getByText("Completed", { exact: true })).toBeVisible();
    expect(within(human).getByText("Open for grading")).toBeVisible();
    expect(blind.querySelector("time")).toHaveAttribute("datetime", "2026-12-14T22:30:00Z");
    expect(screen.queryByRole("combobox", { name: "Test" })).not.toBeInTheDocument();
    expect(gradingFilter()).toHaveValue("all");
    expect(platformApi.leaderboard).not.toHaveBeenCalled();
  });

  it("shows the completed AI run's real date and coverage on its full leaderboard", async () => {
    mockOverview();
    page(<PlatformLeaderboards />, `/leaderboards?evaluation=${blindAiEvaluationFixture.id}&method=ai`);
    await screen.findByRole("table");
    const result = screen.getByRole("region", { name: `${blindAiEvaluationFixture.name} leaderboard` });
    expect(within(result).getByText("Completed", { exact: true })).toBeVisible();
    expect(within(result).getByText("15 models · 50 questions · 400/400 comparisons")).toBeVisible();
    expect(result.querySelector("time")).toHaveAttribute("datetime", "2026-12-14T22:30:00Z");
    expect(within(result).getAllByRole("row")).toHaveLength(16);
  });

  it("keeps an explicitly selected partial historical run distinct from current completed results", async () => {
    mockOverview();
    vi.mocked(platformApi.leaderboard).mockResolvedValue({
      ...overviewLeaderboardsFixture[blindAiEvaluationFixture.id],
      run_id: "partial-historical-run", run_status: "budget_exhausted", completed_pairs: 120,
      result_summary: { ...completedAiResultFixture, status: "incomplete", completed_count: 120,
        comparison_count: 120, evaluated_at: "2026-12-13T12:00:00Z" },
    });
    page(<PlatformLeaderboards />, `/leaderboards?evaluation=${blindAiEvaluationFixture.id}&method=ai&run_id=partial-historical-run`);
    await screen.findByRole("table");
    const result = screen.getByRole("region", { name: `${blindAiEvaluationFixture.name} leaderboard` });
    expect(within(result).getByText("Partial results")).toBeVisible();
    expect(within(result).queryByText("Completed", { exact: true })).not.toBeInTheDocument();
    expect(result.querySelector("time")).toHaveAttribute("datetime", "2026-12-13T12:00:00Z");
    expect(within(result).getByText(/120\/400 comparisons/)).toBeVisible();
  });

  it("shows completion and dates on the public Evaluate AI cards", async () => {
    mockOverview();
    page(<EvaluateAI />, "/evaluate?method=ai");
    await screen.findByRole("heading", { name: blindAiEvaluationFixture.name });
    const cards = screen.getAllByRole("article");
    const blind = cards.find((card) => within(card).queryByRole("heading", { name: blindAiEvaluationFixture.name }));
    expect(blind).toBeDefined();
    expect(within(blind!).getByText("Completed", { exact: true })).toBeVisible();
    expect(blind!.querySelector("time")).toHaveAttribute("datetime", "2026-12-14T22:30:00Z");
    expect(within(blind!).getByText("15 models · 50 questions · 400/400 comparisons")).toBeVisible();
  });

  it("keeps each selected method's completion status and date attached to its own results", async () => {
    vi.mocked(platformApi.evaluation).mockResolvedValue({ ...evaluationFixture, result_summary: completedAiResultFixture });
    vi.mocked(platformApi.leaderboard).mockImplementation(async (id, method) => ({
      ...leaderboardFixture, evaluation_id: id, method,
      result_summary: method === "human" ? ongoingHumanResultFixture : method === "ai" ? completedAiResultFixture : {
        ...completedAiResultFixture, method: "script", evaluated_at: null, date_kind: "scored",
        comparison_count: null, completed_count: null, total_count: null,
      },
    }));
    page(<PlatformLeaderboards />, `/leaderboards?evaluation=${evaluationFixture.id}&method=all`);
    const human = await screen.findByRole("region", { name: `${evaluationFixture.name}, Human grading leaderboard` });
    const ai = screen.getByRole("region", { name: `${evaluationFixture.name}, AI grading leaderboard` });
    const script = screen.getByRole("region", { name: `${evaluationFixture.name}, Rule-based grading leaderboard` });
    expect(await within(human).findByText("Open for grading")).toBeVisible();
    expect(await within(ai).findByText("Completed", { exact: true })).toBeVisible();
    expect(await within(script).findByText("Completed", { exact: true })).toBeVisible();
    expect(human.querySelector("time")?.parentElement).toHaveTextContent("Last grade");
    expect(ai.querySelector("time")).toHaveAttribute("datetime", "2026-12-14T22:30:00Z");
    expect(within(script).getByText("Test date not recorded")).toBeVisible();
    expect(script.querySelector("time")).toBeNull();
    expect(within(human).queryByText("Completed", { exact: true })).not.toBeInTheDocument();
  });
});

describe("remembered language selection", () => {
  it("takes the two languages of a translation along to Test AIs, and allows clearing", async () => {
    const user = userEvent.setup();
    const first = page(<FindAI />, "/find?task=translation");
    await screen.findByRole("article");
    await pick(user, "bo", "from");
    await pick(user, "en");
    first.unmount();

    const second = page(<PlatformLeaderboards />, "/leaderboards");
    expect(screen.getByRole("combobox", { name: "Input language" })).toHaveValue("bo");
    expect(screen.getByRole("combobox", { name: "Output language" })).toHaveValue("en");
    await waitFor(() => expect(platformApi.evaluations).toHaveBeenCalledWith(expect.objectContaining({ input_language: "bo", output_language: "en" }), expect.any(AbortSignal), false));
    await user.click(screen.getByRole("button", { name: "Clear language and context filters" }));
    expect(screen.getByRole("combobox", { name: "Input language" })).toHaveValue("");
    expect(screen.getByRole("combobox", { name: "Output language" })).toHaveValue("");
    second.unmount();
  });

  it("does not let remembered languages override explicit URLs or an evaluation deep link", async () => {
    const user = userEvent.setup();
    const first = page(<FindAI />, "/find?task=translation");
    await screen.findByRole("article");
    await pick(user, "bo", "from");
    first.unmount();
    const second = page(<FindAI />, "/find?task=translation&input_language=en&output_language=bo");
    expect(languageButton("from")).toHaveAttribute("value", "en");
    expect(languageButton()).toHaveAttribute("value", "bo");
    second.unmount();
    mockOverview();
    page(<PlatformLeaderboards />, `/leaderboards?evaluation=${blindAiEvaluationFixture.id}&method=ai`);
    expect(await screen.findByRole("table")).toBeVisible();
    // The filters are for the list: they come back with it.
    expect(screen.queryByRole("combobox", { name: "Input language" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "All tests" }));
    expect(screen.getByRole("combobox", { name: "Input language" })).toHaveValue("bo");
  });

  it("does not filter Test AIs by a language chosen for one field only", async () => {
    const user = userEvent.setup();
    const first = page(<FindAI />, "/find?task=question_answer");
    await screen.findByRole("article");
    await pick(user, "bo");
    first.unmount();
    page(<PlatformLeaderboards />, "/leaderboards");
    expect(screen.getByRole("combobox", { name: "Output language" })).toHaveValue("");
  });
});

describe("benchmark evidence navigation", () => {
  it("pages one example at a time, jumps within large sets and resets filtered results", async () => {
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      const params = new URL(url, "https://example.org").searchParams;
      const offset = Number(params.get("offset"));
      const filtered = params.get("q") === "glossary";
      const items = filtered ? [{id:"match", input:"A glossary"}] :
        Array.from({length:3}, (_, i) => ({id:String(i+offset), input:"Passage "+(offset+i+1)}));
      return new Response(JSON.stringify({items, total:filtered ? 1 : 1665, case_count:1665, full_access:true, topics:[], sample_count:3}));
    }));
    mockOverview([evaluationFixture]);
    page(<PlatformLeaderboards />, "/leaderboards");
    await user.click(await screen.findByRole("button", {name:/^Examples/}));
    expect(await screen.findByText("Passage 1")).toBeVisible();
    expect(screen.queryByText("Passage 2")).toBeNull();
    await user.click(screen.getByRole("button", {name:"Next example"}));
    expect(screen.getByText("Passage 2")).toBeVisible();
    await user.type(screen.getByRole("spinbutton"), "1665");
    await user.click(screen.getByRole("button", {name:"Show example"}));
    expect(await screen.findByText("Passage 1665")).toBeVisible();
    expect(screen.getByRole("button", {name:"Next example"})).toBeDisabled();
    await user.click(screen.getByText("Search examples"));
    await user.type(screen.getByRole("searchbox", {name:"Search examples"}), "glossary{Enter}");
    expect(await screen.findByText("A glossary")).toBeVisible();
    await user.click(screen.getByRole("button", {name:"Clear"}));
    expect(await screen.findByText("Passage 1")).toBeVisible();
  });

  it("shows two selected answers at a time and resets details on the next question", async () => {
    const user = userEvent.setup();
    mockOverview([blindAiEvaluationFixture]);
    vi.stubGlobal("fetch", vi.fn(async (url: string) => new Response(JSON.stringify(
      url.includes("case_id=") ? {answers:["A","B","C"].map(id => ({model_id:id,output:"Answer "+id})),comparisons:[]} :
      {items:[{id:"1",input:"First"},{id:"2",input:"Second"}],total:2,case_count:50,full_access:false,topics:[],sample_count:2}
    ))));
    page(<PlatformLeaderboards />, "/leaderboards");
    await user.click(await screen.findByRole("button", {name:/^Questions/}));
    await user.click(await screen.findByRole("button", {name:"Answers and judging"}));
    await user.click(await screen.findByText("Compare answers (3)"));
    expect(screen.getByText("Answer A")).toBeVisible();
    expect(screen.queryByText("Answer C")).toBeNull();
    await user.selectOptions(screen.getByLabelText("Model 2"), "2");
    expect(screen.getByText("Answer C")).toBeVisible();
    await user.click(screen.getByRole("button", {name:"Next question"}));
    expect(screen.getByText("Second")).toBeVisible();
    expect(screen.queryByText("Answer A")).toBeNull();
  });

  it.each([true, false])("opens script inputs and links the dataset (inline samples %s)", async (inline) => {
    mockOverview([{ ...evaluationFixture, methods: ["script"], best_value: null,
      top_performing: { ...evaluationFixture.top_performing!, method: "script" } }]);
    const path = "/challenges/test-benchmark/download/dataset";
    vi.spyOn(challengeApi, "getChallenges").mockResolvedValue({
      data: [{ id: "test-benchmark", dataset_download_url: path } as Challenge], message: "", success: true,
    });
    const items = inline ? [{ id: "clip1", input: { domain: "Teaching", audio_len: 11 } }] : [];
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      items, total: items.length, case_count: items.length, topics: [], sample_count: items.length, full_access: false,
    }))));
    const user = userEvent.setup();
    page(<PlatformLeaderboards />, "/leaderboards");
    await user.click(await screen.findByRole("button", { name: /^Examples/ }));
    expect(await screen.findByRole("link", { name: /Download dataset/ })).toHaveAttribute("href", apiUrl(path));
    expect(screen.getByText(inline ? /Audio length · 11 s/ : /No examples are available/)).toBeVisible();
  });

  it.each([
    ["Leaderboards", <PlatformLeaderboards />, "/leaderboards"],
  ])("keeps the rest of %s when one card's examples cannot be shown", async (_, children, route) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const other = { ...evaluationFixture, id: "other", name: "Another test" };
    mockOverview([evaluationFixture, other]);
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [evaluationFixture, other], total: 2 });
    vi.stubGlobal("fetch", vi.fn(async () => new Response(JSON.stringify({
      items: [{ id: "1", input: "Text", topic: { unexpected: "object" } }],
      total: 1, case_count: 1, topics: [], sample_count: 1, full_access: true,
    }))));
    const user = userEvent.setup();
    page(children, route);
    await user.click((await screen.findAllByRole("button", { name: /^Examples/ }))[0]);
    expect(await screen.findByText("Something went wrong")).toBeVisible();
    expect(screen.getByRole("heading", { name: evaluationFixture.name })).toBeVisible();
    expect(screen.getByRole("heading", { name: other.name })).toBeVisible();
    await user.click(screen.getAllByRole("button", { name: "Leaderboard" })[0]);
    expect(screen.queryByText("Something went wrong")).not.toBeInTheDocument();
  });

  it("keeps the other cards when one card cannot be shown", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const broken = { ...evaluationFixture, id: "broken", name: { unexpected: "object" } as unknown as string };
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [broken, evaluationFixture], total: 2 });
    page(<FindAI />, "/find");
    expect(await screen.findByRole("heading", { name: evaluationFixture.name })).toBeVisible();
    expect(screen.getByText("Something went wrong")).toBeVisible();
  });

  it("opens the questions tab from the evaluation card and shows only the returned public sample", async () => {
    mockOverview();
    const user = userEvent.setup();
    vi.stubGlobal("fetch", vi.fn(async (url: string) => {
      if (url.includes("/evidence?")) {
        return new Response(JSON.stringify({
          items: [{id:"sample1",input:"A public sample question",topic:"logic"}],
          total:1,case_count:50,topics:["logic"],full_access:false,sample_count:1,
          dataset_version:1,references_available:true,
        }),{status:200});
      }
      throw new Error("Unexpected request: "+url);
    }));
    page(<PlatformLeaderboards />, "/leaderboards");
    const card = await screen.findByRole("region", {name: `${blindAiEvaluationFixture.name}, AI grading leaderboard`});
    await user.click(within(card).getByRole("button",{name:/^Questions/}));
    expect(await within(card).findByText("A public sample question")).toBeVisible();
    expect(card).toHaveAttribute("data-expanded","true");
    expect(card).toHaveClass("md:col-span-2");
    const other = screen.getByRole("region", {name: `${referenceAiEvaluationFixture.name}, AI grading leaderboard`});
    expect(other).toBeVisible();
    expect(within(other).getByRole("button", {name:/^Leaderboard$/})).toHaveAttribute("aria-pressed","true");
    expect(screen.queryByRole("button",{name:"All tests"})).not.toBeInTheDocument();
    expect(new URLSearchParams(screen.getByTestId("location").textContent ?? "").get("evaluation")).toBeNull();
    expect(screen.getByText(/Showing 1 public sample of 50/)).toBeVisible();
    await user.click(screen.getByRole("button",{name:"Sign in to view all 50 questions"}));
    expect(auth.login).toHaveBeenCalled();
    await user.click(within(card).getByRole("button",{name:"Methodology"}));
    expect(await within(card).findByRole("heading",{name:"Methodology"})).toBeVisible();
    expect(card).toHaveAttribute("data-expanded","true");
    expect(other).toBeVisible();
    await user.click(within(card).getByRole("button",{name:/^Leaderboard$/}));
    expect(card).toHaveAttribute("data-expanded","false");
    expect(within(card).getByRole("table")).toBeVisible();
    expect(within(card).getAllByRole("row")).toHaveLength(4);
    await user.click(within(card).getByRole("button",{name:"Expand card"}));
    expect(card).toHaveAttribute("data-expanded","true");
    await waitFor(() => expect(within(card).getAllByRole("row")).toHaveLength(16));
    expect(other).toBeVisible();
    await user.click(within(card).getByRole("button",{name:"Collapse card"}));
    expect(card).toHaveAttribute("data-expanded","false");
    expect(within(card).getAllByRole("row")).toHaveLength(4);
  });

  it("keeps other cards visible when opening a previously shared questions link", async () => {
    mockOverview();
    vi.stubGlobal("fetch",vi.fn(async (url:string) => {
      if (url.includes("/evidence?")) return new Response(JSON.stringify({
        items:[{id:"sample1",input:"A public sample question",topic:"logic"}],
        total:1,case_count:50,topics:["logic"],full_access:false,sample_count:1,references_available:true,
      }),{status:200});
      throw new Error("Unexpected request: "+url);
    }));
    page(<PlatformLeaderboards />, `/leaderboards?evaluation=${blindAiEvaluationFixture.id}&method=ai&tab=questions`);
    const card = await screen.findByRole("region",{name:`${blindAiEvaluationFixture.name}, AI grading leaderboard`});
    expect(await within(card).findByText("A public sample question")).toBeVisible();
    expect(screen.getByRole("region",{name:`${referenceAiEvaluationFixture.name}, AI grading leaderboard`})).toBeVisible();
  });
});
