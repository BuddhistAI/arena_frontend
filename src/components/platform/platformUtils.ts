import i18n from "i18next";
import { getLanguageName } from "../../utils/const";
import type {
  Evaluation,
  EvaluationFilters,
  EvaluationMethod,
  EvaluationResultSummary,
  LanguageOption,
  PlatformOption,
  ScopeSelection,
  TermNames,
} from "../../types/platform";
import { knownNames, termName } from "./termNames";

type ResultSortable = {
  id: string;
  result_summary?: EvaluationResultSummary | null;
  can_view_results?: boolean;
  top_performing?: unknown;
};

/** Mirrors server ordering, which is applied before catalogue pagination. */
export function compareEvaluationResults(a: ResultSortable, b: ResultSortable): number {
  function evidence(item: ResultSortable) {
    const result = item.can_view_results === false ? null : item.result_summary;
    const hasResults = result?.has_results ?? (item.can_view_results !== false && Boolean(item.top_performing));
    const group = result?.status === "completed" && hasResults ? 0 : hasResults ? 1 : result?.status === "in_progress" ? 2 : 3;
    const parsedDate = result?.evaluated_at ? Date.parse(result.evaluated_at) : NaN;
    return {
      group,
      date: Number.isFinite(parsedDate) ? parsedDate : -Infinity,
      comparisons: result?.comparison_count ?? 0,
      entries: result?.entry_count ?? 0,
    };
  }
  const left = evidence(a);
  const right = evidence(b);
  return left.group - right.group ||
    (left.date === right.date ? 0 : left.date > right.date ? -1 : 1) ||
    right.comparisons - left.comparisons ||
    right.entries - left.entries ||
    a.id.localeCompare(b.id);
}

export const responseCostNote = (options?: { lng?: string }): string =>
  i18n.t("platform.cost.responseNote", options);
export const incompleteCostNote = (): string =>
  i18n.t("platform.cost.incompleteNote");

export function withoutCostNote(
  text: string | null | undefined,
  note: string | null | undefined,
): string {
  return (note ? text?.replace(note, "") : text)?.trim() ?? "";
}

export function methodLabel(method: EvaluationMethod): string {
  return i18n.t(`platform.methods.${method}`);
}

export function methodFrom(
  value: string | null,
  fallback: EvaluationMethod = "human",
): EvaluationMethod {
  return value === "human" || value === "ai" || value === "script"
    ? value
    : fallback;
}

export function platformLanguageName(code: string): string {
  return getLanguageName(code) ?? code;
}

/**
 * The languages a picker offers: the backend's list, plus any selected code
 * it lacks (or has not loaded yet), so a select always shows its value.
 */
export function languageChoices(
  languages: LanguageOption[] = [],
  selected: string[] = [],
): LanguageOption[] {
  const labels = new Map(languages.map(({ code, label }) => [code, label]));
  for (const code of selected)
    if (code && code !== "same" && !labels.has(code)) labels.set(code, code);
  return [...labels]
    // The backend's names are English; the app's are in the site's language.
    .map(([code, label]) => ({ code, label: getLanguageName(code) ?? label }))
    .sort((a, b) => a.label.localeCompare(b.label));
}

export function languageSummary(
  evaluation: Pick<Evaluation, "input_language" | "output_language">,
): string {
  const input = platformLanguageName(evaluation.input_language);
  const output = platformLanguageName(evaluation.output_language);
  if (!input && !output) return i18n.t("platform.languages.notSpecified");
  if (!output || input === output) return input || output;
  return input ? `${input} → ${output}` : output;
}

export function scopeFromParams(params: URLSearchParams): ScopeSelection {
  const tags = [
    ...params.getAll("tag"),
    ...(params.get("tags")?.split(",") ?? []),
  ]
    .map((tag) => tag.trim())
    .filter(Boolean);
  return {
    input_language: params.get("input_language") ?? params.get("from") ?? "",
    output_language: params.get("output_language") ?? params.get("to") ?? "",
    tags: [...new Set(tags)],
  };
}

// Only language preferences persist. Explicit links (including individual
// evaluation links) take precedence over the browser's last selection.
export const LANGUAGE_PREFERENCES_KEY = "buddhistai.language-preferences.v1";

export function rememberLanguages(scope: Pick<ScopeSelection, "input_language" | "output_language">): void {
  try {
    window.localStorage.setItem(LANGUAGE_PREFERENCES_KEY, JSON.stringify({
      input_language: scope.input_language,
      output_language: scope.output_language === "same" && !scope.input_language ? "" : scope.output_language,
    }));
  } catch {
    // Browsers that disable storage can still use URL-based filters.
  }
}

export function clearRememberedLanguages(): void {
  rememberLanguages({ input_language: "", output_language: "" });
}

export function discoveryScopeFromParams(params: URLSearchParams): ScopeSelection {
  const scope = scopeFromParams(params);
  if (["input_language", "output_language", "from", "to"].some(key => params.has(key)) ||
      (params.get("evaluation") && params.get("evaluation") !== "all")) return scope;
  try {
    const stored = JSON.parse(window.localStorage.getItem(LANGUAGE_PREFERENCES_KEY) ?? "null");
    if (stored && typeof stored.input_language === "string" && typeof stored.output_language === "string") {
      const input = stored.input_language;
      return { ...scope, input_language: input, output_language: stored.output_language === "same" && !input ? "" : stored.output_language };
    }
  } catch {
    // Missing, invalid or unavailable storage is equivalent to no preference.
  }
  return scope;
}

export function rememberLanguageChange(previous: ScopeSelection, next: ScopeSelection): void {
  if (previous.input_language !== next.input_language || previous.output_language !== next.output_language) {
    rememberLanguages(next);
  }
}

export function applyScopeToParams(
  params: URLSearchParams,
  scope: ScopeSelection,
): URLSearchParams {
  const next = new URLSearchParams(params);
  for (const key of [
    "input_language",
    "output_language",
    "from",
    "to",
    "tag",
    "tags",
  ])
    next.delete(key);
  if (scope.input_language) next.set("input_language", scope.input_language);
  if (scope.output_language) next.set("output_language", scope.output_language);
  scope.tags.forEach((tag) => next.append("tag", tag));
  return next;
}

export function scopeApiFilters(scope: ScopeSelection): EvaluationFilters {
  return {
    input_language: scope.input_language || undefined,
    output_language:
      (scope.output_language === "same"
        ? scope.input_language
        : scope.output_language) || undefined,
    tags: scope.tags,
  };
}

export function hasScopeFilters(scope: ScopeSelection): boolean {
  return Boolean(
    scope.input_language || scope.output_language || scope.tags.length,
  );
}

/** Deep links outside the current list page still have to match visible filters. */
export function evaluationMatchesScope(
  evaluation: Evaluation,
  scope: ScopeSelection,
  task?: string,
): boolean {
  const fold = (value: string) =>
    value
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLocaleLowerCase();
  const output =
    scope.output_language === "same"
      ? scope.input_language
      : scope.output_language;
  return (
    (!task || evaluation.task === task) &&
    (!scope.input_language ||
      fold(evaluation.input_language) === fold(scope.input_language)) &&
    (!output || fold(evaluation.output_language) === fold(output)) &&
    scope.tags.every((tag) =>
      evaluation.tags.some((candidate) => fold(candidate) === fold(tag)),
    )
  );
}

export function evaluationLink(
  path: string,
  id: string,
  extra: Record<string, string> = {},
): string {
  return `${path}?${new URLSearchParams({ evaluation: id, ...extra }).toString()}`;
}

/** What one way of grading has reached: a test graded by people and an AI
 *  judge keeps one result for each. */
export const resultSummaryOf = (
  evaluation: Pick<Evaluation, "result_summary" | "method_results">, method: EvaluationMethod,
): EvaluationResultSummary | null =>
  evaluation.method_results?.find((result) => result.method === method)?.result_summary
    ?? (evaluation.result_summary?.method === method ? evaluation.result_summary : null);

export function formatScore(value: number, metric = ""): string {
  if (!Number.isFinite(value)) return "—";
  return new Intl.NumberFormat(i18n.language, {
    maximumFractionDigits: /elo/i.test(metric) ? 1 : 4,
  }).format(value);
}

export function formatCost(value: number | null | undefined): string {
  if (value === undefined || value === null || !Number.isFinite(value))
    return i18n.t("platform.cost.notMeasured");
  if (value === 0) return "$0.00";
  if (value < 0.0001) return "<$0.0001";
  return new Intl.NumberFormat(i18n.language, {
    style: "currency",
    currency: "USD",
    minimumFractionDigits: 2,
    maximumFractionDigits: value < 0.01 ? 6 : 4,
  }).format(value);
}

// Task id → its name's key under platform.tasks.
const TASK_NAMES: Record<string, string> = {
  translation: "translation",
  question_answer: "questionAnswer",
  qa: "questionAnswer",
  research: "research",
  ocr: "ocr",
  transcription: "transcription",
  text_correction: "textCorrection",
  summarization: "summarization",
  search: "search",
  segmentation: "segmentation",
  other: "other",
};

/** A task's names in every UI language, with its id: what a free-text task
 *  field may say for it. */
export function taskNamesEverywhere(task: string, languages: readonly string[]): string[] {
  const names = TASK_NAMES[task]
    ? languages.map((lng) => i18n.t(`platform.tasks.${TASK_NAMES[task]}`, { lng }))
    : Object.values(knownNames("task", task) ?? {}).filter((name): name is string => Boolean(name));
  const aliases = Object.entries(TASK_NAMES).filter(([id, key]) => key === TASK_NAMES[task] && id !== task).map(([id]) => id);
  return [...new Set([task, task.replace(/[_-]/g, " "), ...aliases, ...names])];
}

/** Whether the app itself has names for this task. */
export const isBuiltInTask = (task: string) => task in TASK_NAMES;

/** A task's name in the UI language. Other tasks use their own names
 * (``names``, else those the options gave), else ``names`` as given text,
 * else their id made readable. */
export function taskLabel(task: string, names?: TermNames | string | null): string {
  if (TASK_NAMES[task]) return i18n.t(`platform.tasks.${TASK_NAMES[task]}`);
  const readable = task.replace(/[_-]/g, " ").replace(/^\w/, (first) => first.toUpperCase());
  if (typeof names === "string") return termName(knownNames("task", task), names || readable);
  return termName(names ?? knownNames("task", task), readable);
}

/** Tasks to choose from, by name in the UI language. ``inUseOnly`` keeps
 * those some evaluation has, for filters (an older server says nothing, so
 * all of its tasks are kept). */
export const PRIMARY_TASKS = ["question_answer", "translation"] as const;
const taskPriority = (id: string) => id === "question_answer" || id === "qa" ? 0 : id === "translation" ? 1 : 2;

export function taskChoices(tasks: PlatformOption[] | undefined, { inUseOnly = false } = {}) {
  return (tasks ?? [])
    .filter((task) => !inUseOnly || task.in_use !== false || taskPriority(task.id) < 2)
    .map((task) => ({ ...task, label: taskLabel(task.id, task.names ?? task.label) }))
    .sort((a, b) => taskPriority(a.id) - taskPriority(b.id) || a.label.localeCompare(b.label, i18n.language));
}

/** Guard spreadsheet formulas in user-controlled model, skill, and task names. */
export function csvCell(value: string | number | null | undefined): string {
  const text = value === null || value === undefined ? "" : String(value);
  const safe =
    typeof value === "string" && /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return `"${safe.replace(/"/g, '""')}"`;
}

/** Whether the task divides a text into segments, however it was named. */
export const isSegmentation = (task: string) => /segment/i.test(task);

/** What one input of the task is called: a passage, a question or an example. */
export type CaseKind = "passage" | "question" | "example";

export function caseKind(evaluation: { task: string }): CaseKind {
  if (isSegmentation(evaluation.task)) return "passage";
  return ["question_answer","qa","research"].includes(evaluation.task) ? "question" : "example";
}

/** Only a program grades it: people send in answers, and grade nothing. */
export const programOnly = ({ methods }: { methods: EvaluationMethod[] }): boolean =>
  methods.length > 0 && methods.every((method) => method === "script");

/** The task's inputs, as a heading: "Passages", "Questions" or "Examples". */
export function caseLabel(evaluation: { task: string }): string {
  return i18n.t("platform.cases.label", { context: caseKind(evaluation) });
}

/** "12 questions"; "items" when the task is not known. */
export function caseCount(task: string | undefined, count: number): string {
  return i18n.t("platform.cases.count", { context: task ? caseKind({ task }) : "item", count });
}

/** The URL parameters that keep one card open. */
const CARD_PARAMS = ["card", "card_method", "card_tab", "card_expanded"];

export function closeEvaluationCard(params: URLSearchParams) {
  for (const key of CARD_PARAMS) params.delete(key);
}

/** The space after a sentence: none after a Chinese full stop (tags such as <link> do not count). */
export const sentenceGap = (text: string) => (/[。！？]$/.test(text.replace(/<[^>]*>/g, "")) ? "" : " ");

/** How far a test's results are, in words. */
export function statusLabel(summary: EvaluationResultSummary): string {
  switch (summary.status) {
    case "completed": return i18n.t("platform.status.completed");
    case "in_progress": return i18n.t(summary.method === "human" ? "platform.status.votingOpen" : "platform.status.inProgress");
    case "not_started": return i18n.t("platform.status.notStarted");
    case "incomplete": return i18n.t(summary.method === "human" ? "platform.status.insufficientVotes" : "platform.status.partialResults");
    case "failed": return i18n.t("platform.status.runFailed");
    case "cancelled": return i18n.t("platform.status.cancelled");
  }
}
