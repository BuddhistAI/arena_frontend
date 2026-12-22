import type { Evaluation, PlatformLeaderboard } from "../../types/platform";
import { errorUnit } from "./plainScore";
import type { RankingRow } from "./RankingChart";
import { chartScale, mainTest, rankingMethod, resultLanguage, WINS } from "./rankings";
import { foldName } from "./termNames";

// One ranking for a kind of work, from one test or the average of several
// (design: docs/designs/2026-12-22-rankings-with-charts.md, section 4).

/** A ranking whose numbers can be drawn: from 0 to 100 wherever they allow it. */
export interface Board {
  metric: string;
  higherIsBetter: boolean;
  rows: RankingRow[];
  /** A smaller difference can be chance; null when nothing tells how small. */
  margin: number | null;
}

type Scored = Pick<PlatformLeaderboard, "metric_label" | "higher_is_better"> & { rows: RankingRow[] };
type Tested = Pick<Evaluation, "task" | "input_language" | "output_language">;

const isElo = (metric: string) => /elo/i.test(metric);

/** The scorer splits Tibetan into syllables, also for a "word" error rate. */
const metricOf = (metric: string, test: Tested) =>
  errorUnit(metric) === "words" && /^bo\b/.test(resultLanguage(test)) ? "Syllable Error Rate" : metric;

/** An Elo rating as wins in 100 comparisons, on average over the other AIs in
 *  ``ratings``: the expected result the ratings are made from. The rating
 *  itself has no meaning outside its test. */
const winsOf = (rating: number, ratings: number[]) =>
  (100 * (ratings.reduce((sum, other) => sum + 1 / (1 + 10 ** ((other - rating) / 400)), 0) - 0.5)) / (ratings.length - 1);

/** How far two results of about ``comparisons`` comparisons each can be apart
 *  by chance (95%), in wins of 100. */
const variance = (comparisons: number) => 5000 / comparisons;
const marginOf = (sum: number) => (Number.isFinite(sum) && sum > 0 ? 1.96 * Math.sqrt(sum) : null);

/** The whole ranking of one test. */
export function boardOf({ metric_label, higher_is_better, rows }: Scored, test: Tested): Board {
  if (!isElo(metric_label) || rows.length < 2)
    return { metric: metricOf(metric_label, test), higherIsBetter: higher_is_better, rows, margin: null };
  const ratings = rows.map((row) => row.score);
  return {
    metric: WINS,
    higherIsBetter: true,
    rows: rows.map((row) => ({ ...row, score: winsOf(row.score, ratings) })),
    margin: marginOf(variance(Math.min(...rows.map((row) => row.sample_count ?? NaN)))),
  };
}

// ------------------------------------------------------------ several tests

const metric = (test: Evaluation) => test.top_performing?.metric_label ?? "";
/** Tests graded in the same way, on the same scale, have the same key; an average of others would mislead. */
const gradingOf = (test: Evaluation) =>
  [rankingMethod(test), isElo(metric(test)) ? WINS : errorUnit(metricOf(metric(test), test)) ?? foldName(metric(test))].join();
const languagesOf = (test: Evaluation) =>
  [resultLanguage(test), test.task === "translation" ? test.input_language : ""].join();
const judgedByAI = (test: Evaluation) => test.top_performing?.method === "ai";

/**
 * The tests of one kind of work that can be one ranking, the main one first:
 * the same languages, graded in the same way. An AI that grades without the correct
 * answers does not count beside one that has them.
 */
export function testsOfOneRanking(tests: Evaluation[]): Evaluation[] {
  const withAnswers = tests.filter((test) => judgedByAI(test) && test.reference_mode === "reference");
  const counting = tests.filter((test) => test.can_view_results && test.top_performing
    && !(judgedByAI(test) && test.reference_mode !== "reference" && withAnswers.some((other) => languagesOf(other) === languagesOf(test))));
  const main = mainTest(counting);
  // A test that does not state its language may be in another one.
  return !main ? [] : [main, ...(resultLanguage(main) ? counting : [])
    .filter((test) => test !== main && gradingOf(test) === gradingOf(main) && languagesOf(test) === languagesOf(main))];
}

const TIBETAN = "Tibetan Buddhism";
const EAST_ASIAN = "East Asian Buddhism";
/** The traditions among the context tags, and the tradition a school is part of. */
const TRADITIONS = new Map(Object.entries({
  "Early Buddhism": "Early Buddhism", "Theravada": "Theravada", [EAST_ASIAN]: EAST_ASIAN, [TIBETAN]: TIBETAN,
  Geluk: TIBETAN, Gelug: TIBETAN, Kagyu: TIBETAN, Nyingma: TIBETAN, Sakya: TIBETAN, Jonang: TIBETAN,
  Chan: EAST_ASIAN, Zen: EAST_ASIAN, "Pure Land": EAST_ASIAN,
}).map(([tag, tradition]) => [foldName(tag), tradition]));

/** Tests about the same tradition have the same key; "" when it is not stated. */
const traditionOf = (test: Evaluation) =>
  [...new Set(test.tags.flatMap((tag) => TRADITIONS.get(foldName(tag)) ?? []))].sort().join();

export interface TestResult {
  test: Evaluation;
  leaderboard: Scored;
}

/** The same AI in two tests: tests give it ids of their own, so its name and its skill count. */
const nameOf = (row: RankingRow) => foldName(`${row.name}|${row.skill_name ?? ""}`);

/**
 * One ranking from the results of several tests, the main one first: the
 * average, where each tradition counts the same, of the AIs that took all of
 * them. A test that shares too few AIs with the main one stays out: with it,
 * the ranking would lose more than half of its AIs.
 */
export function combine(results: TestResult[]): { tests: Evaluation[]; board: Board } {
  const [main, ...others] = results;
  const rowsOf = new Map(results.map((result) => [result, new Map([...result.leaderboard.rows].reverse().map((row) => [nameOf(row), row]))]));
  let shared = [...rowsOf.get(main)!.keys()].reverse();
  const least = Math.max(2, shared.length / 2);
  const both = (result: TestResult) => shared.filter((name) => rowsOf.get(result)!.has(name));
  const counted = [main];
  const mostShared = new Map(others.map((result) => [result, both(result).length]));
  for (const result of others.sort((a, b) => mostShared.get(b)! - mostShared.get(a)!)) {
    const left = both(result);
    if (left.length < least) continue;
    shared = left;
    counted.push(result);
  }
  if (counted.length === 1) return { tests: [main.test], board: boardOf(main.leaderboard, main.test) };

  const boards = counted.map(({ leaderboard, test }, index) =>
    boardOf({ ...leaderboard, rows: shared.map((name) => rowsOf.get(counted[index])!.get(name)!) }, test));
  const traditions = counted.map(({ test }) => traditionOf(test));
  const weights = traditions.map((tradition) =>
    1 / new Set(traditions).size / traditions.filter((other) => other === tradition).length);
  const sum = (value: (board: Board) => number) => boards.reduce((total, board, index) => total + weights[index] * value(board), 0);
  const { metric, higherIsBetter } = boards[0];
  const rows = shared.map((_, index): RankingRow => ({
    ...boards[0].rows[index],
    score: sum((board) => board.rows[index].score),
    sample_count: boards.reduce((total, board) => total + (board.rows[index].sample_count ?? NaN), 0) || null,
    // Answers of different tests have different lengths: their costs are no average.
    avg_cost_usd: null,
  })).sort((a, b) => (higherIsBetter ? b.score - a.score : a.score - b.score)).map((row, index) => ({ ...row, rank: index + 1 }));
  return {
    tests: counted.map(({ test }) => test),
    board: {
      metric, higherIsBetter, rows,
      margin: marginOf(boards.reduce((total, board, index) => total + ((board.margin ?? NaN) / 1.96 * weights[index]) ** 2, 0)),
    },
  };
}

// ------------------------------------------------------------------ drawing

/** The most bars in one chart. */
export const MAX_BARS = 15;

/** The rows of a chart, best first. */
export const drawnRows = ({ rows }: Pick<Board, "rows">) => [...rows].sort((a, b) => a.rank - b.rank).slice(0, MAX_BARS);

/** The scale of a chart: the same for its bars and for every number beside it. */
export const boardScale = (board: Board) =>
  chartScale(drawnRows(board).map((row) => row.score), board.metric, board.higherIsBetter, board.margin);
