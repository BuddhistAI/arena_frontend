import i18n from "i18next";
import type { Evaluation, EvaluationMethod, Recommendation } from "../../types/platform";
import { errorUnit } from "./plainScore";
import { PRESETS } from "./presets";
import { formatScore, sentenceGap } from "./platformUtils";

// What Best AI for your work shows of each test, and in which order
// (design: docs/designs/2026-12-22-task-rankings.md).

/** The method whose results a card shows. */
export const rankingMethod = (evaluation: Evaluation): EvaluationMethod =>
  evaluation.top_performing?.method ?? evaluation.methods[0] ?? "human";

/** The Best value to show. Never one, or a cost, while the costs of the
 *  run are not confirmed, and never one from another method's results. */
export function bestValueOf(evaluation: Evaluation): Recommendation | null {
  return evaluation.can_view_results && !evaluation.cost_note && evaluation.best_value?.method === rankingMethod(evaluation)
    ? evaluation.best_value : null;
}

export const sameAnswer = (a: Pick<Recommendation, "configuration_id" | "model_id" | "skill_name">, b: typeof a) =>
  a.configuration_id && b.configuration_id
    ? a.configuration_id === b.configuration_id
    : a.model_id === b.model_id && (a.skill_name ?? null) === (b.skill_name ?? null);

/** The GEMBA score comes from a program that asks an AI model for the grades. */
export const isGemba = (metric: string | undefined) => /gemba/i.test(metric ?? "");

/** Who judged a test's results, in one of four forms. */
export function judgedBy(evaluation: Evaluation): string {
  const method = rankingMethod(evaluation);
  if (method === "ai" || isGemba(evaluation.top_performing?.metric_label)) return "site.find.card.judgedAi";
  if (method === "script") return "site.find.card.judgedScript";
  return evaluation.participant_access === "team" ? "site.find.card.judgedInvited" : "site.find.card.judgedOpen";
}

// ---------------------------------------------------------------- languages

/** A transcription is in the language of the pages or the recording. */
export const isTranscription = (task: string) => task === "ocr" || task === "transcription";
/** The name of a kind of transcription: what goes in, in plain words. */
export const transcriptionKind = (task: string) => (task === "ocr" ? "site.find.scanned" : "site.find.recorded");

/** The language a test's results are in: of the AI's answer, or of the
 *  material for a transcription. "" when the test does not record it. */
export function resultLanguage(evaluation: Pick<Evaluation, "task" | "input_language" | "output_language">): string {
  const input = evaluation.input_language ?? "";
  const output = evaluation.output_language === "same" ? "" : evaluation.output_language ?? "";
  return isTranscription(evaluation.task) ? input || output : output || input;
}

/** The site's language as a test records it: both Chinese scripts are "zh". */
export const siteLanguage = (locale: string): string => (/^zh/i.test(locale) ? "zh" : locale.split("-")[0]);

const fold = (value: string | null) => (value ?? "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase();

export interface LanguageChoice {
  /** The language of the results; "" is all languages. */
  language: string;
  /** Translation only: the language translated from; "" is all languages. */
  from: string;
}

/** What the person chose: the language of the answers, the language a
 *  translation is from, and the language of pages or recordings. Each is kept
 *  apart: Tibetan recordings do not ask for translations into Tibetan. */
export type RememberedChoice = Partial<Record<"language" | "from" | "material", string>>;

const CHOICE_KEY = "buddhistai.best-ai-language.v1";

/** Remembers a choice for the language the site is in now: a person who
 *  changes the site's language starts with results in the new one. */
export function rememberChoice(locale: string, choice: RememberedChoice): void {
  try {
    window.localStorage.setItem(CHOICE_KEY, JSON.stringify({ ...rememberedChoice(locale), ...choice, locale }));
  } catch {
    // Without storage the choice still stands in the address.
  }
}

export function rememberedChoice(locale: string): RememberedChoice {
  try {
    const stored = JSON.parse(window.localStorage.getItem(CHOICE_KEY) ?? "null");
    if (stored?.locale === locale)
      return Object.fromEntries((["language", "from", "material"] as const)
        .filter((key) => typeof stored[key] === "string").map((key) => [key, stored[key]]));
  } catch {
    // Missing or unreadable storage is no choice.
  }
  return {};
}

export function forgetChoice(): void {
  try {
    window.localStorage.removeItem(CHOICE_KEY);
  } catch {
    // Nothing was remembered.
  }
}

/** Splits the tests in two, and drops none: those in the chosen languages,
 *  then the others, the closest first. ``closest`` are the others that share
 *  the most with the choice: one of them may lead when nothing matches. */
export function byLanguage(evaluations: Evaluation[], { language, from }: LanguageChoice) {
  const near = (evaluation: Evaluation) =>
    (!language || fold(resultLanguage(evaluation)) === fold(language) ? 2 : 0) +
    (!from || fold(evaluation.input_language) === fold(from) ? 1 : 0);
  const others = evaluations.filter((evaluation) => near(evaluation) < 3).sort((a, b) => near(b) - near(a));
  return {
    matching: evaluations.filter((evaluation) => near(evaluation) === 3),
    others,
    closest: others.filter((evaluation) => near(evaluation) === near(others[0])),
  };
}

// ------------------------------------------------------------------- order

const place = (task: string) => {
  const known = PRESETS.findIndex((preset) => preset.tasks.includes(task === "qa" ? "question_answer" : task));
  return known < 0 ? PRESETS.length : known;
};

/** Knowledge, Translation, Transcription, then other tasks; the server's order within each. */
export const byTask = (evaluations: Evaluation[]): Evaluation[] =>
  [...evaluations].sort((a, b) => place(a.task) - place(b.task));

const comparedAIs = (evaluation: Evaluation) =>
  evaluation.result_summary?.entry_count ?? evaluation.ranking_preview?.rows.length ?? 0;
export const itemCount = (evaluation: Evaluation) =>
  evaluation.result_summary?.case_count ?? evaluation.dataset_case_count ?? evaluation.question_count;

/** The test for the large panel: the one that compares the most AIs, then
 *  the one with the most items, then the newest. */
export function mainTest(evaluations: Evaluation[]): Evaluation | undefined {
  const date = (evaluation: Evaluation) => Date.parse(evaluation.result_summary?.evaluated_at ?? "") || 0;
  return evaluations
    .filter((evaluation) => evaluation.can_view_results && evaluation.top_performing)
    .sort((a, b) => comparedAIs(b) - comparedAIs(a) || (itemCount(b) ?? 0) - (itemCount(a) ?? 0) || date(b) - date(a))[0];
}

// ------------------------------------------------------------------- chart

export interface ChartScale {
  /** What the numbers are, in words: "Characters right, out of 100". */
  metric: string;
  /** False when the shorter bar is the better one. */
  higherIsBetter: boolean;
  /** How to read the numbers, and where the bars start; "" when they need no words. */
  note: string;
  /** The number to write at a bar. */
  text: (score: number) => string;
  /** How far apart two results are, as the numbers at their bars are; "" when they show the same number. */
  gap: (a: number, b: number) => string;
  /** The mistakes behind an accuracy; "" for other results. */
  mistakes: (score: number) => string;
  /** A bar's length in percent; null when no honest bar can be drawn. */
  length: (score: number) => number | null;
  /** The lines of the scale, from where the bars start. */
  ticks: { text: string; length: number }[];
}

const isElo = (metric: string) => /elo/i.test(metric);

/** The name of what a test measures; an Elo rating in the site's language. */
const metricName = (metric: string) => (isElo(metric) ? i18n.t("site.find.chart.elo") : metric);

const formatNumber = (value: number, digits: number, least = 0) =>
  new Intl.NumberFormat(i18n.language, { minimumFractionDigits: least, maximumFractionDigits: digits }).format(value);

/** The lines of a scale: where it starts, then round numbers up to ``most``. */
function ticksOf(start: number, most: number) {
  const about = (most - start) / 4;
  const size = 10 ** Math.floor(Math.log10(about));
  const step = ([1, 2, 5].find((round) => round * size >= about) ?? 10) * size;
  const values = [start];
  // Not one right above the start, where the two numbers would touch.
  for (let n = Math.ceil((start + step / 2) / step); n * step <= most; n += 1) values.push(n * step);
  const digits = Math.max(0, -Math.floor(Math.log10(step)));
  return values.map((value) => ({ text: formatNumber(value, digits), length: ((value - start) / (most - start)) * 100 }));
}

/**
 * How to draw a ranking's scores. An error rate is turned into what is right
 * out of 100, so that the best AI has the longest bar, unless an AI made more
 * than 100 mistakes. Bars start at zero, apart from two kinds of numbers: an
 * Elo rating has no natural zero, and bars for 97 and 88 right out of 100 look
 * the same from zero. Theirs start at a round number so far under the lowest
 * that no bar is less than half of the longest, and the note says so.
 */
export function chartScale(scores: number[], metric: string, higherIsBetter: boolean): ChartScale {
  const unit = higherIsBetter ? null : errorUnit(metric);
  const given = scores.filter(Number.isFinite);
  const right = Boolean(unit) && given.every((score) => score >= 0 && score <= 1);
  const elo = isElo(metric);
  /** The number at the bar, from the server's score. */
  const shown = (score: number) => (right ? 100 - score * 100 : unit ? score * 100 : score);
  const digits = elo ? 0 : unit ? 1 : 4;
  const known = given.map(shown);
  const most = Math.max(...known);
  const least = Math.min(...known);
  const round = elo ? 50 : 5;
  const under = least - (most - least || (elo ? 50 : least));
  const start = elo ? Math.floor(under / round) * round : right ? Math.max(0, Math.floor(under / round) * round) : 0;
  const drawable = known.length > 0 && least >= start && most > start;
  const join = (...parts: string[]) => parts.filter(Boolean).reduce((a, b) => (a ? `${a}${sentenceGap(a)}${b}` : b), "");
  const rounded = (score: number) => Number(shown(score).toFixed(digits));
  return {
    metric: right ? i18n.t(`site.find.chart.right.${unit}`) : unit ? i18n.t(`site.find.chart.${unit}`) : metricName(metric),
    higherIsBetter: right || higherIsBetter,
    note: join(
      elo ? i18n.t("site.find.chart.eloHow") : right ? i18n.t(`site.find.chart.rightHow.${unit}`)
        : /\bbleu\b/i.test(metric) ? i18n.t("site.find.chart.bleuHow") : "",
      drawable && start > 0 ? i18n.t("site.find.chart.start", { start: formatNumber(start, 0) }) : "",
      drawable && !right && !higherIsBetter ? i18n.t(unit ? "site.find.chart.fewer" : "site.find.chart.lower") : ""),
    text: (score) => (Number.isFinite(score) ? formatNumber(shown(score), digits, unit ? 1 : 0) : formatScore(score, metric)),
    gap: (a, b) => {
      const gap = Math.abs(rounded(a) - rounded(b));
      return gap > 0 && Number.isFinite(gap) ? formatNumber(gap, digits, unit ? 1 : 0) : "";
    },
    mistakes: (score) => (right && unit && Number.isFinite(score)
      ? i18n.t(`platform.find.mistakesPer100.${unit}`, { count: score * 100, value: formatNumber(score * 100, 1) }) : ""),
    length: (score) => (drawable && Number.isFinite(score) ? ((shown(score) - start) / (most - start)) * 100 : null),
    ticks: drawable ? ticksOf(start, most) : [],
  };
}
