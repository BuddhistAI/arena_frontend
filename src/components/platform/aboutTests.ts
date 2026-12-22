import type { TFunction } from "i18next";
import { runOf } from "../../hooks/useTaskRankings";
import type { ReferenceMode } from "../../types/contributions";
import type { Evaluation, EvaluationMethod } from "../../types/platform";
import { formatDate } from "../studio/formUtils";
import { evaluationLink, languageSummary, platformLanguageName, sentenceGap, taskLabel, taskNamesEverywhere } from "./platformUtils";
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

// --------------------------------------------- one sentence about a test
// (design: docs/designs/2026-12-22-language-in-the-title.md, section 3)

export const inSentences = (...parts: string[]) =>
  parts.filter(Boolean).reduce((text, part) => (text ? `${text}${sentenceGap(text)}${part}` : part), "");

/** The kinds of work with words of their own; "other" for all the rest. */
export type ItemKind = "question" | "translation" | "ocr" | "transcription" | "other";
export const itemKind = (task: string): ItemKind =>
  task === "question_answer" || task === "qa" ? "question" : task === "translation" || task === "ocr" || task === "transcription" ? task : "other";

/** What a test is, from what it has recorded: "50 questions in English, about
 *  Tibetan Buddhism." A part that is missing is left out, but not the
 *  language: people choose by it. */
export function whatIsTested(test: Evaluation, t: TFunction, languages: readonly string[], items = itemCount(test)): string {
  const kind = itemKind(test.task);
  const task = taskLabel(test.task, test.task_names);
  const topics = topicsOf(test, languages, t);
  const language = resultLanguage(test);
  const from = kind === "ocr" || kind === "transcription" ? "" : test.input_language ?? "";
  const names = { language: platformLanguageName(language), from: platformLanguageName(from) };
  const [spoken, missing] = kind === "translation"
    ? from && language ? ["pair", ""] : language ? ["into", "from"] : from ? ["from", "into"] : ["", "one"]
    : !language ? ["", "one"] : from && from !== language ? ["answers", ""] : [kind === "question" ? "question" : "one", ""];
  return inSentences(
    [
      items ? t(`site.find.about.items.${kind}`, { count: items, task }) : t(`site.find.about.noCount.${kind}`, { task }),
      spoken && t(`site.find.about.language.${spoken}`, names),
      topics && kind === "question" ? t("site.find.about.topics", { topics }) : "",
      t("site.find.about.end"),
    ].join(""),
    missing && t(`site.find.about.noLanguage.${missing}`),
    topics && kind !== "question" ? t("site.find.about.alsoTopics", { topics }) : "",
  );
}

/** Who graded a test, and what the AI that graded had. ``results`` are those
 *  on the page: a run can differ from what the test is set to. */
export function whoGraded(test: Evaluation, t: TFunction, { results, reference }: {
  results?: { method: EvaluationMethod; metric_label: string; open: boolean };
  /** Undefined or null when it is not known. */
  reference?: ReferenceMode | null;
} = {}): string {
  const kind = itemKind(test.task);
  const translation = kind === "translation";
  const judge = judgedBy(test, results).replace("site.find.card.judged", "");
  const now = (results ? results.open : summaryOf(test)?.status === "in_progress") ? "Now" : "";
  if (judge === "Open") return t(`site.find.about.who.open${now}`);
  if (judge === "Invited") return t(`site.find.about.who.invited${now}`);
  if (judge === "Script") return t(`site.find.about.who.script${translation ? "Translation" : kind === "ocr" || kind === "transcription" ? "Text" : ""}`);
  // GEMBA is a program that asks an AI: nothing is recorded of what that AI had.
  const known = reference && (results?.method ?? rankingMethod(test)) === "ai";
  return inSentences(t("site.find.about.who.ai"), known ? t(`site.find.about.help.${reference === "reference" ? "yes" : "no"}${translation ? "Translation" : ""}`) : "");
}
