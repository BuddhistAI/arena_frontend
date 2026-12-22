import "../../i18n";
import { beforeEach, describe, expect, it } from "vitest";
import { evaluationFixture } from "../../test/platformFixtures";
import type { Evaluation } from "../../types/platform";
import { byLanguage, byTask, chartScale, judgedBy, mainTest, rememberChoice, rememberedChoice, resultLanguage, siteLanguage } from "./rankings";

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
    expect(scale.note).toBe("This is 100 minus the mistakes per 100 characters.");
    expect(scale.text(0.229)).toBe("77.1");
    expect(scale.gap(0.229, 0.31)).toBe("8.1");
    expect(scale.gap(0.229, 0.2291)).toBe("");
    expect(scale.mistakes(0.229)).toBe("About 22.9 mistakes per 100 characters");
    expect(scale.length(0.229)).toBe(100);
    expect(scale.length(0.61)).toBeCloseTo((39 / 77.1) * 100);
    expect(scale.ticks.map((tick) => tick.text)).toEqual(["0", "20", "40", "60"]);
    // Bars for 97.9 and 88 look the same from zero, so they start higher, and the note says so.
    const close = chartScale([0.021, 0.12], "CER", false);
    expect(close.note).toContain("The bars start at 75, not at zero.");
    expect(close.ticks[0]).toEqual({ text: "75", length: 0 });
    expect(close.length(0.12)).toBeGreaterThanOrEqual(50);
    // One AI has nothing to be told apart from.
    expect(chartScale([0.021], "CER", false).ticks[0].text).toBe("0");
  });

  it("shows the mistakes when an AI made more than 100", () => {
    const scale = chartScale([0.6, 1.2], "Character Error Rate (CER)", false);
    expect(scale.metric).toBe("Mistakes per 100 characters");
    expect(scale.higherIsBetter).toBe(false);
    expect(scale.note).toBe("Fewer is better, so a shorter bar is better.");
    expect(scale.text(0.6)).toBe("60.0");
    expect(scale.length(0.6)).toBeCloseTo(50);
    expect(scale.mistakes(0.6)).toBe("");
  });

  it("starts an Elo rating at a round number under the lowest, and says so", () => {
    const scale = chartScale([1120.4, 1000], "Elo rating", true);
    expect(scale.note).toBe("An AI that wins more comparisons has a higher number and a taller bar. A small difference can be chance. The bars start at 850, not at zero.");
    expect(scale.text(1120.4)).toBe("1,120");
    expect(scale.length(1120.4)).toBe(100);
    // The start is so far down that no bar is less than half of the longest.
    expect(scale.length(1000)).toBeGreaterThanOrEqual(50);
    expect(scale.ticks.map((tick) => tick.text)).toEqual(["850", "900", "1,000", "1,100"]);
    // One AI, or equal ones, still get a bar.
    expect(chartScale([1000], "Elo rating", true).length(1000)).toBe(100);
  });

  it("draws no bar where it would mislead", () => {
    const negative = chartScale([-2, 5], "Score", true);
    expect(negative.length(5)).toBeNull();
    expect(negative.ticks).toEqual([]);
    expect(negative.note).toBe("");
    expect(chartScale([], "Score", true).length(5)).toBeNull();
    expect(chartScale([1, 1], "Word Error Rate", false).length(1)).toBeNull();
    expect(chartScale([4, Number.NaN], "Score", true).length(Number.NaN)).toBeNull();
  });

  it("keeps small scales readable", () => {
    expect(chartScale([0.82, 0.4], "F1", true).ticks.map((tick) => tick.text)).toEqual(["0", "0.5"]);
    expect(chartScale([12, 40], "Seconds", false).note).toBe("Lower is better, so a shorter bar is better.");
  });
});

it("says that an AI graded a program's GEMBA score", () => {
  const script = { ...evaluationFixture.top_performing!, method: "script" as const };
  expect(judgedBy(test("a", { top_performing: { ...script, metric_label: "GEMBA-DA" } }))).toBe("site.find.card.judgedAi");
  expect(judgedBy(test("a", { top_performing: { ...script, metric_label: "BLEU" } }))).toBe("site.find.card.judgedScript");
});
