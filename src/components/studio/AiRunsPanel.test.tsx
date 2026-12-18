import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import AiRunsPanel from "./AiRunsPanel";
import { contributionsApi } from "../../api/contributions";
import { evaluationFixture } from "../../test/platformFixtures";
import type { AiComparison, AiEvaluationRun } from "../../types/contributions";

vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => ({ currentUser: { id: "test-reader" }, isAuthenticated: true }) }));

it.each(["length", "stop"])("explains an explicit no-answer outcome (%s) without inventing model text", async (finishReason) => {
  const run: AiEvaluationRun = {
    id: "test-outcome-run", evaluation_id: evaluationFixture.id, status: "completed",
    budget_usd: 1, spent_usd: 0.03, cost_complete: true,
    created_at: "2026-12-15T00:00:00Z", answer_count: 2, expected_answers: 2,
    visible_answer_count: 0, no_visible_answer_count: 1,
    comparisons: [{
      id: "outcome-comparison", sequence: 1, input_id: "outcome-input",
      input_text: "Synthetic question", model_a: "test/alpha", model_b: "test/beta",
      output_a: "", output_b: "", status: "completed", judgements: [],
      usage_a: { outcome: "no_visible_answer", outcome_policy: "buddhist-ai-candidate-outcomes-v1", finish_reason: finishReason },
      // The other empty response is an older record without outcome metadata.
    }],
  };
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network request")));
  vi.spyOn(contributionsApi, "runs").mockResolvedValue([run]);
  vi.spyOn(contributionsApi, "run").mockResolvedValue(run);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[`/studio?run=${run.id}`]}><AiRunsPanel evaluation={evaluationFixture} /></MemoryRouter></QueryClientProvider>);
  const user = userEvent.setup();
  await user.click(await screen.findByText("Comparison 1"));
  const outcome = within(screen.getByRole("note"));
  expect(outcome.getByText("No visible answer produced")).toBeVisible();
  if (finishReason === "length") expect(outcome.getByText("Token limit reached")).toBeVisible();
  else expect(screen.queryByText("Token limit reached")).not.toBeInTheDocument();
  expect(screen.getByText("No response recorded.")).toBeVisible();
  expect(screen.getByText(/2 of 2 model responses · 1 with no visible answer/)).toBeVisible();
});

it("distinguishes charged invalid responses from a judge's actual both-poor verdict", async () => {
  const run: AiEvaluationRun = {
    id: "test-audit-run", evaluation_id: evaluationFixture.id, status: "failed",
    budget_usd: 1, spent_usd: 0.03, cost_complete: true,
    created_at: "2026-12-15T00:00:00Z", judge_model_ids: ["test/judge"],
    completed_pairs: 1, failed_pairs: 2, total_pairs: 3,
    comparisons: [null, "both_worst", "unexpected"].map((verdict, index) => ({
      id: `comparison-${index}`, sequence: index + 1, input_id: `input-${index}`,
      input_text: "Synthetic question", model_a: "test/alpha", model_b: "test/beta",
      output_a: "First answer", output_b: "Second answer",
      status: verdict === "both_worst" ? "completed" : "failed",
      judgements: [{
        judge_model_id: "test/judge", order: ["a", "b"] as ["a", "b"],
        // Include an unexpected API value to verify the runtime fallback.
        verdict: verdict as AiComparison["judgements"][number]["verdict"],
        reason: verdict === "both_worst" ? "Neither answer met the criteria." : "Invalid judge response",
        usage: { cost_usd: "0.01" },
      }],
    })),
  };
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network request")));
  vi.spyOn(contributionsApi, "runs").mockResolvedValue([run]);
  vi.spyOn(contributionsApi, "run").mockResolvedValue(run);
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(<QueryClientProvider client={client}><MemoryRouter initialEntries={[`/studio?run=${run.id}`]}><AiRunsPanel evaluation={evaluationFixture} /></MemoryRouter></QueryClientProvider>);
  const user = userEvent.setup();
  await screen.findByText("Recorded comparisons");
  for (const index of [1, 2, 3]) await user.click(screen.getByText(`Comparison ${index}`));
  expect(screen.getByText(/\$0\.03.*spent/)).toBeVisible();
  const invalid = screen.getAllByText("test/judge: No valid verdict");
  expect(invalid).toHaveLength(2);
  for (const label of invalid) expect(label).toBeVisible();
  expect(screen.getByText("test/judge: Both poor")).toBeVisible();
});
