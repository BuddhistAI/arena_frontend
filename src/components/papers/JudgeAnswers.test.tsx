import "../../i18n";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { papersApi } from "../../api/papers";
import { paperFixture } from "../../test/platformFixtures";
import type { PaperDetail, PaperJudge } from "../../types/papers";
import { JudgeAnswers } from "./JudgeAnswers";

vi.mock("../../auth/use-auth-hook", () => ({ useAuth: () => ({ isAuthenticated: true, currentUser: { id: "me" } }) }));

const paper = { ...paperFixture({ id: "p", kind: "written", owned: true, question_count: 2 }), questions: [], tests: [] } as PaperDetail;
const START: PaperJudge = { to_grade_first: 0, has_help: false, has_key: true, run: null, judge: null };
const JUDGE: NonNullable<PaperJudge["judge"]> = {
  model_id: "x/judge", name: "Judge One", with_key: false, stale: false, can_use: true, used: false, used_at: null, trial_left: 0, left: 6, own_answers: true, results: null,
  between_people: { pairs: 10, same: 9 }, agreement: { answers: 20, same: 16, milder: 3, stricter: 1, false_correct: 2, people_differ: 1, score_difference: 7.5,
    differences: [{ question: "1", input: "What is emptiness?", answer: "A", text: "Nothing exists.", people: "wrong", people_score: 10, judge: "correct", judge_score: 90, reason: "Clear words." }] },
};
const show = (state: PaperJudge) => {
  vi.spyOn(papersApi, "judge").mockResolvedValue(state);
  return render(<QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}><MemoryRouter><JudgeAnswers paper={paper} /></MemoryRouter></QueryClientProvider>);
};

beforeEach(() => {
  vi.restoreAllMocks();
  vi.spyOn(papersApi, "judgeOptions").mockResolvedValue({ payer: "platform", count: 20, models: [{ id: "x/judge", name: "Judge One", first: true, most_usd: 0.4 }] });
});

describe("JudgeAnswers", () => {
  it("is not there before people have graded enough", async () => {
    const { container } = show({ ...START, to_grade_first: 3 });
    await vi.waitFor(() => expect(papersApi.judge).toHaveBeenCalled());
    await vi.waitFor(() => expect(container).toBeEmptyDOMElement());
  });

  it("tries an AI, with the correct answers only when the owner says so", async () => {
    const user = userEvent.setup();
    const start = vi.spyOn(papersApi, "startJudge").mockResolvedValue(START);
    show(START);
    await user.click(await screen.findByRole("button", { name: "Try an AI judge" }));
    expect(await screen.findByText("For 20 answers that people graded.")).toBeVisible();
    expect(papersApi.judgeOptions).toHaveBeenLastCalledWith("p", "trial", false);
    expect(screen.getByText(/has no help for grading yet/)).toBeVisible();
    await user.click(screen.getByRole("checkbox", { name: "Give the AI judge the correct answers" }));
    expect(await screen.findByText(/help for grading and the correct answers/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Try an AI judge" }));
    expect(start).toHaveBeenCalledWith("p", expect.objectContaining({ purpose: "trial", model_id: "x/judge", with_key: true, max_usd: 0.4 }));
  });

  it("shows the agreement before the judge can be used, and sends what was seen", async () => {
    const user = userEvent.setup();
    const use = vi.spyOn(papersApi, "useJudge").mockResolvedValue(START);
    show({ ...START, judge: JUDGE });
    expect(await screen.findByText("Same verdict as people: 80% (16 of 20 answers)")).toBeVisible();
    expect(screen.getByText("Two people agree with each other: 90% (9 of 10 times).")).toBeVisible();
    expect(screen.getByText("The AI judge called 2 answers correct that people called wrong.")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Let it grade/ })).toBeNull();
    await user.click(screen.getByText("Look at 1 answer where they differ"));
    expect(screen.getByText("People: Wrong, 10 of 100.")).toBeVisible();
    expect(screen.getByText("Clear words.")).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Use this AI judge" }));
    expect(use).toHaveBeenCalledWith("p", { same: 16, answers: 20 });
  });

  it("says that an AI graded, also its own answers, and grades the rest", async () => {
    const user = userEvent.setup();
    const verdicts = { correct: 0.5, partly: 0.25, wrong: 0.25 };
    show({ ...START, judge: { ...JUDGE, can_use: false, used: true, used_at: "2026-12-25T09:00:00", results: { questions: 12, not_compared: [], graded_by: "ai", ais: [{ name: "One", score: 81.5, verdicts, equal_to_first: false }] } } });
    expect(await screen.findByText("Graded by an AI (Judge One), not by people, on 12 questions.")).toBeVisible();
    expect(screen.getByText("81.5 of 100")).toBeVisible();
    expect(screen.getByText(/also graded its own answers/)).toBeVisible();
    await user.click(screen.getByRole("button", { name: "Let it grade 6 more answers" }));
    await vi.waitFor(() => expect(papersApi.judgeOptions).toHaveBeenLastCalledWith("p", "judge", false));
    expect(screen.queryByRole("checkbox")).toBeNull();
  });

  it("needs a new trial after the exam paper changed", async () => {
    show({ ...START, judge: { ...JUDGE, stale: true, can_use: false } });
    expect(await screen.findByText(/has changed since the trial/)).toBeVisible();
    expect(screen.queryByText(/Same verdict as people/)).toBeNull();
    expect(screen.queryByRole("button", { name: "Use this AI judge" })).toBeNull();
    expect(screen.getByRole("button", { name: "Try again or try another AI" })).toBeVisible();
  });
});
