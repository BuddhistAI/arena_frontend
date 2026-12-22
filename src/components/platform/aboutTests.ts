import type { TFunction } from "i18next";
import { runOf } from "../../hooks/useTaskRankings";
import type { Evaluation } from "../../types/platform";
import { formatDate } from "../studio/formUtils";
import { evaluationLink, languageSummary, platformLanguageName, taskLabel, taskNamesEverywhere } from "./platformUtils";
import { isTranscription, rankingMethod, resultLanguage, transcriptionKind } from "./rankings";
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
