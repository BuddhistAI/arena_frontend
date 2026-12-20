import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AiRunLauncher from "./AiRunLauncher";
import { contributionsApi } from "../../api/contributions";
import { platformApi } from "../../api/platform";
import { evaluationFixture, optionsFixture } from "../../test/platformFixtures";
import type { AiRunEstimate, ManagedEvaluation } from "../../types/contributions";

vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => ({ currentUser: { id: "test-owner" }, isAuthenticated: true }) }));

const evaluation: ManagedEvaluation = {
  ...evaluationFixture, status: "published", can_manage: true,
  methods: ["ai"], model_ids: Array.from({ length: 15 }, (_, i) => `test/model-${i}`),
  judge_model_ids: ["test/judge"], reference_mode: "blind", rubric: "Prefer accurate answers.",
  prompt: "Answer carefully.", dataset_version: 1, dataset_case_count: 50,
};
const estimate: AiRunEstimate = {
  unique_answers: 750, cached_answers: 0, total_pairs: 400,
  estimated_candidate_cost_usd: 0.25, estimated_judge_cost_usd: 0.5, estimated_total_usd: 0.75,
};
function show(currentEvaluation = evaluation) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false }, mutations: { retry: false } } });
  const onQueued = vi.fn();
  render(<QueryClientProvider client={client}><MemoryRouter><AiRunLauncher evaluation={currentEvaluation} onQueued={onQueued} /></MemoryRouter></QueryClientProvider>);
  return onQueued;
}

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Unexpected network request")));
  vi.spyOn(platformApi, "options").mockResolvedValue(optionsFixture);
  vi.spyOn(contributionsApi, "availableModels").mockResolvedValue({ models: [] });
  vi.spyOn(contributionsApi, "reusableRuns").mockResolvedValue([]);
});

describe("paid AI run controls", () => {
  it("guides an owner to accepted questions or examples before estimating or launching an empty run", async () => {
    const estimates = vi.spyOn(contributionsApi, "estimateRun");
    const create = vi.spyOn(contributionsApi, "createRun");
    show({ ...evaluation, question_count: 0, dataset_case_count: 0 });
    expect(await screen.findByRole("link", { name: "Add questions or examples" })).toHaveAttribute("href", `/studio?evaluation=${evaluation.id}&action=contribute`);
    expect(screen.queryByRole("button", { name: "Start AI grading" })).not.toBeInTheDocument();
    expect(estimates).not.toHaveBeenCalled();
    expect(create).not.toHaveBeenCalled();
    expect(contributionsApi.availableModels).not.toHaveBeenCalled();
  });
  it("cannot launch using an estimate for a previous spending cap", async () => {
    const user = userEvent.setup();
    let resolveFirst!: (value: AiRunEstimate) => void;
    let resolveCurrent!: (value: AiRunEstimate) => void;
    const estimates = vi.spyOn(contributionsApi, "estimateRun")
      .mockImplementationOnce(() => new Promise(resolve => { resolveFirst = resolve; }))
      .mockImplementationOnce(() => new Promise(resolve => { resolveCurrent = resolve; }));
    const create = vi.spyOn(contributionsApi, "createRun").mockResolvedValue({ id: "new-run", evaluation_id: evaluation.id, status: "queued", budget_usd: 2, created_at: "2026-12-15T00:00:00Z" });
    show();
    const start = screen.getByRole("button", { name: "Start AI grading" });
    expect(start).toBeDisabled();
    await waitFor(() => expect(estimates).toHaveBeenCalledOnce(), { timeout: 2500 });
    await user.clear(screen.getByLabelText("Maximum spend (USD)"));
    await user.type(screen.getByLabelText("Maximum spend (USD)"), "2");
    await act(async () => resolveFirst(estimate));
    expect(start).toBeDisabled();
    await waitFor(() => expect(estimates).toHaveBeenCalledTimes(2), { timeout: 2500 });
    expect(estimates.mock.calls[1][1].budget_usd).toBe(2);
    await act(async () => resolveCurrent(estimate));
    await waitFor(() => expect(start).toBeEnabled());
    await user.click(start);
    expect(create.mock.calls[0][1]).toEqual(expect.objectContaining({ budget_usd: 2, reference_mode: "blind", request_id: expect.any(String) }));
  });

  it("preserves paired comparisons and the request identity after an uncertain submission", async () => {
    const user = userEvent.setup();
    vi.spyOn(contributionsApi, "estimateRun").mockResolvedValue({ ...estimate, cached_answers: 750, estimated_candidate_cost_usd: 0, estimated_total_usd: 0.5 });
    vi.mocked(contributionsApi.reusableRuns).mockResolvedValue([{ id: "source-run", evaluation_id: "blind-evaluation", evaluation_name: "Blind study", created_at: "2026-12-15T00:00:00Z", answer_count: 750, expected_answers: 750, total_pairs: 400, reference_mode: "blind" }]);
    const create = vi.spyOn(contributionsApi, "createRun")
      .mockRejectedValueOnce(new Error("Connection interrupted; the request might have been accepted."))
      .mockResolvedValueOnce({ id: "paired-run", evaluation_id: evaluation.id, status: "queued", budget_usd: 1, created_at: "2026-12-15T00:00:00Z" });
    const onQueued = show();
    await user.click(screen.getByRole("button", { name: /With reference answers/ }));
    await user.click(screen.getByRole("checkbox", { name: /Reuse model answers from a previous run/ }));
    await screen.findByRole("option", { name: /Blind study/ });
    await user.selectOptions(screen.getByLabelText("Compatible answer set"), "source-run");
    expect(screen.getByLabelText("Maximum comparisons")).toHaveValue(400);
    expect(screen.getByLabelText("Maximum comparisons")).toBeDisabled();
    expect(screen.getByRole("checkbox", { name: /Cover every question and model/ })).toBeChecked();
    const start = screen.getByRole("button", { name: "Start AI grading" });
    await waitFor(() => expect(start).toBeEnabled(), { timeout: 2500 });
    await user.click(start);
    await screen.findByText(/Connection interrupted/);
    await user.click(start);
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2));
    const first = create.mock.calls[0][1];
    expect(first).toEqual(expect.objectContaining({ source_run_id: "source-run", max_pairs: 400, generate_all_answers: true, reference_mode: "reference" }));
    expect(create.mock.calls[1][1].request_id).toBe(first.request_id);
    await waitFor(() => expect(onQueued).toHaveBeenCalledOnce());
  });
});

it("offers independent priced voters and estimates using the selected judge", async () => {
  const user = userEvent.setup();
  const models = ["test/model-0", "custom/new-voter", "custom/unbounded"].map(id => ({
    id, name:id, provider:id.startsWith("custom")?"Configured":"OpenRouter",
    prompt_price_per_million:id==="custom/unbounded"?null:"1", completion_price_per_million:"3", released_at:"2026-01-01",
  }));
  vi.mocked(contributionsApi.availableModels).mockResolvedValue({models});
  const estimates = vi.spyOn(contributionsApi, "estimateRun").mockResolvedValue(estimate);
  show({...evaluation, judge_model_ids:[]});
  const picker = await screen.findByRole("combobox", {name:"Judge models for AI grading"});
  await user.click(picker);
  expect(screen.getAllByRole("option")).toHaveLength(1);
  await user.keyboard("new-voter{Enter}");
  await waitFor(() => expect(estimates).toHaveBeenCalledWith(evaluation.id, expect.objectContaining({
    judge_model_ids:["custom/new-voter"]
  })), {timeout:3000});
});
