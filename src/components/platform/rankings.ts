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

/** Who judged a test's results, in one of four forms. ``results`` are those on
 *  the page, when they can be others than those the rankings use. */
export function judgedBy(evaluation: Evaluation, results?: { method: EvaluationMethod; metric_label: string }): string {
  const method = results?.method ?? rankingMethod(evaluation);
  if (method === "ai" || isGemba((results ?? evaluation.top_performing)?.metric_label)) return "site.find.card.judgedAi";
  if (method === "script") return "site.find.card.judgedScript";
  return evaluation.participant_access === "team" ? "site.find.card.judgedInvited" : "site.find.card.judgedOpen";
}

// ---------------------------------------------------------------- languages

/** A transcription is in the language of the pages or the recording. */
export const isTranscription = (task: string) => task === "ocr" || task === "transcription";
/** The name of a kind of transcription: what goes in, in plain words. */
export const transcriptionKind = (task: string) => (task === "ocr" ? "platform.tasks.ocr" : "platform.tasks.transcription");

/** The language a test's results are in: of the AI's answer, or of the
 *  material for a transcription. "" when the test does not record it. The
 *  language of the original says nothing about that of a translation. */
export function resultLanguage(evaluation: Pick<Evaluation, "task" | "input_language" | "output_language">): string {
  const input = evaluation.input_language ?? "";
  const output = evaluation.output_language === "same" ? "" : evaluation.output_language ?? "";
  return isTranscription(evaluation.task) ? input || output : evaluation.task === "translation" ? output : output || input;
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

/** The metric of a ranking whose Elo ratings are given as wins in 100 comparisons. */
export const WINS = "wins";

export interface ChartScale {
  /** What the numbers are, in words: "Characters right, out of 100". */
  metric: string;
  /** The line of the best AI already says what the numbers are. */
  plain: boolean;
  /** False when the shorter bar is the better one. */
  higherIsBetter: boolean;
  /** Where the bars start, in words; "" when they start at zero. */
  start: string;
  /** How to read the numbers. */
  note: string;
  /** What the numbers do not say, in words that always stand beside them; "" when they say it themselves. */
  caution: string;
  /** Which differences say nothing, in words; "" for one AI. */
  chance: string;
  /** The number to write at a bar. */
  text: (score: number) => string;
  /** The number of the best AI in full words: "81 wins in 100 comparisons (estimate)". */
  headline: (score: number) => string;
  /** The number with its meaning, "81 wins in 100"; "" when it is the test's own score. */
  meaning: (score: number) => string;
  /** How far the best is ahead of number 2, in words; "" when a score is missing. */
  lead: (first: number, second: number) => string;
  /** The same, shorter, after the number itself: "6 more than number 2". */
  ahead: (first: number, second: number) => string;
  /** What makes an AI the best here, in a sentence. */
  best: string;
  /** How far an AI is below the best, after its number: "5 fewer than number 1"; "" for the best and when a score is missing. */
  below: (score: number, best: number) => string;
  /** The mistakes behind what is right out of 100; "" for other results. */
  mistakes: (score: number) => string;
  /** A bar's length in percent; null when no honest bar can be drawn. */
  length: (score: number) => number | null;
  /** The same from zero, for charts without a scale beside the bars: 100 has
   *  the full height in all of them, where the numbers are out of 100. */
  fromZero: (score: number) => number | null;
  /** The lines of the scale, from where the bars start. */
  ticks: { text: string; length: number }[];
}

const formatNumber = (value: number, digits: number, least = 0) =>
  new Intl.NumberFormat(i18n.language, { minimumFractionDigits: least, maximumFractionDigits: digits }).format(value);

/**
 * How to draw a ranking's scores. An error rate is turned into what is right
 * out of 100, so that the best AI has the longest bar, unless an AI made more
 * than 100 mistakes; the scale then goes up to 100, so that it also shows how
 * much is missing. Bars start at zero, but bars for 97 and 88 right out of 100
 * look the same from zero. Those start so far under the lowest number that it
 * has at least half the length of the best, and the chart says so.
 */
export function chartScale(scores: number[], metric: string, higherIsBetter: boolean, margin: number | null = null): ChartScale {
  const wins = metric === WINS;
  const unit = higherIsBetter ? null : errorUnit(metric);
  const given = scores.filter(Number.isFinite);
  const right = Boolean(unit) && given.every((score) => score >= 0 && score <= 1);
  /** The number at the bar, from the server's score. */
  const shown = (score: number) => (right ? 100 - score * 100 : unit ? score * 100 : score);
  const known = given.map(shown);
  // One digit for what is right, two when an AI with mistakes would show 100.
  const digits = wins ? 0 : !unit ? 4 : right && known.some((value) => value < 100 && value >= 99.95) ? 2 : 1;
  const most = Math.max(...known);
  const least = Math.min(...known);
  const top = right || wins ? 100 : most;
  const from = right && most > least ? least - Math.max(most - least, top - most, 5) : 0;
  const drawable = known.length > 0 && least >= 0 && top > 0;
  // Four lines or so, at round numbers, the first where the bars start.
  const about = (top - Math.max(0, from)) / 4;
  const size = 10 ** Math.floor(Math.log10(about));
  const step = ([1, 2, 2.5, 5].find((round) => round * size >= about) ?? 10) * size;
  const start = Math.floor(Math.max(0, from) / step) * step;
  const length = (value: number) => ((value - start) / (top - start)) * 100;
  const lines = drawable ? Array.from({ length: Math.floor((top - start) / step + 1e-9) + 1 }, (_, n) => start + n * step) : [];
  const join = (...parts: string[]) => parts.filter(Boolean).reduce((a, b) => (a ? `${a}${sentenceGap(a)}${b}` : b), "");
  const number = (value: number) => formatNumber(value, digits, unit ? 1 : 0);
  /** The difference of two numbers as they stand at their bars; null when one is missing. */
  const apart = (a: number, b: number) => (Number.isFinite(a) && Number.isFinite(b) ? Math.abs(Number(shown(a).toFixed(digits)) - Number(shown(b).toFixed(digits))) : null);
  const kind = wins ? WINS : right ? unit : "other";
  // A smaller difference can be chance. Pages and recordings differ, so less
  // than 1 in 100 says little, whatever the number of items.
  const sure = margin ?? (right ? 1 : 0);
  /** A difference that can be chance: "close", or its number when it looks large; "" for others. */
  const unsure = (gap: number, place: 1 | 2) => kind === "other" || gap >= sure ? ""
    : gap <= 10 ? i18n.t("site.find.best.close", { place })
      : i18n.t("site.find.best.maybe", { difference: i18n.t(`site.find.best.${place === 2 ? "ahead" : "behind"}`, { gap: number(gap) }) });
  return {
    metric: right || wins ? i18n.t(`site.find.chart.right.${kind}`) : unit ? i18n.t(`site.find.chart.${unit}`) : metric,
    plain: right || wins,
    higherIsBetter: right || higherIsBetter,
    start: drawable && start > 0 ? i18n.t("site.find.chart.start", { start: formatNumber(start, 1) }) : "",
    note: join(
      right || wins ? i18n.t(`site.find.chart.rightHow.${kind}`) : "",
      drawable && !right && !higherIsBetter ? i18n.t(unit ? "site.find.chart.fewer" : "site.find.chart.lower") : ""),
    best: i18n.t(`site.find.best.how.${right || wins ? kind : "other"}`),
    caution: wins ? i18n.t("site.find.chart.preference") : unit ? "" : /accuracy/i.test(metric) ? i18n.t("site.find.best.accuracy")
      : join(i18n.t("site.find.best.compareOnly"), /\bbleu\b/i.test(metric) ? i18n.t("site.find.chart.bleuHow") : ""),
    // With very few comparisons nearly every difference can be chance: the page says "Early result".
    chance: known.length < 2 ? "" : margin && margin < 50 ? i18n.t("site.find.chart.chanceUnder", { margin: formatNumber(Math.ceil(margin), 0) }) : i18n.t("site.find.chart.chance"),
    text: (score) => (Number.isFinite(score) ? number(shown(score)) : formatScore(score, metric)),
    headline: (score) => (!Number.isFinite(score) ? "" : right || wins ? i18n.t(`site.find.best.${kind}`, { value: number(shown(score)) })
      : `${number(shown(score))} · ${unit ? i18n.t(`site.find.chart.${unit}`) : metric}`),
    meaning: (score) => ((right || wins) && Number.isFinite(score) && shown(score) >= 0 ? i18n.t(`site.find.chart.${wins ? "winsOf" : "rightOf"}`, { count: Number(shown(score).toFixed(digits)), value: number(shown(score)) }) : ""),
    lead: (first, second) => {
      const gap = apart(first, second);
      if (gap === null) return "";
      const words = gap ? i18n.t(`site.find.card.lead.${kind}`, { count: gap, gap: number(gap) }) : i18n.t("site.find.card.lead.same");
      return gap && gap < sure ? i18n.t("site.find.card.lead.chance", { lead: words }) : words;
    },
    ahead: (first, second) => {
      const gap = apart(first, second);
      return gap === null ? "" : !gap ? i18n.t("site.find.card.lead.same")
        : unsure(gap, 2) || i18n.t(kind === "other" ? "site.find.card.lead.other" : "site.find.best.ahead", { gap: number(gap) });
    },
    below: (score, best) => {
      const gap = apart(score, best);
      return gap ? unsure(gap, 1) || i18n.t(`site.find.best.${kind === "other" ? "below" : "behind"}`, { gap: number(gap) }) : "";
    },
    mistakes: (score) => {
      if (!right || !unit || !Number.isFinite(score)) return "";
      const count = Number((score * 100).toFixed(digits));
      return i18n.t(`platform.find.mistakesPer100.${unit}`, { count, value: formatNumber(count, digits) });
    },
    length: (score) => (drawable && Number.isFinite(score) ? length(shown(score)) : null),
    fromZero: (score) => (drawable && Number.isFinite(score) ? (shown(score) / top) * 100 : null),
    // As many digits as the step needs: 0.025 is not 0.03.
    ticks: lines.map((value) => ({ text: formatNumber(value, Math.max(1, 1 - Math.floor(Math.log10(step)))), length: length(value) })),
  };
}

/** Names short enough to stand under a bar: without "Preview" or a build
 *  number at the end, and with spaces to break the line at. Names that would
 *  become the same stay whole. */
export function barNames(names: string[]): string[] {
  const short = names.map((name) => {
    const less = name.replace(/([\s-](preview|\d{1,2}-\d{4}|\d{4,8}))+$/i, "").trim() || name;
    return (less.match(/-/g) ?? []).length > 1 ? less.replace(/-/g, " ") : less;
  });
  return short.map((name, index) => (short.indexOf(name) === short.lastIndexOf(name) ? name : names[index]));
}
