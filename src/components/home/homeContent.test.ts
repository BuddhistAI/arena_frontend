import { describe, expect, it } from "vitest";
import "../../i18n";
import { evaluationFixture, leaderboardFixture, unrankedHumanEvaluationFixture } from "../../test/platformFixtures";
import type { Evaluation } from "../../types/platform";
import type { Board } from "../platform/taskRanking";
import { assistantAndOther, dayNumber, factsOf, kindsWithResults, needsOf, newsOf, plainQuestions, questionTest, turn } from "./homeContent";

const row = leaderboardFixture.rows[2];
const board = (metric: string, rows: [string, number][]): Board => ({
  metric, higherIsBetter: false, margin: null, rows: rows.map(([name, score], index) => ({ ...row, name, model_id: name, rank: index + 1, score })),
});
const names = (metric: string, rows: [string, number][]) => assistantAndOther(board(metric, rows))?.map(({ name }) => name) ?? null;
const done = (id: string, more: Partial<Evaluation> = {}): Evaluation => ({
  ...evaluationFixture, id, name: id, created_at: "2026-12-01T00:00:00",
  result_summary: { method: "human", status: "completed", evaluated_at: "2026-12-10T00:00:00Z" } as Evaluation["result_summary"], ...more,
});

describe("what Home shows on a day", () => {
  it("changes at midnight where the visitor is, and goes through a list in turn", () => {
    expect(dayNumber(new Date(2026, 11, 22, 23, 59))).toBe(dayNumber(new Date(2026, 11, 22, 0, 0)));
    expect(dayNumber(new Date(2026, 11, 23, 0, 0))).toBe(dayNumber(new Date(2026, 11, 22)) + 1);
    expect([4, 5, 6, 7].map((day) => turn(["a", "b", "c"], day))).toEqual(["b", "c", "a", "b"]);
    expect(turn([], 4)).toBeUndefined();
  });
});

describe("a known assistant beside the best other AI", () => {
  const CER = "Character Error Rate (CER)";
  it("puts the better one first, whichever it is", () => {
    expect(names(CER, [["Monlam", 0.23], ["OP-Monlam", 0.25], ["Gemini 3.5 transcribe", 0.62]])).toEqual(["Monlam", "Gemini 3.5 transcribe"]);
    expect(names(CER, [["Gemini 3.5 transcribe", 0.1], ["Claude", 0.12], ["Monlam", 0.3]])).toEqual(["Gemini 3.5 transcribe", "Monlam"]);
  });
  it("knows the assistants by the names that people give them", () => {
    for (const name of ["ChatGPT", "GPT-4o", "GPT 5", "gpt-4o-transcribe", "OpenAI GPT-6", "Google Gemini 4", "openai: gpt-6.2", "Claude Opus 5"])
      expect(names(CER, [["Monlam", 0.2], [name, 0.6]])).toEqual(["Monlam", name]);
    for (const name of ["Google Vision", "Claudette", "TibetanGPT-2"]) expect(names(CER, [["Monlam", 0.2], [name, 0.6]])).toBeNull();
  });
  it("goes through every fact once", () => {
    const pages = board(CER, [["Yigzin", 0.03], ["Mitra", 0.07], ["Google Vision", 0.22], ["Gemini 3", 0.39]]);
    const knowledge = { ...board("wins", [["Gemini 4", 81], ["GPT-6.2", 75]]), higherIsBetter: true };
    expect(factsOf([{ work: "knowledge", board: knowledge }, { work: "ocr", board: pages }]).map(({ id, work, rows }) => [id, work, rows.length]))
      .toEqual([["ahead", "ocr", 2], ["first", "knowledge", 2], ["first", "ocr", 3]]);
  });
  it("does not call an AI number 1 that is alone in its test", () => {
    expect(factsOf([{ work: "ocr", board: board(CER, [["Yigzin", 0.03]]) }, { work: "transcription", board: board(CER, []) }])).toEqual([]);
  });
  it("counts exactly 10 more right out of 100", () => {
    expect(names(CER, [["Monlam", 0.2], ["Gemini", 0.3]])).toEqual(["Monlam", "Gemini"]);
  });
  it("is no fact when the two are close, when one is missing, or for other numbers", () => {
    expect(names(CER, [["Monlam", 0.23], ["Gemini", 0.3]])).toBeNull();
    expect(names(CER, [["Monlam", 0.23], ["Google Vision", 0.6]])).toBeNull();
    expect(names(CER, [["Monlam", 0.23], ["Gemini", 1.4]])).toBeNull();
    expect(names("BLEU", [["Monlam", 60], ["Gemini", 10]])).toBeNull();
    expect(assistantAndOther({ ...board("wins", [["Kimi", 80], ["Gemini", 20]]), higherIsBetter: true })).toBeNull();
  });
});

describe("news", () => {
  it("lists a completed test by its results, others by when they were added, newest first", () => {
    const list = newsOf([done("old", { created_at: "2026-11-01T00:00:00" }), { ...unrankedHumanEvaluationFixture, id: "new", created_at: "2026-12-20T00:00:00" },
      // Each vote would make a test that goes on new again.
      done("going on", { created_at: "2026-12-05T00:00:00", result_summary: { method: "human", status: "in_progress", evaluated_at: "2026-12-21T00:00:00Z" } as never }),
      done("draft", { status: "draft", created_at: "2026-12-22T00:00:00" })]);
    expect(list.map(({ test, kind }) => `${test.id}: ${kind}`)).toEqual(["new: added", "old: results", "going on: added"]);
  });
  it("names the versions of a test once", () => {
    expect(newsOf([done("one"), done("two", { parent_id: "one", result_summary: { method: "human", status: "completed", evaluated_at: "2026-12-12T00:00:00Z" } as never })])
      .map(({ test }) => test.id)).toEqual(["two"]);
  });
});

describe("what is missing", () => {
  const ids = (...args: Parameters<typeof needsOf>) => needsOf(...args).map((need) => ("kind" in need ? `${need.id} ${need.kind.id}` : `${need.id} ${need.test.id}`));
  const waiting = done("waiting", { arena_id: "a", methods: ["human"], top_performing: null, result_summary: { method: "human", status: "in_progress" } as never });
  it("asks for graders only where everyone can grade", () => {
    expect(ids([waiting], "en", false)).toEqual(["grade waiting"]);
    expect(ids([{ ...waiting, participant_access: "team" }, { ...waiting, can_participate: false }], "en", false)).toEqual([]);
  });
  it("names kinds of work without results only when it knows all the tests", () => {
    expect(ids([done("a")], "en", true)).toEqual(["noResult knowledge", "noResult ocr", "noResult transcription"]);
    expect(ids([done("a")], "en", false)).toEqual([]);
  });
  it("says nothing of a kind of work with results that only a team can see", () => {
    expect(ids([done("a"), done("b", { task: "ocr", can_view_results: false, top_performing: null })], "en", true)).toEqual(["noResult knowledge", "noResult transcription"]);
  });
  it("names the test that a kind of work has already", () => {
    const paper = done("paper", { task: "ocr", top_performing: null, result_summary: null as never });
    expect(needsOf([done("a"), paper], "en", true)).toContainEqual(expect.objectContaining({ id: "noResult", test: paper }));
  });
  it("names a language without knowledge results, unless a test may be in it", () => {
    const knowledge = done("k", { task: "question_answer", input_language: "en", output_language: "en" });
    expect(ids([knowledge], "bo", true)).toContain("noLanguage knowledge");
    expect(ids([knowledge], "en", true)).not.toContain("noLanguage knowledge");
    expect(ids([knowledge, { ...knowledge, id: "l", input_language: "", output_language: "" }], "bo", true)).not.toContain("noLanguage knowledge");
  });
});

describe("results and questions", () => {
  const knowledge = done("en", { task: "question_answer", input_language: "en", output_language: "en" });
  it("starts at the language of the site, as Overview does", () => {
    const tibetan = { ...knowledge, id: "bo", input_language: "bo", output_language: "bo" };
    expect(kindsWithResults([knowledge, tibetan], "bo").map(({ kind, tests }) => [kind.id, tests[0].id])).toEqual([["knowledge", "bo"]]);
    expect(questionTest([knowledge, tibetan], "bo")?.id).toBe("bo");
    expect(questionTest([knowledge], "zh-Hans")?.id).toBe("en");
  });
  it("shows only questions of public tests, and only plain text", () => {
    expect(questionTest([{ ...knowledge, participant_access: "team" }], "en")).toBeUndefined();
    expect(questionTest([{ ...knowledge, result_visibility: "team" }], "en")).toBeUndefined();
    expect(plainQuestions([{ id: "1", input: " What is emptiness? " }, { id: "2", input: { audio: "x" } }, { id: "3", input: "" }])).toEqual(["What is emptiness?"]);
  });
});
