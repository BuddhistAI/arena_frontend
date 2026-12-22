import i18n from "../../i18n";
import { describe, expect, it } from "vitest";
import { evaluationFixture } from "../../test/platformFixtures";
import type { Evaluation } from "../../types/platform";
import { gradingNote, testFacts } from "./aboutTests";
import { chartScale } from "./rankings";
import { boardOf, valueIn } from "./taskRanking";
import { leaderboardFixture } from "../../test/platformFixtures";

const test = (more: Partial<Evaluation>): Evaluation => ({ ...evaluationFixture, tags: [], result_summary: null, dataset_case_count: null, question_count: 0, ...more });
const what = (more: Partial<Evaluation>) => testFacts(test(more), i18n.t, ["en"]).join(" · ");
const picked = (method: "human" | "ai" | "script", metric_label = "Elo rating") => ({ top_performing: { ...evaluationFixture.top_performing!, method, metric_label } });

describe("the words about a test", () => {
  it.each<[Partial<Evaluation>, string]>([
    [{ task: "question_answer", input_language: "en", output_language: "en", dataset_case_count: 50, tags: ["Madhyamaka", "Tibetan Buddhism"] }, "50 questions · English · Tibetan Buddhism, Madhyamaka"],
    [{ task: "question_answer", input_language: "bo", output_language: "en", dataset_case_count: 1 }, "1 question · Tibetan → English"],
    [{ task: "question_answer", input_language: "", output_language: "" }, "Language not stated"],
    [{ task: "translation", input_language: "bo", output_language: "en", dataset_case_count: 17, tags: ["Prayer"] }, "17 passages · Tibetan → English · Prayer"],
    [{ task: "translation", input_language: "", output_language: "en" }, "Language not stated → English"],
    [{ task: "translation", input_language: "bo", output_language: "" }, "Tibetan → Language not stated"],
    // A transcription has one language, whatever else is recorded.
    [{ task: "transcription", input_language: "bo", output_language: "en", dataset_case_count: 1665 }, "1,665 recordings · Tibetan"],
    [{ task: "ocr", input_language: "", output_language: "" }, "Language not stated"],
    [{ task: "proofreading", input_language: "bo", output_language: "bo", dataset_case_count: 40 }, "Proofreading: 40 items · Tibetan"],
  ])("says what is recorded, and leaves out what is not (%#)", (more, words) => expect(what(more)).toBe(words));

  it("adds to who graded only what the results say", () => {
    const note = (more: Partial<Evaluation>, results?: Parameters<typeof gradingNote>[2]) => gradingNote(test(more), i18n.t, results);
    expect(note({ ...picked("ai"), task: "question_answer" })).toBe("");
    expect(note({ ...picked("ai"), task: "question_answer" }, { reference: "reference" })).toBe("The AI that graded had the correct answers.");
    expect(note({ ...picked("ai"), task: "translation" }, { reference: "blind" })).toBe("The AI that graded did not have reference translations.");
    expect(note({ ...picked("script", "CER"), task: "ocr" })).toBe("A program compared the texts with the correct ones.");
    expect(note({ ...picked("script", "BLEU"), task: "translation" })).toBe("A program compared the translations with reference translations.");
    // GEMBA asks an AI for the grades.
    expect(note({ ...picked("script", "GEMBA-DA"), task: "translation" }, { reference: "blind" })).toBe("");
    expect(note(picked("human"))).toBe("");
    // The results that are open win over what the test is known for.
    expect(note(picked("ai"), { results: { method: "human", metric_label: "Elo rating" }, reference: "reference" })).toBe("");
  });
});

it("says beside each kind of number what it does not say", () => {
  expect(chartScale([0.82, 0.7], "Accuracy", true).caution).toBe("This is the share of the answers that are correct.");
  expect(chartScale([41.2, 38], "BLEU", true).caution).toBe("Use this number only to compare the AIs in this test. It does not say how many answers are correct. BLEU compares words with a reference translation.");
  expect(chartScale([0.1, 0.2], "Character Error Rate", false).caution).toBe("");
  expect(chartScale([81, 75], "wins", true).caution).toMatch(/^Shows which answers were preferred/);
});

it("gives no Best value of another ranking, and says why there is none", () => {
  const board = boardOf(leaderboardFixture, evaluationFixture);
  expect(valueIn(evaluationFixture, board, "human", { costsConfirmed: true, outdated: false }).value?.name).toBe("Test model Beta");
  expect(valueIn(evaluationFixture, board, "ai", { costsConfirmed: true, outdated: false })).toEqual({ value: null, noValue: "Rule" });
  expect(valueIn(evaluationFixture, board, "human", { costsConfirmed: true, outdated: true })).toEqual({ value: null, noValue: "" });
  expect(valueIn(evaluationFixture, board, "human", { costsConfirmed: false, outdated: true })).toEqual({ value: null, noValue: "Cost" });
});
