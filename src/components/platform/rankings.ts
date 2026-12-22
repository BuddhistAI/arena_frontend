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

const CHOICE_KEY = "buddhistai.best-ai-language.v1";

/** Remembers a choice for the language the site is in now: a person who
 *  changes the site's language starts with results in the new one. */
export function rememberChoice(locale: string, choice: LanguageChoice): void {
  try {
    window.localStorage.setItem(CHOICE_KEY, JSON.stringify({ locale, ...choice }));
  } catch {
    // Without storage the choice still stands in the address.
  }
}

export function rememberedChoice(locale: string): LanguageChoice | null {
  try {
    const stored = JSON.parse(window.localStorage.getItem(CHOICE_KEY) ?? "null");
    if (stored?.locale === locale && typeof stored.language === "string" && typeof stored.from === "string")
      return { language: stored.language, from: stored.from };
  } catch {
    // Missing or unreadable storage is no choice.
  }
  return null;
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
  /** What the numbers are, in words: "Mistakes per 100 characters". */
  metric: string;
  /** What a longer or shorter bar means, and where the bars start. */
  note: string;
  /** The number to write at a bar. */
  text: (score: number) => string;
  /** A bar's length in percent; null when no honest bar can be drawn. */
  length: (score: number) => number | null;
}

const isElo = (metric: string) => /elo/i.test(metric);

/** The name of what a test measures; an Elo rating in the site's language. */
export const metricName = (metric: string) => (isElo(metric) ? i18n.t("site.find.chart.elo") : metric);

/**
 * How to draw a ranking's scores. Bars start at zero. An Elo rating has no
 * natural zero, so its bars start at a round number under the lowest rating
 * and the note says so.
 */
export function chartScale(scores: number[], metric: string, higherIsBetter: boolean): ChartScale {
  const known = scores.filter(Number.isFinite);
  const most = Math.max(...known);
  const least = Math.min(...known);
  const unit = higherIsBetter ? null : errorUnit(metric);
  const elo = isElo(metric);
  const start = elo ? Math.floor((least - (most - least || 50) * 0.25) / 50) * 50 : 0;
  const drawable = known.length > 0 && least >= start && most > start;
  // One digit after the point for every bar, so close results stay apart.
  const number = new Intl.NumberFormat(i18n.language, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const eloHow = i18n.t("site.find.chart.eloHow");
  return {
    metric: unit ? i18n.t(`site.find.chart.${unit}`) : metricName(metric),
    note: !drawable ? i18n.t(higherIsBetter ? "platform.ranking.higherIsBetter" : "platform.ranking.lowerIsBetter")
      : elo ? `${eloHow}${sentenceGap(eloHow)}${i18n.t("site.find.chart.start", { start: formatScore(start, metric) })}`
        : i18n.t(unit ? "site.find.chart.fewer" : higherIsBetter ? "site.find.chart.higher" : "site.find.chart.lower"),
    text: (score) => (unit && Number.isFinite(score) ? number.format(score * 100) : formatScore(score, metric)),
    length: (score) => (drawable && Number.isFinite(score) ? ((score - start) / (most - start)) * 100 : null),
  };
}
