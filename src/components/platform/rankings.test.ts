import "../../i18n";
import { beforeEach, describe, expect, it } from "vitest";
import { evaluationFixture } from "../../test/platformFixtures";
import type { Evaluation } from "../../types/platform";
import { barNames, WINS, byLanguage, byTask, chartScale, judgedBy, mainTest, rememberChoice, rememberedChoice, resultLanguage, siteLanguage } from "./rankings";

const test = (id: string, more: Partial<Evaluation> = {}): Evaluation => ({ ...evaluationFixture, id, ...more });
const compared = (entry_count: number, case_count: number, evaluated_at: string | null = null) => ({
  method: "human" as const, status: "completed" as const, evaluated_at, date_kind: null, has_results: true, entry_count, case_count,
  comparison_count: null, completed_count: null, total_count: null,
});
const ids = (items: Evaluation[]) => items.map((item) => item.id);

describe("the language of a test's results", () => {
  it("is the language of the answer, or of the material for a transcription", () => {
    expect(resultLanguage(test("a", { task: "translation", input_language: "bo", output_language: "en" }))).toBe("en");
    expect(resultLanguage(test("a", { task: "question_answer", input_language: "bo", output_language: "same" }))).toBe("bo");
    expect(resultLanguage(test("a", { task: "question_answer", input_language: "bo", output_language: "" }))).toBe("bo");
    expect(resultLanguage(test("a", { task: "ocr", input_language: "bo", output_language: "en" }))).toBe("bo");
    expect(resultLanguage(test("a", { task: "ocr", input_language: "", output_language: "" }))).toBe("");
    // The server may send null for an old test.
    const unknown = test("a", { input_language: null, output_language: null } as unknown as Partial<Evaluation>);
    expect(resultLanguage(unknown)).toBe("");
    expect(ids(byLanguage([unknown], { language: "en", from: "bo" }).others)).toEqual(["a"]);
  });

  it("starts at the language of the site, with one code for Chinese", () => {
    expect(["en", "bo", "zh-Hans", "zh-Hant", "en-US"].map(siteLanguage)).toEqual(["en", "bo", "zh", "zh", "en"]);
  });

  it("puts the tests in two parts and drops none, the closest first", () => {
    const items = [
      test("none", { input_language: "", output_language: "" }),
      test("other", { input_language: "en", output_language: "zh" }),
      test("into", { input_language: "sa", output_language: "en" }),
      test("both"),
      test("from", { output_language: "fr" }),
    ];
    const { matching, others } = byLanguage(items, { language: "en", from: "bo" });
    expect(ids(matching)).toEqual(["both"]);
    expect(ids(others)).toEqual(["into", "from", "none", "other"]);
    // Only the closest may lead when nothing matches.
    expect(ids(byLanguage(items, { language: "en", from: "bo" }).closest)).toEqual(["into"]);
    expect(ids(byLanguage(items, { language: "", from: "" }).matching)).toEqual(ids(items));
  });
});

describe("a remembered language", () => {
  beforeEach(() => window.localStorage.clear());

  it("holds until the site's language changes, and may be all languages", () => {
    expect(rememberedChoice("en")).toEqual({});
    rememberChoice("en", { language: "", from: "bo" });
    // Each language is kept apart: that of recordings changes no other.
    rememberChoice("en", { material: "sa" });
    expect(rememberedChoice("en")).toEqual({ language: "", from: "bo", material: "sa" });
    expect(rememberedChoice("zh-Hans")).toEqual({});
    rememberChoice("zh-Hans", { material: "bo" });
    expect(rememberedChoice("zh-Hans")).toEqual({ material: "bo" });
    window.localStorage.setItem("buddhistai.best-ai-language.v1", "not json");
    expect(rememberedChoice("en")).toEqual({});
  });
});

describe("the order of the tests", () => {
  it("is Knowledge, Translation, Transcription, then other tasks", () => {
    const items = ["search", "ocr", "translation", "qa", "transcription", "question_answer"].map((task) => test(task, { task }));
    expect(ids(byTask(items))).toEqual(["qa", "question_answer", "translation", "ocr", "transcription", "search"]);
  });

  it("leads with the most AIs, then the most items, then the newest, and never with hidden results", () => {
    const small = test("small", { result_summary: compared(4, 900) });
    const old = test("old", { result_summary: compared(9, 50, "2026-01-01T00:00:00Z") });
    const recent = test("recent", { result_summary: compared(9, 50, "2026-06-01T00:00:00Z") });
    const long = test("long", { result_summary: compared(9, 80) });
    const hidden = test("hidden", { result_summary: compared(20, 80), can_view_results: false });
    expect(mainTest([small, old, recent])?.id).toBe("recent");
    expect(mainTest([small, old, recent, long, hidden])?.id).toBe("long");
    expect(mainTest([hidden])).toBeUndefined();
  });
});

describe("the bars of a ranking", () => {
  it("turns an error rate into what is right out of 100, so the best AI has the longest bar", () => {
    const scale = chartScale([0.229, 0.31, 0.61], "Character Error Rate (CER)", false);
    expect(scale.metric).toBe("Characters right, out of 100");
    expect(scale.higherIsBetter).toBe(true);
    expect(scale.note).toBe("100 minus the mistakes per 100 characters.");
    expect(scale.start).toBe("");
    expect(scale.text(0.229)).toBe("77.1");
    expect(scale.lead(0.229, 0.31)).toBe("8.1 more characters right in 100 than number 2");
    expect(scale.lead(0.229, 0.2291)).toBe("Same result as number 2");
    expect(scale.lead(0.229, Number.NaN)).toBe("");
    expect(scale.mistakes(0.229)).toBe("About 22.9 mistakes per 100 characters");
    // The scale goes up to 100, so a chart also shows how much is missing.
    expect(scale.length(0.229)).toBeCloseTo(77.1);
    expect(scale.length(0.61)).toBeCloseTo(39);
    expect(scale.ticks.map((tick) => tick.text)).toEqual(["0", "25", "50", "75", "100"]);
  });

  it("starts what is right out of 100 higher when the results are close, and says so", () => {
    const close = chartScale([0.021, 0.12], "CER", false);
    expect(close.start).toBe("Bars start at 70, not at zero");
    expect(close.ticks.map((tick) => tick.text)).toEqual(["70", "80", "90", "100"]);
    expect(close.length(0.12)! / close.length(0.021)!).toBeGreaterThanOrEqual(0.5);
    // A very small difference does not look large.
    const same = chartScale([0.147, 0.148], "CER", false);
    expect(same.length(0.148)! / same.length(0.147)!).toBeGreaterThan(0.95);
    // One AI has nothing to be told apart from.
    expect(chartScale([0.021], "CER", false).start).toBe("");
    // An AI that made mistakes is never at 100.
    expect(chartScale([0.0004, 0.02], "CER", false).text(0.0004)).toBe("99.96");
    expect(chartScale([0.0104], "CER", false).mistakes(0.0104)).toBe("About 1 mistake per 100 characters");
  });

  it("shows the mistakes when an AI made more than 100", () => {
    const scale = chartScale([0.6, 1.2], "Character Error Rate (CER)", false);
    expect(scale.metric).toBe("Mistakes per 100 characters");
    expect(scale.higherIsBetter).toBe(false);
    expect(scale.note).toBe("Fewer is better, so a shorter bar is better.");
    expect(scale.text(0.6)).toBe("60.0");
    expect(scale.lead(0.6, 1.2)).toBe("60.0 ahead of number 2");
    expect(scale.length(0.6)).toBeCloseTo(50);
    expect(scale.mistakes(0.6)).toBe("");
  });

  it("draws wins on a scale from 0 to 100, in whole numbers", () => {
    const scale = chartScale([80.5, 75.1, 22.6], WINS, true);
    expect(scale.metric).toBe("Wins in 100 comparisons");
    expect(scale.start).toBe("");
    expect(scale.text(80.5)).toBe("81");
    expect(scale.meaning(80.5)).toBe("81 wins in 100");
    expect(scale.length(80.5)).toBeCloseTo(80.5);
    expect(scale.ticks.map((tick) => tick.text)).toEqual(["0", "25", "50", "75", "100"]);
    // The numbers at the bars, so that the reader can check.
    expect(scale.lead(80.5, 75.1)).toBe("6 more wins in 100 than number 2");
    expect(scale.lead(75.4, 75.1)).toBe("Same result as number 2");
    expect(scale.below(75.1, 80.5)).toBe("6 fewer than number 1");
    expect(scale.below(80.5, 80.5)).toBe("");
    // What can be chance says so, and only a small difference is "close".
    const few = chartScale([81, 75, 60], WINS, true, 25);
    expect([few.ahead(81, 75), few.ahead(81, 60), few.ahead(81, 50)]).toEqual(["close to number 2", "21 more than number 2, can be chance", "31 more than number 2"]);
    expect([few.below(75, 81), few.below(60, 81)]).toEqual(["close to number 1", "21 fewer than number 1, can be chance"]);
    expect(chartScale([4.2, 3], "Score", true).meaning(4.2)).toBe("");
  });

  it("draws no bar where it would mislead", () => {
    const negative = chartScale([-2, 5], "Score", true);
    expect(negative.length(5)).toBeNull();
    expect(negative.ticks).toEqual([]);
    expect(negative.start).toBe("");
    expect(chartScale([], "Score", true).length(5)).toBeNull();
    expect(chartScale([1, 1], "Word Error Rate", false).length(1)).toBe(0);
    expect(chartScale([4, Number.NaN], "Score", true).length(Number.NaN)).toBeNull();
  });

  it("keeps small scales readable", () => {
    expect(chartScale([0.82, 0.4], "F1", true).ticks.map((tick) => tick.text)).toEqual(["0", "0.25", "0.5", "0.75"]);
    // A small step keeps all its digits.
    expect(chartScale([0.09, 0.05], "F1", true).ticks.map((tick) => tick.text)).toEqual(["0", "0.025", "0.05", "0.075"]);
    expect(chartScale([12, 40], "Seconds", false).note).toBe("Lower is better, so a shorter bar is better.");
  });
});

it("says that an AI graded a program's GEMBA score", () => {
  const script = { ...evaluationFixture.top_performing!, method: "script" as const };
  expect(judgedBy(test("a", { top_performing: { ...script, metric_label: "GEMBA-DA" } }))).toBe("site.find.card.judgedAi");
  expect(judgedBy(test("a", { top_performing: { ...script, metric_label: "BLEU" } }))).toBe("site.find.card.judgedScript");
});

it("makes names short enough for a bar, but never two the same", () => {
  expect(barNames(["ERNIE-5.5-Flash-Preview", "DeepSeek V4.1 Flash 1214", "GPT-6.2 Sol"])).toEqual(["ERNIE 5.5 Flash", "DeepSeek V4.1 Flash", "GPT-6.2 Sol"]);
  expect(barNames(["Gemini 2.5 Flash Preview 09-2025", "command-r-08-2024"])).toEqual(["Gemini 2.5 Flash", "command-r"]);
  expect(barNames(["Kimi K4", "Kimi K4 Preview"])).toEqual(["Kimi K4", "Kimi K4 Preview"]);
});
