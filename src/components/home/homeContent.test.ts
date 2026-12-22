import { describe, expect, it } from "vitest";
import "../../i18n";
import { evaluationFixture, unrankedHumanEvaluationFixture } from "../../test/platformFixtures";
import type { Evaluation } from "../../types/platform";
import { dayNumber, kindsWithResults, needsOf, newsOf, plainQuestions, questionTest, turn } from "./homeContent";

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
    expect(ids([done("a")], "en", true)).toEqual(["noResult knowledge", "noResult transcription", "noResult ocr"]);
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
