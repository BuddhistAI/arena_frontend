import "../../i18n";
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { EvaluationResultStatus } from "./EvaluationResultStatus";
import { completedAiResultFixture, ongoingHumanResultFixture } from "../../test/platformFixtures";

describe("evaluation result status and date", () => {
  it("shows the completed study's actual date, complete comparisons, and coverage", () => {
    const { container } = render(<EvaluationResultStatus summary={completedAiResultFixture} method="ai" />);
    expect(screen.getByText("Completed", { exact: true })).toBeVisible();
    expect(screen.getByText("15 models · 50 items · 400/400 comparisons")).toBeVisible();
    const date = container.querySelector("time");
    expect(date).toHaveAttribute("datetime", "2026-12-14T22:30:00Z");
    expect(date?.parentElement).toHaveTextContent("Evaluated");
    expect(date).toHaveAttribute("title");
  });

  it("labels open human voting with its last vote rather than completed", () => {
    const { container } = render(<EvaluationResultStatus summary={ongoingHumanResultFixture} method="human" />);
    expect(screen.getByText("Voting open")).toBeVisible();
    expect(container.querySelector("time")?.parentElement).toHaveTextContent("Last vote");
    expect(screen.getByText("2 models · 20 items · 1 vote")).toBeVisible();
    expect(screen.queryByText("Completed", { exact: true })).not.toBeInTheDocument();
  });

  it("shows a closed one-vote study as insufficient and retains the vote date", () => {
    render(<EvaluationResultStatus summary={{
      ...ongoingHumanResultFixture, status: "incomplete", minimum_votes_per_model: 10, least_votes: 1,
    }} />);
    expect(screen.getByText("Insufficient votes")).toBeVisible();
    expect(screen.getByText("Voting closed. Votes per model: 1 of 10 needed")).toBeVisible();
    expect(screen.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "1");
    expect(screen.getByText(/Last vote/)).toBeVisible();
    expect(screen.queryByText("Completed")).not.toBeInTheDocument();
  });

  it("shows how far voting is from a ranking", () => {
    render(<EvaluationResultStatus summary={{
      ...ongoingHumanResultFixture, status: "not_started", evaluated_at: null, has_results: false,
      minimum_votes_per_model: 10, least_votes: 0,
    }} method="human" />);
    expect(screen.getByText("Votes per model: 0 of 10 needed")).toBeVisible();
    expect(screen.getByRole("progressbar", { name: "The model with the fewest votes has 0. Each model needs 10 for a final ranking." })).toBeVisible();
  });

  it("distinguishes partial results from a completed evaluation", () => {
    render(<EvaluationResultStatus summary={{ ...completedAiResultFixture, status: "incomplete", completed_count: 120, comparison_count: 120 }} />);
    expect(screen.getByText("Partial results")).toBeVisible();
    expect(screen.getByText(/120\/400 comparisons/)).toBeVisible();
    expect(screen.queryByText("Completed", { exact: true })).not.toBeInTheDocument();
  });

  it.each([
    ["in_progress", "In progress"],
    ["failed", "Run failed"],
    ["cancelled", "Cancelled"],
  ] as const)("does not invent completed results for a %s run", (status, label) => {
    const { container } = render(<EvaluationResultStatus summary={{
      ...completedAiResultFixture, status, evaluated_at: null, has_results: false,
      entry_count: 0, comparison_count: 0, completed_count: 0,
    }} />);
    expect(screen.getByText(label)).toBeVisible();
    expect(screen.getByText("No completed results yet")).toBeVisible();
    expect(container.querySelector("time")).toBeNull();
    expect(screen.queryByText("Completed", { exact: true })).not.toBeInTheDocument();
  });

  it("clearly identifies an evaluation that has not started", () => {
    render(<EvaluationResultStatus summary={{
      ...completedAiResultFixture, status: "not_started", evaluated_at: null,
      has_results: false, entry_count: 0, comparison_count: 0, completed_count: 0,
    }} />);
    expect(screen.getByText("Not started")).toBeVisible();
    // The status says it: no separate "not evaluated yet" date line.
    expect(screen.queryByText("Not evaluated yet")).not.toBeInTheDocument();
  });

  it.each([null, "not-a-date"])("does not fabricate a scoring date for historical or invalid metadata (%s)", (evaluated_at) => {
    const { container } = render(<EvaluationResultStatus summary={{
      ...completedAiResultFixture, method: "script", date_kind: "scored", evaluated_at,
      entry_count: 1, comparison_count: null, completed_count: null, total_count: null,
    }} method="script" />);
    expect(screen.getByText("Completed", { exact: true })).toBeVisible();
    expect(screen.getByText("Evaluation date not recorded")).toBeVisible();
    expect(screen.getByText("1 submission · 50 items")).toBeVisible();
    expect(container.querySelector("time")).toBeNull();
  });

  it("labels a recorded script completion timestamp as Scored", () => {
    const { container } = render(<EvaluationResultStatus summary={{
      ...completedAiResultFixture, method: "script", date_kind: "scored",
      comparison_count: null, completed_count: null, total_count: null,
    }} method="script" />);
    expect(container.querySelector("time")?.parentElement).toHaveTextContent("Scored");
    expect(screen.getByText("15 submissions · 50 items")).toBeVisible();
  });

  it("does not reuse an AI completion summary on a human leaderboard", () => {
    const { container } = render(<EvaluationResultStatus summary={completedAiResultFixture} method="human" />);
    expect(screen.getByText("Status not recorded")).toBeVisible();
    expect(screen.getByText("Evaluation date not recorded")).toBeVisible();
    expect(screen.queryByText("Completed", { exact: true })).not.toBeInTheDocument();
    expect(screen.queryByText(/400\/400/)).not.toBeInTheDocument();
    expect(container.querySelector("time")).toBeNull();
  });

  it("keeps missing result metadata unknown instead of inferring completion", () => {
    const { container } = render(<EvaluationResultStatus summary={null} method="ai" />);
    expect(screen.getByText("Status not recorded")).toBeVisible();
    expect(screen.getByText("Evaluation date not recorded")).toBeVisible();
    expect(container.querySelector("time")).toBeNull();
  });

  it("does not expose private status, dates, or evidence counts to a restricted viewer", () => {
    const { container } = render(<EvaluationResultStatus summary={completedAiResultFixture} canViewResults={false} />);
    expect(screen.getByText("Team results")).toBeVisible();
    expect(screen.queryByText("Completed", { exact: true })).not.toBeInTheDocument();
    expect(screen.queryByText(/400\/400/)).not.toBeInTheDocument();
    expect(container.querySelector("time")).toBeNull();
  });
});
