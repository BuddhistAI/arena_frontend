import i18n from "../../i18n";
import { describe, expect, it } from "vitest";
import { evaluationFixture } from "../../test/platformFixtures";
import type { Evaluation } from "../../types/platform";
import { whatIsTested, whoGraded } from "./aboutTests";
import { chartScale } from "./rankings";
import { boardOf, valueIn } from "./taskRanking";
import { leaderboardFixture } from "../../test/platformFixtures";

const test = (more: Partial<Evaluation>): Evaluation => ({ ...evaluationFixture, tags: [], result_summary: null, dataset_case_count: null, question_count: 0, ...more });
const what = (more: Partial<Evaluation>) => whatIsTested(test(more), i18n.t, ["en"]);
const picked = (method: "human" | "ai" | "script", metric_label = "Elo rating") => ({ top_performing: { ...evaluationFixture.top_performing!, method, metric_label } });

describe("the sentence about a test", () => {
  it.each<[Partial<Evaluation>, string]>([
    [{ task: "question_answer", input_language: "en", output_language: "en", dataset_case_count: 50, tags: ["Madhyamaka", "Tibetan Buddhism"] }, "50 questions in English, about Tibetan Buddhism, Madhyamaka."],
    [{ task: "question_answer", input_language: "bo", output_language: "en", dataset_case_count: 1 }, "1 question in Tibetan, with answers in English."],
    [{ task: "question_answer", input_language: "", output_language: "" }, "Questions. Language not stated."],
    [{ task: "translation", input_language: "bo", output_language: "en", dataset_case_count: 17, tags: ["Prayer"] }, "17 passages to translate from Tibetan into English. Topics: Prayer."],
    [{ task: "translation", input_language: "", output_language: "en" }, "Passages to translate into English. The language of the original is not stated."],
    [{ task: "translation", input_language: "bo", output_language: "" }, "Passages to translate from Tibetan. The language of the translation is not stated."],
    // A transcription has one language, whatever else is recorded.
    [{ task: "transcription", input_language: "bo", output_language: "en", dataset_case_count: 1665 }, "1,665 recordings to write down, in Tibetan."],
    [{ task: "ocr", input_language: "", output_language: "" }, "Scanned pages to turn into text. Language not stated."],
    [{ task: "proofreading", input_language: "bo", output_language: "bo", dataset_case_count: 40 }, "Proofreading: 40 items, in Tibetan."],
  ])("says what is recorded, and leaves out what is not (%#)", (more, words) => expect(what(more)).toBe(words));

  it("says who graded, and what the AI that graded had only when the results say it", () => {
    const who = (more: Partial<Evaluation>, results?: Parameters<typeof whoGraded>[2]) => whoGraded(test(more), i18n.t, results);
    expect(who({ ...picked("ai"), task: "question_answer" })).toBe("An AI graded the answers.");
    expect(who({ ...picked("ai"), task: "question_answer" }, { reference: "reference" })).toBe("An AI graded the answers. The AI that graded had the correct answers.");
    expect(who({ ...picked("ai"), task: "translation" }, { reference: "blind" })).toBe("An AI graded the answers. The AI that graded did not have reference translations.");
    expect(who({ ...picked("script", "CER"), task: "ocr" })).toBe("A computer program compared the texts with the correct ones.");
    expect(who({ ...picked("script", "BLEU"), task: "translation" })).toBe("A computer program compared the translations with reference translations.");
    // GEMBA asks an AI for the grades.
    expect(who({ ...picked("script", "GEMBA-DA"), task: "translation" }, { reference: "blind" })).toBe("An AI graded the answers.");
    expect(who({ ...picked("human"), participant_access: "public" })).toBe("People graded the answers. Everyone could take part.");
    expect(who({ ...picked("human"), participant_access: "team" })).toBe("Invited people graded the answers.");
    // The results that are open win over what the test is known for.
    expect(who({ ...picked("ai"), participant_access: "public" }, { results: { method: "human", metric_label: "Elo rating", open: true } })).toBe("People grade the answers. Everyone can take part.");
    expect(who(picked("human"), { results: { method: "script", metric_label: "GEMBA-DA", open: false } })).toBe("An AI graded the answers.");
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
