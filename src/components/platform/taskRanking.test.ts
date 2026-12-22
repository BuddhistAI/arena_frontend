import { describe, expect, it } from "vitest";
import "../../i18n";
import type { Evaluation, PlatformLeaderboard } from "../../types/platform";
import { evaluationFixture } from "../../test/platformFixtures";
import type { RankingRow } from "./RankingChart";
import { boardOf, boardScale, combine, gradedWithoutAnswers, rangeOf, testsOfOneRanking } from "./taskRanking";

const test = (id: string, change: Partial<Evaluation> = {}): Evaluation =>
  ({ ...evaluationFixture, id, name: id, tags: [], task: "question_answer", input_language: "en", output_language: "en", ...change });
const pick = (metric_label: string, method: "human" | "ai" | "script" = "human") => ({ ...evaluationFixture.top_performing!, metric_label, method });
const rows = (scores: Record<string, number>, sample_count: number | null = 50): RankingRow[] =>
  Object.entries(scores).map(([name, score], index) => ({ rank: index + 1, name, model_id: `${name}-${score}`, skill_name: null, score, sample_count, avg_cost_usd: 0.1 }));
const elo = (scores: Record<string, number>, votes?: number | null) => ({ metric_label: "Elo rating", higher_is_better: true, rows: rows(scores, votes) });
const cer = (scores: Record<string, number>) => ({ metric_label: "Character Error Rate (CER)", higher_is_better: false, rows: rows(scores) });
const scores = (board: { rows: RankingRow[] }) => Object.fromEntries(board.rows.map((row) => [row.name, Math.round(row.score * 10) / 10]));

describe("the numbers of one test", () => {
  it("gives an Elo rating as wins in 100 comparisons with the other AIs", () => {
    // 400 points ahead is 10 wins to 1 against one AI; equal AIs win half.
    expect(scores(boardOf(elo({ a: 1400, b: 1000 }), test("t")))).toEqual({ a: 90.9, b: 9.1 });
    expect(scores(boardOf(elo({ a: 1000, b: 1000, c: 1000 }), test("t")))).toEqual({ a: 50, b: 50, c: 50 });
    // The average of all is 50, and the order stays.
    const board = boardOf(elo({ a: 1200, b: 1100, c: 900, d: 700 }), test("t"));
    expect(board.rows.reduce((sum, row) => sum + row.score, 0) / 4).toBeCloseTo(50);
    expect(board.rows.map((row) => row.score)).toEqual([...board.rows.map((row) => row.score)].sort((a, b) => b - a));
  });

  it("says how large a difference must be, from the number of comparisons", () => {
    const few = boardScale(boardOf(elo({ a: 1100, b: 1060, c: 700 }), test("t")));
    expect(few.metric).toBe("Wins in 100 comparisons (estimate)");
    expect(few.chance).toBe("A difference of less than about 20 can be chance");
    expect(few.lead(76, 71)).toBe("5 more wins in 100 than number 2 (this can be chance)");
    expect(few.lead(76, 50)).toBe("26 more wins in 100 than number 2");
    expect(boardOf(elo({ a: 1100, b: 1060 }, null), test("t")).margin).toBeNull();
    expect(boardScale(boardOf(elo({ a: 1100, b: 1060 }, null), test("t"))).chance).toBe("A small difference can be chance");
    // However many comparisons there are, an Elo rating still moves with the last ones.
    expect(boardOf(elo({ a: 1100, b: 1060 }, 5000), test("t")).margin).toBeCloseTo(7.4, 1);
    // With 5 comparisons, "less than about 62" would say nothing on a scale to 100. The lead still says it.
    const fewest = boardScale(boardOf(elo({ a: 1200, b: 1000 }, 5), test("t")));
    expect(fewest.chance).toBe("A small difference can be chance");
    expect(fewest.lead(76, 24)).toMatch(/\(this can be chance\)$/);
  });

  it("says from where to where a number can move by chance, and never past 0 or 100", () => {
    const board = boardOf(elo({ a: 2000, b: 1000 }, 50), test("t"));
    expect(rangeOf(board, board.rows[0])!.high).toBe(100);
    expect(rangeOf(board, board.rows[0])!.low).toBeCloseTo(board.rows[0].score - 13.9, 1);
    expect(rangeOf(board, board.rows[1])!.low).toBe(0);
    const unknown = boardOf(elo({ a: 1100, b: 1060 }, null), test("t"));
    expect(rangeOf(unknown, unknown.rows[0])).toBeNull();
    // An error rate does not say how many tests it comes from.
    const errors = boardOf(cer({ a: 0.1, b: 0.3 }), test("t"));
    expect(rangeOf(errors, errors.rows[0])).toBeNull();
  });

  it("gives no number of right characters to an AI with more than 100 mistakes", () => {
    const board = boardOf(cer({ a: 0.02, b: 0.5 }), test("t"));
    expect(boardScale(board).meaning(0.5)).toBe("50.0 right out of 100");
    expect(boardScale(board).meaning(1.2)).toBe("");
  });

  it("counts syllables in Tibetan, where the scorer does", () => {
    const wer = { metric_label: "Word Error Rate (WER)", higher_is_better: false, rows: rows({ a: 0.08, b: 0.2 }) };
    expect(boardScale(boardOf(wer, test("t", { task: "transcription", input_language: "bo" }))).metric).toBe("Syllables right, out of 100");
    expect(boardScale(boardOf(wer, test("t", { task: "transcription", input_language: "en" }))).metric).toBe("Words right, out of 100");
  });
});

describe("which tests make one ranking", () => {
  const ids = (tests: Evaluation[]) => testsOfOneRanking(tests).map(({ id }) => id);
  const ai = (id: string, reference_mode: "blind" | "reference", change: Partial<Evaluation> = {}) =>
    test(id, { reference_mode, top_performing: pick("Elo rating", "ai"), ...change });

  it("leaves out an AI that grades without the correct answers when another has them", () => {
    expect(ids([ai("without", "blind"), ai("with", "reference")])).toEqual(["with"]);
    expect(ids([ai("without", "blind")])).toEqual(["without"]);
    expect(ids([ai("without", "blind", { output_language: "bo" }), ai("with", "reference")])).toHaveLength(1);
    expect(gradedWithoutAnswers([ai("without", "blind"), ai("with", "reference"), ai("tibetan", "blind", { output_language: "bo" }), test("people")]).map(({ id }) => id)).toEqual(["without"]);
  });

  it("counts one version of a test, the one that compares the most", () => {
    const version = (id: string, parent_id: string | null, entry_count: number) =>
      test(id, { parent_id, result_summary: { ...evaluationFixture.result_summary!, entry_count } });
    expect(ids([version("v1", null, 5), version("v2", "v1", 9), version("v3", "v2", 7)])).toEqual(["v2"]);
    expect(ids([version("v2", "v1", 9), version("v1", null, 15), test("other")])).toEqual(["v1", "other"]);
  });

  it("does not mix tests that state their tradition with others", () => {
    expect(ids([test("a", { tags: ["Geluk"] }), test("b", { tags: ["Ethics"] }), test("c", { tags: ["Theravāda"] })])).toEqual(["a", "c"]);
    expect(ids([test("a", { tags: ["Ethics"] }), test("b")])).toEqual(["a", "b"]);
    // A tag can have a name in another language as its key.
    expect(ids([test("a", { tags: ["Geluk"] }), test("b", { tags: ["格鲁派"], tag_names: { 格鲁派: { en: "Geluk" } } })])).toEqual(["a", "b"]);
  });

  it("takes only tests in the same languages and graded in the same way", () => {
    const script = (id: string, metric: string, change: Partial<Evaluation> = {}) => test(id, { task: "transcription", input_language: "bo", top_performing: pick(metric, "script"), ...change });
    expect(ids([script("a", "CER"), script("b", "Character Error Rate (CER)")])).toEqual(["a", "b"]);
    expect(ids([script("a", "CER"), script("b", "WER")])).toEqual(["a"]);
    expect(ids([script("a", "CER"), script("b", "CER", { input_language: "zh" })])).toEqual(["a"]);
    // What people prefer and what an AI finds correct are not one number.
    expect(ids([ai("machine", "reference"), test("people")])).toHaveLength(1);
    // A test that does not state its language may be in another one.
    expect(ids([script("a", "CER", { input_language: "", output_language: "" }), script("b", "CER", { input_language: "", output_language: "" })])).toEqual(["a"]);
    const translation = (id: string, input_language: string) => test(id, { task: "translation", input_language });
    expect(ids([translation("a", "bo"), translation("b", "pi"), translation("c", "bo")])).toEqual(["a", "c"]);
  });

  it("has none without results that the reader may see", () => {
    expect(ids([test("a", { can_view_results: false }), test("b", { top_performing: null })])).toEqual([]);
  });
});

describe("the average of several tests", () => {
  it("ranks only the AIs that took all of them", () => {
    const { tests, board } = combine([
      { test: test("one"), leaderboard: cer({ a: 0.1, b: 0.2, c: 0.3 }) },
      { test: test("two"), leaderboard: cer({ B: 0.1, a: 0.4, d: 0.05 }) },
    ]);
    expect(tests.map(({ id }) => id)).toEqual(["one", "two"]);
    // The names decide: each test has ids of its own.
    expect(board.rows.map((row) => [row.rank, row.name, Math.round(row.score * 100)])).toEqual([[1, "b", 15], [2, "a", 25]]);
    expect(board.rows[0]).toMatchObject({ sample_count: 100, avg_cost_usd: null });
    expect(boardScale(board).text(board.rows[0].score)).toBe("85.0");
  });

  it("never averages Elo ratings: it compares the same AIs again in each test", () => {
    const { board, recounted } = combine([
      { test: test("one"), leaderboard: elo({ a: 1400, b: 1000, x: 100 }) },
      { test: test("two"), leaderboard: elo({ b: 5400, a: 5000 }) },
    ]);
    expect(scores(board)).toEqual({ a: 50, b: 50 });
    expect(recounted).toBe(true);
    // Two tests say more than one.
    expect(board.margin).toBeCloseTo(1.96 * Math.sqrt(5000 / 100));
    expect(board.ranges![0]).toBeCloseTo(1.96 * Math.sqrt(2500 / 100));
  });

  it("counts each tradition the same, however many tests it has", () => {
    const { board } = combine([
      { test: test("geluk", { tags: ["Geluk"] }), leaderboard: cer({ a: 0.1, b: 0.3 }) },
      { test: test("tibetan", { tags: ["Tibetan Buddhism", "Geluk"] }), leaderboard: cer({ a: 0.1, b: 0.3 }) },
      { test: test("theravada", { tags: ["Theravāda"] }), leaderboard: cer({ a: 0.5, b: 0.1 }) },
    ]);
    expect(Object.fromEntries(board.rows.map((row) => [row.name, Math.round(row.score * 100)]))).toEqual({ b: 20, a: 30 });
    // A test about two traditions counts for both.
    const mixed = combine([
      { test: test("one", { tags: ["Theravāda"] }), leaderboard: cer({ a: 0.1, b: 0.4 }) },
      { test: test("both", { tags: ["Theravāda", "Early Buddhism"] }), leaderboard: cer({ a: 0.5, b: 0.1 }) },
    ]);
    expect(Object.fromEntries(mixed.board.rows.map((row) => [row.name, Math.round(row.score * 1000)]))).toEqual({ b: 175, a: 400 });
  });

  it("leaves out a test that grades answers that already count, or whose AI had other help", () => {
    const count = (change: Partial<PlatformLeaderboard>) => combine([
      { test: test("main"), leaderboard: { ...elo({ a: 1100, b: 1000 }), reference_mode: "reference", answer_set_hash: "one" } },
      { test: test("other"), leaderboard: { ...elo({ a: 1100, b: 1000 }), reference_mode: "reference", answer_set_hash: "two", ...change } },
    ]).tests.length;
    expect(count({})).toBe(2);
    expect(count({ answer_set_hash: "one" })).toBe(1);
    expect(count({ reference_mode: "blind" })).toBe(1);
  });

  it("leaves out a test that would cost the ranking more than half of its AIs", () => {
    const { tests, board } = combine([
      { test: test("large"), leaderboard: cer({ a: 0.1, b: 0.2, c: 0.3, d: 0.4, e: 0.5 }) },
      { test: test("small"), leaderboard: cer({ a: 0.1, b: 0.2 }) },
      { test: test("good"), leaderboard: cer({ a: 0.1, b: 0.2, c: 0.3 }) },
    ]);
    expect(tests.map(({ id }) => id)).toEqual(["large", "good"]);
    expect(board.rows).toHaveLength(3);
    expect(combine([{ test: test("alone"), leaderboard: cer({ a: 0.1 }) }, { test: test("other"), leaderboard: cer({ b: 0.1 }) }]).tests).toHaveLength(1);
  });
});
