import "../../i18n";
import { describe, expect, it } from "vitest";
import type { ManagedEvaluation } from "../../types/contributions";
import { completedAiResultFixture, evaluationFixture, ongoingHumanResultFixture } from "../../test/platformFixtures";
import { nextStep, nextStepLink, nextStepSummary, oneGrading } from "./nextStep";

const draft: ManagedEvaluation = {
  ...evaluationFixture, status: "draft", can_manage: true, methods: ["human"],
  model_ids: ["test/alpha", "test/beta"], judge_model_ids: [], prompt: "Answer carefully.",
  result_summary: null,
} as ManagedEvaluation;

describe("nextStep", () => {
  it("lists what a draft still lacks, then offers to start it", () => {
    const lacking = nextStep({ ...draft, model_ids: ["test/alpha"], configurations: undefined });
    expect(lacking).toEqual({ kind: "setup", needs: [expect.stringMatching(/at least two participants/)] });
    expect(nextStepSummary(lacking)).toBe("Next: finish setup");
    expect(nextStepLink(draft, lacking)).toEqual({ to: `/studio?evaluation=${draft.id}&action=manage`, label: "Continue setup" });
    expect(nextStep(draft)).toEqual({ kind: "publish" });
  });

  it("counts grades while people are grading, with how far the AI with the fewest has to go", () => {
    const voting = nextStep({
      ...draft, status: "published",
      result_summary: { ...ongoingHumanResultFixture, comparison_count: 3, least_votes: 1, minimum_votes_per_model: 10 },
    });
    expect(voting).toEqual({ kind: "votes", votes: 3, least: 1, target: 10 });
    expect(nextStepSummary(voting)).toBe("Waiting for grades: 1 of 10 for every AI");
    expect(nextStepSummary({ kind: "votes", votes: 1 })).toBe("1 grade so far");
  });

  it("points to the results once they are complete, and after the evaluation closes", () => {
    const done = { ...draft, status: "published", methods: ["ai"], result_summary: completedAiResultFixture } as ManagedEvaluation;
    expect(nextStep(done)).toEqual({ kind: "results" });
    expect(nextStepLink(done, { kind: "results" })).toEqual({
      to: `/leaderboards?evaluation=${draft.id}&method=ai`, label: "View results",
    });
    expect(nextStep({ ...done, status: "archived" })).toEqual({ kind: "closed" });
    expect(nextStep({ ...done, result_summary: null })).toEqual({ kind: "aiRun" });
    expect(nextStep({ ...done, methods: ["script"], result_summary: null })).toEqual({ kind: "submissions" });
  });

  it("waits for the AIs first when people and an AI judge grade the same answers, then for both", () => {
    const both = { ...draft, status: "published", methods: ["human", "ai"], shared_answers: true, answers_ready: false, can_view_results: true } as ManagedEvaluation;
    expect(nextStep(both)).toEqual({ kind: "aiRun" });
    expect(nextStepLink(both, { kind: "aiRun" }).to).toBe(`/studio?evaluation=${draft.id}`);
    const people = { method: "human" as const, result_summary: { ...ongoingHumanResultFixture, comparison_count: 3, least_votes: 1, minimum_votes_per_model: 10 } };
    const judge = { method: "ai" as const, result_summary: completedAiResultFixture };
    // One finished way of grading does not finish the test.
    expect(nextStep({ ...both, answers_ready: true, method_results: [people, judge] } as ManagedEvaluation))
      .toEqual({ kind: "votes", votes: 3, least: 1, target: 10 });
    const done = { ...both, answers_ready: true, method_results: [{ ...people, result_summary: { ...people.result_summary, status: "completed", has_results: true } }, judge] } as ManagedEvaluation;
    expect(nextStep(done)).toEqual({ kind: "results" });
    expect(nextStepLink(done, { kind: "results" }).to).toBe(`/leaderboards?evaluation=${draft.id}&method=all`);
  });

  it("accepts one way of grading, or people with an AI judge, and nothing else", () => {
    expect([["human"], ["script"], ["ai", "human"]].map(oneGrading)).toEqual([true, true, true]);
    expect([["human", "script"], ["human", "ai", "script"], []].map(oneGrading)).toEqual([false, false, false]);
  });
});
