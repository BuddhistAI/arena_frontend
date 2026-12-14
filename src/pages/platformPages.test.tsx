import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, useLocation } from "react-router-dom";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import FindAI from "./FindAI";
import EvaluateAI from "./EvaluateAI";
import PlatformLeaderboards from "./PlatformLeaderboards";
import { platformApi } from "../api/platform";
import { evaluationFixture, leaderboardFixture, optionsFixture } from "../test/platformFixtures";

const auth = vi.hoisted(() => ({ isAuthenticated: false, isLoading: false, currentUser: null, getToken: vi.fn().mockResolvedValue(null), login: vi.fn(), logout: vi.fn(), error: null }));
vi.mock("../auth/use-auth-hook", () => ({ useAuth: () => auth }));

function Location() { return <output data-testid="location">{useLocation().search}</output>; }
function page(children: ReactNode, route: string) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  return render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[route]}>{children}<Location /></MemoryRouter></QueryClientProvider>);
}

beforeEach(() => {
  auth.isAuthenticated = false;
  auth.isLoading = false;
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network call in test")));
  vi.spyOn(platformApi, "options").mockResolvedValue(optionsFixture);
  vi.spyOn(platformApi, "evaluations").mockResolvedValue({ items: [evaluationFixture], total: 1 });
  vi.spyOn(platformApi, "discovery").mockResolvedValue({ items: [evaluationFixture], total: 1 });
  vi.spyOn(platformApi, "evaluation").mockResolvedValue(evaluationFixture);
  vi.spyOn(platformApi, "leaderboard").mockResolvedValue(leaderboardFixture);
});

describe("Find AI", () => {
  it("shows incomplete billing visibly and suppresses stale value and average-cost claims", async () => {
    const note = "Average response costs and Best value are unavailable until billing for the run that generated these answers is confirmed complete.";
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{
      ...evaluationFixture, cost_note: note,
      recommendation_note: `${note} ${evaluationFixture.recommendation_note}`,
      top_performing: { ...evaluationFixture.top_performing!, method: "ai" },
      best_value: { ...evaluationFixture.best_value!, method: "ai" },
    }], total: 1 });
    page(<FindAI />, "/find?method=ai");
    expect(await screen.findByText("Test model Alpha")).toBeVisible();
    expect(screen.getByText("Awaiting complete billing")).toBeVisible();
    expect(screen.getByText("Unavailable")).toBeVisible();
    expect(screen.getByText(note)).toBeVisible();
    expect(document.body.textContent?.split(note)).toHaveLength(2);
    expect(screen.queryByText("Test model Beta")).not.toBeInTheDocument();
    expect(screen.queryByText(/^\$/)).not.toBeInTheDocument();
  });
  it("shows model and skill recommendations for the exact selected context", async () => {
    page(<FindAI />, "/find?input_language=bo&output_language=en&tag=Madhyamaka");
    expect(await screen.findByText("Test model Alpha")).toBeInTheDocument();
    expect(screen.getByText("Test model Beta")).toBeInTheDocument();
    expect(screen.getByText("with Test translation skill")).toBeInTheDocument();
    expect(screen.getByText("Top performing")).toBeInTheDocument();
    expect(screen.getByText("Best value")).toBeInTheDocument();
    expect(platformApi.discovery).toHaveBeenCalledWith(expect.objectContaining({ input_language: "bo", output_language: "en", tags: ["Madhyamaka"] }), expect.any(AbortSignal), false);
  });
  it.each(["human", "ai"] as const)("shows each %s pick's actual vote count and flags a one-vote result", async (method) => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{
      ...evaluationFixture,
      top_performing: { ...evaluationFixture.top_performing!, method, sample_count: 1 },
      best_value: { ...evaluationFixture.best_value!, method, sample_count: 10 },
    }], total: 1 });
    page(<FindAI />, "/find");
    await screen.findByText("Test model Alpha");
    const top = within(screen.getByRole("region", { name: `Top performing in ${evaluationFixture.name}` }));
    expect(top.getByText("Based on 1 vote")).toBeInTheDocument();
    expect(top.getByText("Early result")).toBeInTheDocument();
    expect(top.getByText("Few votes so far; the ranking may change.")).toBeInTheDocument();
    const value = within(screen.getByRole("region", { name: `Best value in ${evaluationFixture.name}` }));
    expect(value.getByText("Based on 10 votes")).toBeInTheDocument();
    expect(value.queryByText("Early result")).not.toBeInTheDocument();
    expect(screen.queryByText(/1 votes/)).not.toBeInTheDocument();
  });
  it("does not infer a pick's missing vote count from the evaluation's battle count", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{
      ...evaluationFixture,
      top_performing: { ...evaluationFixture.top_performing!, sample_count: null },
      best_value: null,
    }], total: 1 });
    page(<FindAI />, "/find");
    expect(await screen.findByText("Vote count not reported")).toBeInTheDocument();
    expect(screen.getByText("Test model Alpha")).toBeInTheDocument();
    expect(screen.queryByText(/^Based on \d+ votes?$/)).not.toBeInTheDocument();
    expect(screen.queryByText("Early result")).not.toBeInTheDocument();
  });
  it("keeps script case counts separate from votes", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [{
      ...evaluationFixture,
      top_performing: { ...evaluationFixture.top_performing!, method: "script", sample_count: 1 },
      best_value: null,
    }], total: 1 });
    page(<FindAI />, "/find");
    expect(await screen.findByText("1 scored case for the top model")).toBeInTheDocument();
    expect(screen.queryByText(/^Based on \d+ votes?$/)).not.toBeInTheDocument();
    expect(screen.queryByText("Early result")).not.toBeInTheDocument();
  });
  it("does not invent a recommendation when the selected task has no evidence", async () => {
    vi.mocked(platformApi.discovery).mockResolvedValue({ items: [], total: 0 });
    page(<FindAI />, "/find?input_language=bo&output_language=en&tag=Madhyamaka&method=ai&q=translation");
    expect(await screen.findByText("No ranked tasks match this selection")).toBeInTheDocument();
    expect(screen.queryByText("Test model Alpha")).not.toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Create an evaluation" }).getAttribute("href")).toContain("input_language=bo");
    const explore = new URL(screen.getByRole("link", { name: "Explore evaluations" }).getAttribute("href")!, "https://example.org");
    expect(explore.pathname).toBe("/evaluate");
    expect(Object.fromEntries(explore.searchParams)).toEqual({ input_language: "bo", output_language: "en", tag: "Madhyamaka", method: "ai", q: "translation" });
  });
  it("resolves same-language Q&A filters before requesting rankings", async () => {
    const user = userEvent.setup();
    page(<FindAI />, "/find");
    await screen.findByText("Test model Alpha");
    await user.selectOptions(screen.getByRole("combobox", { name: "Input language" }), "en");
    await user.selectOptions(screen.getByRole("combobox", { name: "Output language" }), "same");
    await waitFor(() => expect(platformApi.discovery).toHaveBeenLastCalledWith(expect.objectContaining({ input_language: "en", output_language: "en" }), expect.any(AbortSignal), false));
    expect(screen.getByTestId("location")).toHaveTextContent("output_language=same");
  });
});

it("keeps all three evaluation methods visible and changes the requested method", async () => {
  const user = userEvent.setup();
  page(<EvaluateAI />, "/evaluate");
  expect(await screen.findByText("Translation test evaluation")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^Human voting/ })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^AI voting/ })).toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: /^Script scoring/ }));
  await waitFor(() => expect(platformApi.evaluations).toHaveBeenLastCalledWith(expect.objectContaining({ method: "script" }), expect.any(AbortSignal), false));
});

describe("scoped leaderboards", () => {
  it.each([false, true])("uses confirmed candidate billing (%s) for averages and value badges", async (complete) => {
    const note = "Average response costs and Best value are unavailable until billing for the run that generated these answers is confirmed complete.";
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
    expect(await screen.findByText("Test model Alpha")).toBeVisible();
    const table = within(screen.getByRole("table"));
    if (complete) {
      expect(table.getByText("Best value")).toBeVisible();
      expect(table.getAllByText(/^\$/)).toHaveLength(2);
      expect(screen.getByText("Averages use successful provider responses; failed attempts and judging are excluded.")).toBeVisible();
    } else {
      expect(table.queryByText("Best value")).not.toBeInTheDocument();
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
    expect(await screen.findByText("Test model Alpha")).toBeInTheDocument();
    const table = within(screen.getByRole("table"));
    expect(table.queryByText(submissionId)).not.toBeInTheDocument();
    expect(table.getByText("test/beta")).toBeInTheDocument();
  });
  it("keeps unmeasured cost last in both cost sort directions", async () => {
    const user = userEvent.setup();
    page(<PlatformLeaderboards />, "/leaderboards?evaluation=test-evaluation&method=human");
    await screen.findByText("Test model Alpha");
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
    await screen.findByText("Test model Alpha");
    await user.click(screen.getByRole("button", { name: "Script scoring" }));
    expect(await screen.findByRole("button", { name: "Character error rate" })).toBeInTheDocument();
    expect(screen.getByText("Lower is better")).toBeInTheDocument();
    expect(platformApi.leaderboard).toHaveBeenLastCalledWith("test-evaluation", "script", expect.any(AbortSignal), false, null);
  });
  it("does not request or render team rankings for an unauthorized viewer", async () => {
    const restricted = { ...evaluationFixture, can_view_results: false, result_visibility: "team" as const, top_performing: null, best_value: null };
    vi.mocked(platformApi.evaluations).mockResolvedValue({ items: [restricted], total: 1 });
    vi.mocked(platformApi.evaluation).mockResolvedValue(restricted);
    page(<PlatformLeaderboards />, "/leaderboards?evaluation=test-evaluation");
    expect(await screen.findByText("These results are shared with the team")).toBeInTheDocument();
    expect(platformApi.leaderboard).not.toHaveBeenCalled();
    expect(screen.queryByRole("table")).not.toBeInTheDocument();
  });
});
