import type { TFunction } from "i18next";
import { runOf } from "../../hooks/useTaskRankings";
import type { ReferenceMode } from "../../types/contributions";
import type { Evaluation, EvaluationMethod } from "../../types/platform";
import { formatDate } from "../studio/formUtils";
import { evaluationLink, languageSummary, platformLanguageName, taskLabel, taskNamesEverywhere } from "./platformUtils";
import { isTranscription, itemCount, judgedBy, rankingMethod, resultLanguage, transcriptionKind } from "./rankings";
import { tagsOf } from "./taskRanking";
import { foldName, tagLabel } from "./termNames";

// What a ranking says about its tests, in words.

export const resultsLink = (evaluation: Evaluation) => {
  const run = runOf(evaluation);
  return evaluationLink("/evaluations", evaluation.id, { method: rankingMethod(evaluation), ...(run ? { run_id: run } : {}) });
};

/** The task and the language of a test. A transcription is named by its
 *  material, as on its tab, and has one language, whatever else the test records. */
export function taskAndLanguage(evaluation: Evaluation, t: TFunction): [string, string] {
  const language = resultLanguage(evaluation);
  const transcription = isTranscription(evaluation.task);
  return [
    transcription ? t(transcriptionKind(evaluation.task)) : taskLabel(evaluation.task, evaluation.task_names),
    !language ? t("site.find.notRecorded") : transcription ? platformLanguageName(language) : languageSummary(evaluation),
  ];
}

/** The summary of the results that are shown. */
export const summaryOf = (evaluation: Evaluation) =>
  evaluation.result_summary?.method === rankingMethod(evaluation) ? evaluation.result_summary : null;
/** The results can still change: the test is not completed. */
export const isOpen = (evaluation: Evaluation) => (summaryOf(evaluation)?.status ?? "completed") !== "completed";
export const dateOf = (evaluation: Evaluation, t: TFunction) => {
  const date = summaryOf(evaluation)?.evaluated_at;
  return date ? t("site.find.card.date", { date: formatDate(date) }) : t("site.find.card.noDate");
};
/** The date of a ranking: with several tests, how many they are and the newest date. */
export function datesOf(tests: Evaluation[], t: TFunction): string {
  const time = (test: Evaluation) => Date.parse(summaryOf(test)?.evaluated_at ?? "") || 0;
  const newest = tests.reduce((latest, test) => (time(test) > time(latest) ? test : latest));
  if (tests.length < 2) return dateOf(newest, t);
  return time(newest) ? t("site.find.columns.latest", { count: tests.length, date: dateOf(newest, t) }) : t("site.find.count", { count: tests.length });
}

/** What a ranking covers, traditions first: it is not about all of Buddhism. A tag can also repeat the task. */
export function coversOf(tests: Evaluation[], languages: readonly string[]): string[] {
  const taskNames = taskNamesEverywhere(tests[0].task, languages).map(foldName);
  return [...new Set(tagsOf(tests).filter(({ tag }) => !taskNames.includes(foldName(tag)))
    .map(({ tag, names }) => tagLabel(tag, names)))].slice(0, 6);
}

/** The same for one test in words: a school stands in brackets after its tradition. */
function topicsOf(test: Evaluation, languages: readonly string[], t: TFunction): string {
  const covers = coversOf([test], languages);
  const tags = tagsOf([test]).map(({ tag, names, partOf }) => ({ tag, label: tagLabel(tag, names), partOf }));
  const labelOf = (tag?: string) => tags.find((other) => other.tag === tag)?.label;
  const parentOf = (label: string) => {
    const parent = labelOf(tags.find((other) => other.label === label)?.partOf);
    return parent && covers.includes(parent) ? parent : undefined;
  };
  const gap = t("site.find.about.gap");
  return covers.filter((label) => !parentOf(label)).map((label) => {
    const schools = covers.filter((other) => parentOf(other) === label);
    return schools.length ? t("site.find.about.schools", { tradition: label, schools: schools.join(gap) }) : label;
  }).join(gap);
}

// --------------------------------------------- a few words about a test
// (design: docs/designs/2026-12-22-less-text-rankings.md)

/** The kinds of work with words of their own; "other" for all the rest. */
export type ItemKind = "question" | "translation" | "ocr" | "transcription" | "other";
export const itemKind = (task: string): ItemKind =>
  task === "question_answer" || task === "qa" ? "question" : task === "translation" || task === "ocr" || task === "transcription" ? task : "other";

/** What a test is, in a few words: "50 questions", "English", "Tibetan
 *  Buddhism (Geluk)". A part that is missing is left out, but not the language:
 *  people choose by it. */
export function testFacts(test: Evaluation, t: TFunction, languages: readonly string[], items = itemCount(test)): string[] {
  const kind = itemKind(test.task);
  const task = taskLabel(test.task, test.task_names);
  const { input_language: from, output_language: to } = test;
  // With one of the two languages of a translation missing, say which one.
  const half = kind === "translation" && Boolean(from) !== Boolean(to);
  const side = (code: string) => code ? platformLanguageName(code) : t("site.find.notRecorded");
  return [
    items ? t(`site.find.about.items.${kind}`, { count: items, task }) : kind === "other" ? task : "",
    half ? `${side(from)} → ${side(to)}` : taskAndLanguage(test, t)[1],
    topicsOf(test, languages, t),
  ].filter(Boolean);
}

/** What "Graded by ..." does not say: what a program compared with, or what an
 *  AI that graded had; "" when there is nothing to add. ``results`` are those
 *  on the page: a run can differ from what the test is set to. */
export function gradingNote(test: Evaluation, t: TFunction, { results, reference }: {
  results?: { method: EvaluationMethod; metric_label: string };
  /** Undefined or null when it is not known. */
  reference?: ReferenceMode | null;
} = {}): string {
  const kind = itemKind(test.task);
  const translation = kind === "translation";
  const judge = judgedBy(test, results);
  if (judge === "site.find.card.judgedScript") return translation || kind === "ocr" || kind === "transcription" ? t(`site.find.about.script${translation ? "Translation" : "Text"}`) : "";
  // GEMBA is a program that asks an AI: nothing is recorded of what that AI had.
  if (judge !== "site.find.card.judgedAi" || !reference || (results?.method ?? rankingMethod(test)) !== "ai") return "";
  return t(`site.find.about.help.${reference === "reference" ? "yes" : "no"}${translation ? "Translation" : ""}`);
}
