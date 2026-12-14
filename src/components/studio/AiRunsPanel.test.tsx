import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, it, vi } from "vitest";
import AiRunsPanel from "./AiRunsPanel";
import { contributionsApi } from "../../api/contributions";
import { evaluationFixture } from "../../test/platformFixtures";
import type { AiComparison, AiEvaluationRun } from "../../types/contributions";

vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => ({ currentUser: { id: "test-reader" }, isAuthenticated: true }) }));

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
