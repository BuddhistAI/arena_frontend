import "../../i18n";
import { describe, expect, it } from "vitest";
import type { ManagedEvaluation } from "../../types/contributions";
import { completedAiResultFixture, evaluationFixture, ongoingHumanResultFixture } from "../../test/platformFixtures";
import { nextStep, nextStepLink, nextStepSummary } from "./nextStep";

const draft: ManagedEvaluation = {
  ...evaluationFixture, status: "draft", can_manage: true, methods: ["human"],
  model_ids: ["test/alpha", "test/beta"], judge_model_ids: [], prompt: "Answer carefully.",
  result_summary: null,
} as ManagedEvaluation;

describe("nextStep", () => {
  it("lists what a draft still lacks, then offers to publish it", () => {
    const lacking = nextStep({ ...draft, model_ids: ["test/alpha"], configurations: undefined });
    expect(lacking).toEqual({ kind: "setup", needs: [expect.stringMatching(/at least two participants/)] });
    expect(nextStepSummary(lacking)).toBe("Next: finish setup");
    expect(nextStepLink(draft, lacking)).toEqual({ to: `/studio?evaluation=${draft.id}&action=manage`, label: "Continue setup" });
    expect(nextStep(draft)).toEqual({ kind: "publish" });
  });

  it("counts votes while people are voting, with how far the least-voted AI has to go", () => {
    const voting = nextStep({
      ...draft, status: "published",
      result_summary: { ...ongoingHumanResultFixture, comparison_count: 3, least_votes: 1, minimum_votes_per_model: 10 },
    });
    expect(voting).toEqual({ kind: "votes", votes: 3, least: 1, target: 10 });
    expect(nextStepSummary(voting)).toBe("Waiting for votes: 1 of 10 for every AI");
    expect(nextStepSummary({ kind: "votes", votes: 1 })).toBe("1 vote so far");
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
});
