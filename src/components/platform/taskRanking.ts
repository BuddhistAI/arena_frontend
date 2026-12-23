import type { TFunction } from "i18next";
import type { Evaluation, EvaluationMethod, PlatformLeaderboard, Recommendation } from "../../types/platform";
import { errorUnit } from "./plainScore";
import type { RankingRow } from "./RankingChart";
import { PRESETS, type PresetId } from "./presets";
import { bestValueOf, byLanguage, chartScale, isTranscription, mainTest, rankingMethod, resultLanguage, sameAnswer, transcriptionKind, WINS, type LanguageChoice } from "./rankings";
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
  /** For each row, how far its number can move by chance, up and down (95%); null when nothing tells it. */
  ranges?: (number | null)[];
}

type Scored = Pick<PlatformLeaderboard, "metric_label" | "higher_is_better" | "reference_mode" | "answer_set_hash"> & { rows: RankingRow[] };
type Tested = Pick<Evaluation, "task" | "input_language" | "output_language">;

const isElo = (metric: string) => /elo/i.test(metric);

/** The scorer splits Tibetan into syllables, also for a "word" error rate. */
const metricOf = (metric: string, test: Tested) =>
  errorUnit(metric) === "words" && /^bo\b/.test(resultLanguage(test)) ? "Syllable Error Rate" : metric;

/** An Elo rating as wins in 100 comparisons, on average over the other AIs in
 *  ``ratings``: the result that the ratings expect, where a tie is half a win.
 *  The rating itself has no meaning outside its test. */
const winsOf = (rating: number, ratings: number[]) =>
  (100 * (ratings.reduce((sum, other) => sum + 1 / (1 + 10 ** ((other - rating) / 400)), 0) - 0.5)) / (ratings.length - 1);

/** How far two results of about ``comparisons`` comparisons each can be apart
 *  by chance (95%), in wins of 100. The last comparisons always move an Elo
 *  rating a little, so many of them do not make it more exact than 7 wins. */
const variance = (comparisons: number) => Math.max(5000 / comparisons, 14.4);
const marginOf = (sum: number) => (Number.isFinite(sum) && sum > 0 ? 1.96 * Math.sqrt(sum) : null);
/** The variance of one result: half of that of a difference of two. */
const ownVariance = (row: RankingRow) => (row.sample_count ? variance(row.sample_count) / 2 : NaN);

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
    ranges: rows.map((row) => marginOf(ownVariance(row))),
  };
}

/** The Best value of a test with its place in the ranking that is shown, or
 *  why there is none (a part of a key), or nothing to say. */
export function valueIn(evaluation: Evaluation, board: Board, method: EvaluationMethod, { costsConfirmed, outdated }: {
  costsConfirmed: boolean;
  /** The ranking is not the one that the Best value was picked from. */
  outdated: boolean;
}): { value: Recommendation | null; noValue: string } {
  const picked = costsConfirmed && !outdated ? bestValueOf(evaluation) : null;
  const value = picked?.method === method ? { ...picked, ...board.rows.find((row) => sameAnswer(row, picked)) } : null;
  return { value, noValue: value ? "" : method === "script" ? "Script" : !costsConfirmed ? "Cost" : outdated ? "" : "Rule" };
}

// ------------------------------------------------------------ several tests

const metric = (test: Evaluation) => test.top_performing?.metric_label ?? "";
/** Tests graded in the same way, on the same scale, have the same key; an average of others would mislead. */
const gradingOf = (test: Evaluation) =>
  [rankingMethod(test), isElo(metric(test)) ? WINS : errorUnit(metricOf(metric(test), test)) ?? foldName(metric(test))].join();
const languagesOf = (test: Evaluation) =>
  [resultLanguage(test), test.task === "translation" ? test.input_language : ""].join();
const judgedByAI = (test: Evaluation) => test.top_performing?.method === "ai";

/** The tests of a kind of work that were graded by an AI without the correct
 *  answers, beside one in the same languages whose AI had them. */
export function gradedWithoutAnswers(tests: Evaluation[]): Evaluation[] {
  const withAnswers = tests.filter((test) => judgedByAI(test) && test.reference_mode === "reference");
  return tests.filter((test) => judgedByAI(test) && test.reference_mode !== "reference"
    && withAnswers.some((other) => languagesOf(other) === languagesOf(test)));
}

/**
 * The tests of one kind of work that can be one ranking, the main one first:
 * the same languages, graded in the same way. Of the versions of a test only
 * one counts, and not one that was graded without the correct answers.
 */
export function testsOfOneRanking(tests: Evaluation[]): Evaluation[] {
  const without = gradedWithoutAnswers(tests);
  const firstVersion = (test: Evaluation): string => {
    const parent = tests.find(({ id }) => id === test.parent_id);
    return parent ? firstVersion(parent) : test.parent_id ?? test.id;
  };
  const versions = new Map<string, Evaluation[]>();
  for (const test of tests.filter((test) => !without.includes(test)))
    versions.set(firstVersion(test), [...(versions.get(firstVersion(test)) ?? []), test]);
  const counting = [...versions.values()].flatMap((same) => mainTest(same) ?? []);
  const main = mainTest(counting);
  // A test that does not state its language may be in another one; without
  // its tradition, nobody knows how much it should count.
  return !main ? [] : [main, ...(resultLanguage(main) ? counting : [])
    .filter((test) => test !== main && gradingOf(test) === gradingOf(main) && languagesOf(test) === languagesOf(main)
      && !traditionsOf(test).length === !traditionsOf(main).length)];
}

/** A kind of work that has one ranking. Pages and recordings need different AIs, so each has its own. */
export interface Kind {
  id: string;
  preset: PresetId;
  tasks: string[];
  label: string;
}
const ORDER = ["knowledge", "transcription", "ocr", "translation"];
/** In the order of the tabs. */
export const KINDS: Kind[] = PRESETS.flatMap<Kind>(({ id, tasks, label }) =>
  id === "transcription" ? tasks.map((task) => ({ id: task, preset: id, tasks: [task], label: transcriptionKind(task) })) : [{ id, preset: id, tasks, label }])
  .sort((a, b) => ORDER.indexOf(a.id) - ORDER.indexOf(b.id));

export const isOfKind = ({ tasks }: Pick<Kind, "tasks">, { task }: Pick<Evaluation, "task">) =>
  tasks.includes(task === "qa" ? "question_answer" : task);

/** The tests that lead a kind of work: in the language, or else among the closest other results. */
export function leadOf(tests: Evaluation[], choice: LanguageChoice): Evaluation[] {
  const { matching, closest } = byLanguage(tests, choice);
  return testsOfOneRanking(matching.length ? matching : closest);
}

/** The languages in the address of a kind's tab, so that it opens at the ranking of ``test``. */
export const languagesInAddress = (test: Evaluation): [string, string][] =>
  isTranscription(test.task) ? [["input_language", resultLanguage(test)]]
    : [...(test.task === "translation" ? [["input_language", test.input_language ?? ""] as [string, string]] : []), ["output_language", resultLanguage(test)]];

const TIBETAN = "Tibetan Buddhism";
const EAST_ASIAN = "East Asian Buddhism";
/** The traditions among the context tags, and the tradition a school is part of. */
const TRADITIONS = new Map(Object.entries({
  "Early Buddhism": "Early Buddhism", "Theravada": "Theravada", [EAST_ASIAN]: EAST_ASIAN, [TIBETAN]: TIBETAN,
  Geluk: TIBETAN, Gelug: TIBETAN, Kagyu: TIBETAN, Nyingma: TIBETAN, Sakya: TIBETAN, Jonang: TIBETAN,
  Dzogchen: TIBETAN, Mahamudra: TIBETAN,
  Chan: EAST_ASIAN, Zen: EAST_ASIAN, "Pure Land": EAST_ASIAN,
}).map(([tag, tradition]) => [foldName(tag), tradition]));

/** The tradition that a tag of a test names, or a school that is part of it. */
const traditionOf = (tag: string, { tag_names }: Evaluation) =>
  TRADITIONS.get(foldName(tag)) ?? TRADITIONS.get(foldName(tag_names?.[tag]?.en ?? ""));
export const traditionsOf = (test: Evaluation) => [...new Set(test.tags.flatMap((tag) => traditionOf(tag, test) ?? []))];

/** The name of a tradition that is a tag itself, and that ``tag``, a school, is part of. */
const partOf = (tag: string, test: Evaluation) => {
  const tradition = traditionOf(tag, test);
  const own = (other: string) => [other, test.tag_names?.[other]?.en ?? ""].some((name) => tradition && foldName(name) === foldName(tradition));
  return tradition && !own(tag) ? test.tags.find(own) : undefined;
};

/** What tests are about, their traditions first: they decide how much a test counts. */
export const tagsOf = (tests: Evaluation[]) =>
  tests.flatMap((test) => test.tags.map((tag) => ({ tag, names: test.tag_names?.[tag], partOf: partOf(tag, test), tradition: Boolean(traditionOf(tag, test)) })))
    .sort((a, b) => Number(b.tradition) - Number(a.tradition));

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
 * the ranking would lose more than half of its AIs. So does one that grades
 * answers that already count, or whose AI judge had other help.
 */
export function combine(results: TestResult[]): {
  tests: Evaluation[];
  board: Board;
  /** The numbers in a test are not those that were averaged: there, the AIs were compared with others too. */
  recounted: boolean;
} {
  const [main, ...others] = results;
  const rowsOf = new Map(results.map((result) => [result, new Map([...result.leaderboard.rows].reverse().map((row) => [nameOf(row), row]))]));
  let shared = [...rowsOf.get(main)!.keys()].reverse();
  const least = Math.max(2, shared.length / 2);
  const both = (result: TestResult) => shared.filter((name) => rowsOf.get(result)!.has(name));
  const counted = [main];
  const mostShared = new Map(others.map((result) => [result, both(result).length]));
  for (const result of others.sort((a, b) => mostShared.get(b)! - mostShared.get(a)!)) {
    const left = both(result);
    const { reference_mode, answer_set_hash } = result.leaderboard;
    const sameAnswers = answer_set_hash && counted.some(({ leaderboard }) => leaderboard.answer_set_hash === answer_set_hash);
    if (left.length < least || sameAnswers || reference_mode !== main.leaderboard.reference_mode) continue;
    shared = left;
    counted.push(result);
  }
  if (counted.length === 1) return { tests: [main.test], board: boardOf(main.leaderboard, main.test), recounted: false };

  const boards = counted.map(({ leaderboard, test }, index) =>
    boardOf({ ...leaderboard, rows: shared.map((name) => rowsOf.get(counted[index])!.get(name)!) }, test));
  // Each tradition is shared by its tests; without any, the tests count the same.
  const traditions = counted.map(({ test }) => (traditionsOf(test).length ? traditionsOf(test) : [""]));
  const weights = traditions.map((own) => own.reduce((total, tradition) =>
    total + 1 / new Set(traditions.flat()).size / traditions.filter((others) => others.includes(tradition)).length, 0));
  const sum = (value: (board: Board) => number) => boards.reduce((total, board, index) => total + weights[index] * value(board), 0);
  const { metric, higherIsBetter } = boards[0];
  const ranked = shared.map((_, index): { row: RankingRow; range: number | null } => ({
    range: metric === WINS ? marginOf(boards.reduce((total, board, n) => total + weights[n] ** 2 * ownVariance(board.rows[index]), 0)) : null,
    row: {
      ...boards[0].rows[index],
      score: sum((board) => board.rows[index].score),
      sample_count: boards.reduce((total, board) => total + (board.rows[index].sample_count ?? NaN), 0) || null,
      // Answers of different tests have different lengths: their costs are no average.
      avg_cost_usd: null,
    },
  })).sort((a, b) => (higherIsBetter ? b.row.score - a.row.score : a.row.score - b.row.score));
  const rows = ranked.map(({ row }, index) => ({ ...row, rank: index + 1 }));
  return {
    tests: counted.map(({ test }) => test),
    recounted: metric === WINS && counted.some(({ leaderboard }) => leaderboard.rows.length > rows.length),
    board: {
      metric, higherIsBetter, rows, ranges: ranked.map(({ range }) => range),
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

/** Whether the chart shows how far the numbers can move by chance. */
export const hasRanges = (board: Board) => Boolean(board.ranges?.some(Boolean));

/** No number needs the note about chance beside the lines. */
export const allHaveRanges = (board: Board) => Boolean(board.ranges?.length) && !board.ranges!.includes(null);

/** From where to where the number of a row can move by chance; null without a range. */
export function rangeOf(board: Board, row: RankingRow): { low: number; high: number } | null {
  const range = board.ranges?.[board.rows.indexOf(row)];
  return range ? { low: Math.max(0, row.score - range), high: Math.min(100, row.score + range) } : null;
}

/** What the number of the best AI means, and what the bars show, in sentences. */
export function aboutNumbers(board: Board, t: TFunction): string[] {
  const scale = boardScale(board);
  const end = t("site.find.about.end");
  return [
    scale.best,
    board.metric === WINS ? "" : scale.plain ? scale.note : scale.caution,
    hasRanges(board) ? t("site.find.chart.rangeHow") : "",
    allHaveRanges(board) || !scale.chance ? "" : `${scale.chance}${end}`,
    scale.start && `${scale.start}${end}`,
  ].filter(Boolean);
}

/** The most efficient AI of a ranking, or why none can be named (a part of a
 *  key; "" while nothing can be said). */
export function efficientIn({ tests, board, costsConfirmed }: { tests: Evaluation[]; board: Board | null; costsConfirmed: boolean }): { value: Recommendation | null; reason: string } {
  if (!board) return { value: null, reason: "" };
  const [main] = tests;
  const method = rankingMethod(main);
  if (tests.length > 1) return { value: null, reason: method === "script" ? "Script" : tests.some(bestValueOf) ? "Tests" : !costsConfirmed ? "Cost" : "Rule" };
  // The whole ranking can be newer than the list: then its best AI counts,
  // and the pick that came with the list may be out of date.
  const [first] = drawnRows(board);
  const outdated = Boolean(first && main.top_performing) && !sameAnswer(first, main.top_performing!);
  const { value, noValue } = valueIn(main, board, method, { costsConfirmed, outdated });
  return { value, reason: noValue };
}

/** What stands in the place of the most efficient AI: that costs are still to
 *  be measured, or, when costs are not the reason, that there is no clear choice. */
export const costsMissing = (reason: string) => reason === "Cost" || reason === "Script";
export const noPickKey = (reason: string) => `site.find.best.${costsMissing(reason) ? "toMeasure" : reason === "Tests" ? "whyTests" : "whyRule"}`;
