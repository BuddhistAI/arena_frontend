import { useDeferredValue, useId, useState, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, BookOpen, Languages, ScanText, Search, SlidersHorizontal, Trophy, Wallet } from "lucide-react";
import { usePlatformEvaluationPage, usePlatformOptions } from "../hooks/usePlatform";
import { useEvaluationPages } from "../hooks/useEvaluationPages";
import { useRankedTasks } from "../hooks/useCommunity";
import {
  ContextTagPicker,
  PlatformPage,
  QueryState,
} from "../components/platform/PlatformUI";
import { Pagination } from "../components/platform/Pagination";
import { QueryErrorBoundary } from "../components/QueryErrorBoundary";
import { platformStyles as s } from "../components/platform/platformStyles";
import { plainScore } from "../components/platform/plainScore";
import { tagLabel } from "../components/platform/termNames";
import {
  closeEvaluationCard,
  evaluationLink,
  formatCost,
  formatScore,
  languageChoices,
  languageSummary,
  methodFrom,
  methodLabel,
  discoveryScopeFromParams,
  rememberLanguages,
  clearRememberedLanguages,
  platformLanguageName,
  taskLabel,
} from "../components/platform/platformUtils";
import { PRESETS, isPresetTask, presetOf, type Preset, type PresetId } from "../components/platform/presets";
import type { Evaluation, EvaluationFilters, Recommendation } from "../types/platform";
import { scriptLang } from "../lib/script";
import { formatDate } from "../components/studio/formUtils";

/** Enough cards to fill two columns evenly. */
const CARDS_PER_PAGE = 12;

const PRESET_ICONS: Record<PresetId, typeof BookOpen> = {
  knowledge: BookOpen,
  translation: Languages,
  transcription: ScanText,
};

type LanguageField = "input" | "output";

/** The language fields a choice shows; a hidden one never filters. */
function languageFields(preset: Preset | undefined): LanguageField[] {
  if (preset?.id === "knowledge") return ["output"];
  if (preset?.id === "transcription") return ["input"];
  return ["input", "output"];
}

/** The labels of the language fields, by choice. */
function fieldLabel(field: LanguageField, preset: Preset | undefined): string {
  if (preset?.id === "knowledge") return "site.find.languageAnswers";
  if (preset?.id === "translation") return field === "input" ? "site.find.from" : "site.find.to";
  if (preset?.id === "transcription") return "site.find.language";
  return field === "input" ? "site.find.languageMaterial" : "site.find.languageResult";
}

const sameAnswer = (a: Recommendation, b: Recommendation) =>
  a.configuration_id && b.configuration_id
    ? a.configuration_id === b.configuration_id
    : a.model_id === b.model_id && (a.skill_name ?? null) === (b.skill_name ?? null);

/** The Best value to show. Never one, or a cost, while the costs of the
 *  run are not confirmed, and never one from another method's results. */
function bestValueOf(evaluation: Evaluation, method: Evaluation["methods"][number]): Recommendation | null {
  return evaluation.can_view_results && !evaluation.cost_note && evaluation.best_value?.method === method
    ? evaluation.best_value : null;
}

const cardMethod = (evaluation: Evaluation) => evaluation.top_performing?.method ?? evaluation.methods[0] ?? "human";

/** Who judged an evaluation's results, in one of four forms. */
function judgedBy(evaluation: Evaluation, method: Evaluation["methods"][number]): string {
  if (method === "ai") return "site.find.card.judgedAi";
  if (method === "script") return "site.find.card.judgedScript";
  return evaluation.participant_access === "team" ? "site.find.card.judgedInvited" : "site.find.card.judgedOpen";
}

/** One AI of a card: Top performance or Best value, with its result and cost. */
function Pick({ kind, pick, method, metric, direction, costShown, large }: {
  kind: "top" | "value";
  pick: Recommendation;
  method: Evaluation["methods"][number];
  metric?: string;
  direction?: boolean;
  costShown: boolean;
  large: boolean;
}) {
  const { t } = useTranslation();
  // "Voted best" fits only the Top performance; the Best value shows its own
  // rating and vote count.
  const score = kind === "value" && method !== "script"
    ? {
        text: [
          t("platform.find.scoreWithMetric", { metric: pick.metric_label, score: formatScore(pick.score, pick.metric_label) }),
          pick.sample_count == null ? t("platform.ranking.voteCountMissing") : t("platform.status.votes", { count: pick.sample_count }),
        ].join(" · "),
        early: false,
      }
    : plainScore({ method, metric: pick.metric_label, score: pick.score, votes: pick.sample_count });
  const Icon = kind === "top" ? Trophy : Wallet;
  return (
    <div className={large ? "" : "text-sm"}>
      <p className={`flex items-center gap-1.5 font-semibold ${kind === "top" ? "text-primary-800 dark:text-primary-200" : "text-saffron-800 dark:text-saffron-200"} ${large ? "text-xs uppercase tracking-wide" : "text-xs"}`}>
        <Icon size={14} aria-hidden="true" />
        {t(kind === "top" ? "site.find.topPerformance" : "site.find.bestValue")}
      </p>
      <p lang={scriptLang(pick.name)} className={`mt-0.5 break-words font-medium text-neutral-950 dark:text-neutral-50 ${large ? "text-base" : "text-sm"}`}>
        {pick.name}
      </p>
      {pick.skill_name && <p className="text-xs text-neutral-600 dark:text-neutral-400">{t("site.find.card.withSkill", { name: pick.skill_name })}</p>}
      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-neutral-700 dark:text-neutral-300">
        <span>{score.text}</span>
        {score.early && (
          <span className="rounded-full bg-saffron-50 px-2 py-0.5 font-medium text-saffron-800 dark:bg-saffron-950/40 dark:text-saffron-300">
            {t("platform.ranking.earlyResult")}
          </span>
        )}
      </p>
      {costShown && pick.avg_cost_usd != null && (
        <p className="text-xs text-neutral-700 dark:text-neutral-300">{t("site.find.card.cost", { cost: formatCost(pick.avg_cost_usd) })}</p>
      )}
      {metric && large && (
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {direction === undefined ? metric : t(direction ? "site.find.card.higherBetter" : "site.find.card.lowerBetter", { metric })}
        </p>
      )}
    </div>
  );
}

/**
 * One evaluation: what it tests, who judged it and when, the Top performance
 * and the Best value (or why there is none). The whole card opens the full
 * results, with the questions, the method and the Best value rule.
 */
function EvaluationCard({ evaluation, preferValue }: { evaluation: Evaluation; preferValue: boolean }) {
  const { t } = useTranslation();
  const method = cardMethod(evaluation);
  const top = evaluation.can_view_results ? evaluation.top_performing : null;
  const value = bestValueOf(evaluation, method);
  const preview = evaluation.ranking_preview?.method === method ? evaluation.ranking_preview : null;
  const summary = evaluation.result_summary?.method === method ? evaluation.result_summary : null;
  const href = evaluationLink("/evaluations", evaluation.id, {
    method, ...(preview?.run_id ? { run_id: preview.run_id } : {}),
  });
  const titleId = `evaluation-${evaluation.id}`;
  const costShown = !evaluation.cost_note;
  const same = Boolean(top && value && sameAnswer(top, value));
  const items = summary?.case_count ?? evaluation.dataset_case_count ?? evaluation.question_count;
  const valueReason = evaluation.cost_note
    ? "site.find.card.noValueCost"
    : method === "script" ? "site.find.card.noValueScript" : "site.find.card.noValueRule";
  const topBlock = top && (
    <Pick kind="top" pick={top} method={method} metric={preview?.metric_label ?? top.metric_label}
      direction={preview?.higher_is_better} costShown={costShown} large={!preferValue || !value || same} />
  );
  const valueBlock = value && !same
    ? <Pick kind="value" pick={value} method={method} costShown={costShown} large={preferValue} />
    : !same && <p className="text-xs leading-5 text-neutral-600 dark:text-neutral-400">{t(valueReason)}</p>;
  return (
    <article aria-labelledby={titleId}
      className="group relative flex flex-col p-5 transition-colors focus-within:ring-2 focus-within:ring-inset focus-within:ring-primary-500 hover:bg-neutral-50 dark:hover:bg-neutral-800">
      <p className="sharp-label mb-1.5 text-neutral-500 dark:text-neutral-400">
        {taskLabel(evaluation.task, evaluation.task_names)}
        {(evaluation.input_language || evaluation.output_language) && <> · {languageSummary(evaluation)}</>}
      </p>
      <h3 id={titleId} lang={scriptLang(evaluation.name)}
        className="line-clamp-2 break-words text-base font-semibold leading-snug text-neutral-950 dark:text-neutral-50">
        {/* The link covers the card, so the whole card opens the results. */}
        <Link to={href} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">
          {evaluation.name}
        </Link>
      </h3>
      {evaluation.tags.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-1" aria-label={t("site.find.card.context")}>
          {evaluation.tags.slice(0, 4).map((tag) => (
            <li key={tag} className="rounded-md border border-neutral-200 px-1.5 py-0.5 text-xs text-neutral-600 dark:border-neutral-700 dark:text-neutral-400">
              {tagLabel(tag, evaluation.tag_names?.[tag])}
            </li>
          ))}
        </ul>
      )}
      <p className="mt-2 text-xs leading-5 text-neutral-600 dark:text-neutral-400">
        {t(judgedBy(evaluation, method))}
        {" · "}
        {summary?.evaluated_at
          ? t("site.find.card.date", { date: formatDate(summary.evaluated_at) })
          : t("site.find.card.noDate")}
        {items ? <>{" · "}{t("site.find.card.items", { count: items })}</> : null}
        {summary && summary.entry_count > 0 && <>{" · "}{t("platform.find.compared", { count: summary.entry_count })}</>}
      </p>
      {top ? (
        <div className="mt-3 space-y-3 border-t border-neutral-100 pt-3 dark:border-neutral-800">
          {preferValue && value && !same ? <>{valueBlock}{topBlock}</> : <>{topBlock}{valueBlock}</>}
          {same && (
            <p className="flex items-center gap-1.5 text-xs font-medium text-saffron-800 dark:text-saffron-200">
              <Wallet size={14} aria-hidden="true" />
              {t("site.find.card.alsoValue")}
            </p>
          )}
        </div>
      ) : (
        <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">
          {evaluation.can_view_results ? t("platform.ranking.noRankedResults") : t("platform.shared.teamResults")}
        </p>
      )}
      <ArrowRight size={15} aria-hidden="true"
        className="ml-auto mt-3 shrink-0 text-primary-600 transition-transform group-hover:translate-x-0.5 dark:text-primary-300" />
    </article>
  );
}

/** On a phone the note comes before the cards, so it shows its first lines
 * and a button to read the rest; on a wide screen it is always whole. */
function ReadingNote() {
  const { t } = useTranslation();
  const [whole, setWhole] = useState(false);
  return (
    <aside aria-labelledby="reading-note" className="rounded-xl border border-neutral-200 bg-neutral-50 p-5 text-sm leading-6 dark:border-neutral-700 dark:bg-neutral-900">
      <h2 id="reading-note" className="font-semibold">{t("site.find.note.title")}</h2>
      <p id="reading-note-text" className={`mt-2 text-neutral-700 dark:text-neutral-300 ${whole ? "" : "line-clamp-4 lg:line-clamp-none"}`}>{t("site.find.note.text")}</p>
      {!whole && (
        <button type="button" aria-expanded={false} aria-controls="reading-note-text" onClick={() => setWhole(true)}
          className="mt-1 min-h-11 font-medium text-primary-700 underline-offset-2 hover:underline lg:hidden dark:text-primary-300">
          {t("site.find.note.readAll")}
        </button>
      )}
      <Link to="/about#read-a-ranking" className="mt-2 block w-fit font-medium text-primary-700 underline-offset-2 hover:underline dark:text-primary-300">
        {t("site.find.note.howToRead")}
      </Link>
    </aside>
  );
}

function DifferentAnswer() {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="different-answer" className="rounded-xl border border-neutral-200 bg-neutral-50 p-5 text-sm dark:border-neutral-700 dark:bg-neutral-900">
      <h2 id="different-answer" className="font-semibold">{t("site.find.note.different")}</h2>
      <div className="mt-2 flex flex-wrap gap-2">
        <Link to="/studio?action=create" className={s.secondaryButton}>{t("site.common.createEvaluation")}</Link>
        <Link to="/evaluations/help" className={s.secondaryButton}>{t("site.tabs.help")}</Link>
      </div>
    </section>
  );
}

function EmptyBox({ title, children, actions }: { title: string; children?: ReactNode; actions: ReactNode }) {
  return (
    <section className={`${s.card} p-6`}>
      <h2 className="text-lg font-semibold">{title}</h2>
      {children}
      <div className="mt-4 flex flex-wrap gap-2">{actions}</div>
    </section>
  );
}

export default function FindAI() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const tasks = params.getAll("task").filter(Boolean);
  const preset = presetOf(tasks);
  const otherTask = !preset && tasks.length === 1 ? tasks[0] : "";
  const fields = languageFields(preset);
  const base = discoveryScopeFromParams(params);
  const scope = {
    input_language: fields.includes("input") ? base.input_language : "",
    output_language: fields.includes("output") ? (base.output_language === "same" ? base.input_language : base.output_language) : "",
    tags: base.tags,
  };
  const query = params.get("q") ?? "";
  const deferredQuery = useDeferredValue(query);
  const method = params.get("method");
  const preferValue = params.get("prefer") === "value";
  const [notHere, setNotHere] = useState(false);
  const options = usePlatformOptions();
  const ranked = useRankedTasks();
  const filters: Omit<EvaluationFilters, "limit" | "offset"> = {
    input_language: scope.input_language || undefined,
    output_language: scope.output_language || undefined,
    tags: scope.tags,
    task: tasks.length ? tasks : undefined,
    q: deferredQuery || undefined,
    method: method ? methodFrom(method) : undefined,
  };
  const rankings = useEvaluationPages(filters, { source: "discovery", onLeavePage: closeEvaluationCard, pageSize: CARDS_PER_PAGE });
  const { items, total } = rankings;
  const empty = !rankings.loading && !rankings.error && items.length === 0;
  // Why the list is empty: evaluations still collecting results (b), results
  // for the task with other filters (a), or no evaluation at all (c).
  const collecting = usePlatformEvaluationPage({ ...filters, unranked_only: true }, 1, 100, "evaluations", empty);
  const taskOnly = usePlatformEvaluationPage({ task: filters.task }, 1, 1, "discovery", empty);
  const stillCollecting = empty ? (collecting.data?.items ?? []).filter((evaluation) => evaluation.status === "published") : [];
  const otherFilters = Boolean(scope.input_language || scope.output_language || scope.tags.length || query || method);
  const extraFilters = scope.tags.length + (method ? 1 : 0);
  const [filtersOpen, setFiltersOpen] = useState(extraFilters > 0);
  const filtersId = useId();
  const languages = languageChoices(options.data?.languages, [scope.input_language, scope.output_language]);
  const moreTasks = (ranked.data?.items ?? [])
    .filter((item) => !isPresetTask(item.task))
    .map((item) => ({ id: item.task, label: taskLabel(item.task) }));
  if (otherTask && !moreTasks.some((item) => item.id === otherTask)) moreTasks.push({ id: otherTask, label: taskLabel(otherTask) });

  const choiceLabel = preset ? t(preset.label) : otherTask ? taskLabel(otherTask) : t("site.find.allTasks");
  const languageText = preset?.id === "translation" && scope.input_language && scope.output_language
    ? t("site.find.fromTo", { from: platformLanguageName(scope.input_language), to: platformLanguageName(scope.output_language) })
    : [scope.input_language, scope.output_language].filter(Boolean).map(platformLanguageName).join(", ");
  const selection = languageText ? `${choiceLabel}, ${languageText}` : choiceLabel;

  function update(change: (next: URLSearchParams) => void) {
    setParams((current) => {
      const next = new URLSearchParams(current);
      change(next);
      next.delete("page");
      closeEvaluationCard(next);
      return next;
    }, { replace: true });
  }
  function choose(taskIds: string[]) {
    setNotHere(false);
    const nextPreset = presetOf(taskIds);
    const visible = languageFields(nextPreset);
    update((next) => {
      next.delete("task");
      taskIds.forEach((task) => next.append("task", task));
      // A hidden field never filters, and is not filled from remembered ones.
      if (!visible.includes("input")) { next.delete("input_language"); next.delete("from"); }
      if (!visible.includes("output")) { next.delete("output_language"); next.delete("to"); }
      for (const field of visible) {
        const key = field === "input" ? "input_language" : "output_language";
        const value = field === "input" ? scope.input_language : scope.output_language;
        if (!next.has(key)) next.set(key, value);
      }
    });
  }
  function setLanguage(field: LanguageField, value: string) {
    const key = field === "input" ? "input_language" : "output_language";
    update((next) => {
      next.set(key, value);
      next.delete(field === "input" ? "from" : "to");
      // Keep the other visible field as it is shown, so one change does not
      // bring back a remembered language.
      for (const other of fields) {
        const otherKey = other === "input" ? "input_language" : "output_language";
        if (!next.has(otherKey)) next.set(otherKey, other === "input" ? scope.input_language : scope.output_language);
      }
    });
    if (fields.length === 2) rememberLanguages({ ...scope, [key]: value });
  }
  const setParam = (key: string, value: string) => update((next) => (value ? next.set(key, value) : next.delete(key)));
  const clearAll = () => { clearRememberedLanguages(); setNotHere(false); setParams({}, { replace: true }); };

  const gradeOpen = stillCollecting.some((evaluation) => evaluation.methods.includes("human") && evaluation.participant_access === "public");
  // Grade responses and Browse evaluations filter by one task.
  const taskQuery = new URLSearchParams(tasks.slice(0, 1).map((task) => ["task", task]));
  const whatWorksLink = `/what-works${tasks.length === 1 ? `?task=${encodeURIComponent(tasks[0])}` : preset ? `?task=${encodeURIComponent(preset.tasks[0])}` : ""}`;
  // A new evaluation starts with the task and languages chosen here.
  const createLink = `/studio?${new URLSearchParams([
    ["action", "create"],
    ...(tasks.length === 1 ? [["task", tasks[0]]] : []),
    ...(scope.input_language ? [["input_language", scope.input_language]] : []),
    ...(scope.output_language ? [["output_language", scope.output_language]] : []),
  ])}`;
  const waysForward = (
    <>
      <Link to={whatWorksLink} className={s.primaryButton}>{t("site.find.seeWhatWorks")}</Link>
      <Link to="/report" className={s.secondaryButton}>{t("site.header.report")}</Link>
      <Link to={createLink} className={s.secondaryButton}>{t("site.common.createEvaluation")}</Link>
      <Link to="/evaluations/help" className={s.secondaryButton}>{t("site.tabs.help")}</Link>
      {tasks.length > 0 && <button type="button" className={s.textButton} onClick={() => choose([])}>{t("site.find.showAllTasks")}</button>}
    </>
  );

  let emptyState: ReactNode = null;
  if (notHere) {
    emptyState = <EmptyBox title={t("site.find.notHereTitle")} actions={waysForward}><p className={`${s.muted} mt-2`}>{t("site.find.notHereText")}</p></EmptyBox>;
  } else if (empty && !collecting.isLoading && !taskOnly.isLoading) {
    if (stillCollecting.length > 0) {
      const people = gradeOpen && preset?.id !== "transcription";
      emptyState = (
        <EmptyBox title={t("site.find.collecting", { count: stillCollecting.length, selection })}
          actions={<>
            {people
              ? <Link to={`/evaluate?${taskQuery}`} className={s.primaryButton}>{t("site.find.gradeThese")}</Link>
              : <Link to={`/evaluations?${taskQuery}`} className={s.primaryButton}>{t("site.find.exploreThese")}</Link>}
            <Link to={whatWorksLink} className={s.secondaryButton}>{t("site.find.seeWhatWorks")}</Link>
          </>} />
      );
    } else if (otherFilters && (taskOnly.data?.total ?? 0) > 0) {
      emptyState = (
        <EmptyBox title={t("site.find.noFilterMatch", { selection })}
          actions={<>
            <button type="button" className={s.primaryButton} onClick={() => update((next) => { ["input_language", "output_language", "from", "to"].forEach((key) => next.set(key, "")); clearRememberedLanguages(); })}>
              {t("site.find.showAllLanguages")}
            </button>
            <button type="button" className={s.secondaryButton} onClick={() => update((next) => {
              ["input_language", "output_language", "from", "to", "tag", "tags", "q", "method"].forEach((key) => next.set(key, ""));
              ["tag", "tags", "q", "method"].forEach((key) => next.delete(key));
              clearRememberedLanguages();
            })}>
              {t("site.find.clearFilters")}
            </button>
          </>} />
      );
    } else {
      emptyState = <EmptyBox title={t("site.find.noEvaluation", { selection })} actions={waysForward} />;
    }
  }

  return (
    <PlatformPage>
      <header className="mb-6">
        <h1 className="font-display text-3xl font-extrabold tracking-tight sm:text-4xl">{t("site.find.title")}</h1>
        <p className="mt-2 max-w-2xl text-base leading-7 text-neutral-600 dark:text-neutral-400">{t("site.find.subtitle")}</p>
      </header>

      <section aria-labelledby="find-need" className="mb-5">
        <h2 id="find-need" className="mb-3 text-base font-semibold">{t("site.find.need")}</h2>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4" role="group" aria-labelledby="find-need">
          {PRESETS.map((item) => {
            const Icon = PRESET_ICONS[item.id];
            const selected = preset?.id === item.id;
            return (
              <button key={item.id} type="button" aria-pressed={selected}
                onClick={() => choose(selected ? [] : item.tasks)}
                className={`flex min-h-16 items-start gap-3 rounded-xl border p-3 text-left transition-colors ${selected ? "border-primary-600 bg-primary-50 dark:border-primary-400 dark:bg-primary-900/30" : "border-neutral-200 bg-white hover:border-primary-400 dark:border-neutral-700 dark:bg-neutral-900"}`}>
                <Icon className="mt-0.5 size-5 shrink-0 text-primary-700 dark:text-primary-300" aria-hidden="true" />
                <span>
                  <span className="block font-semibold">{t(item.label)}</span>
                  <span className="block text-sm text-neutral-600 dark:text-neutral-400">{t(item.hint)}</span>
                </span>
              </button>
            );
          })}
          <div className={`rounded-xl border p-3 ${otherTask || notHere ? "border-primary-600 bg-primary-50 dark:border-primary-400 dark:bg-primary-900/30" : "border-neutral-200 bg-white dark:border-neutral-700 dark:bg-neutral-900"}`}>
            <label htmlFor="more-tasks" className="block font-semibold">{t("site.find.moreTasks")}</label>
            <select id="more-tasks" className={`${s.input} mt-1`} value={notHere ? "__not_here" : otherTask}
              onChange={(event) => {
                if (event.target.value === "__not_here") { choose([]); setNotHere(true); }
                else choose(event.target.value ? [event.target.value] : []);
              }}>
              <option value="">{t("site.find.chooseTask")}</option>
              {moreTasks.map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}
              <option value="__not_here">{t("site.find.notHere")}</option>
            </select>
          </div>
        </div>
        {preset?.id === "transcription" && (
          <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label={t("site.find.transcriptionKind")}>
            {[
              { tasks: ["ocr", "transcription"], label: "site.find.both" },
              { tasks: ["ocr"], label: "site.find.scanned" },
              { tasks: ["transcription"], label: "site.find.recorded" },
            ].map((option) => {
              const selected = option.tasks.length === tasks.length && option.tasks.every((task) => tasks.includes(task));
              return (
                <button key={option.label} type="button" aria-pressed={selected} onClick={() => choose(option.tasks)}
                  className={`min-h-11 rounded-full border px-4 text-sm font-medium ${selected ? "border-primary-600 bg-primary-600 text-white dark:border-primary-400 dark:bg-primary-400 dark:text-neutral-950" : "border-neutral-300 bg-white text-neutral-700 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200"}`}>
                  {t(option.label)}
                </button>
              );
            })}
          </div>
        )}
      </section>

      <section aria-label={t("site.find.filtersLabel")} className="mb-5 space-y-3">
        <div className="flex flex-wrap items-end gap-3">
          {fields.map((field) => (
            <div key={field} className="min-w-40 flex-1 sm:flex-none">
              <label htmlFor={`find-${field}`} className={s.label}>{t(fieldLabel(field, preset))}</label>
              <select id={`find-${field}`} className={`${s.input} sm:w-56`}
                value={field === "input" ? scope.input_language : scope.output_language}
                onChange={(event) => setLanguage(field, event.target.value)}>
                <option value="">{t("platform.languages.all")}</option>
                {languages.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
              </select>
            </div>
          ))}
          <div className="relative min-w-0 flex-1 basis-full sm:basis-60">
            <label htmlFor="find-search" className="sr-only">{t("platform.find.searchLabel")}</label>
            <Search size={18} className="pointer-events-none absolute left-3 top-3.5 text-neutral-500" aria-hidden="true" />
            <input id="find-search" type="search" className={`${s.input} pl-10`} placeholder={t("site.find.search")}
              value={query} onChange={(event) => setParam("q", event.target.value)} />
          </div>
          <button type="button" className={`${s.secondaryButton} shrink-0`} aria-expanded={filtersOpen}
            aria-controls={filtersId} onClick={() => setFiltersOpen(!filtersOpen)}>
            <SlidersHorizontal size={16} aria-hidden="true" />
            {t("platform.find.moreFilters")}
            {extraFilters > 0 && (
              <span className="rounded-full bg-primary-600 px-1.5 text-xs font-semibold text-white dark:bg-primary-400 dark:text-neutral-950">
                <span aria-hidden="true">{extraFilters}</span>
                <span className="sr-only">{t("platform.find.filtersOn", { count: extraFilters })}</span>
              </span>
            )}
          </button>
        </div>
        {filtersOpen && (
          <div id={filtersId} className={`${s.card} grid gap-3 p-3 sm:grid-cols-2 sm:p-4`}>
            <ContextTagPicker value={scope.tags} options={options.data?.tags ?? []}
              onChange={(tags) => update((next) => { next.delete("tag"); next.delete("tags"); tags.forEach((tag) => next.append("tag", tag)); })} />
            <div>
              <label htmlFor={`${filtersId}-method`} className={s.label}>{t("platform.methods.tabsLabel")}</label>
              <select id={`${filtersId}-method`} className={s.input} value={method ?? ""}
                onChange={(event) => setParam("method", event.target.value)}>
                <option value="">{t("platform.methods.allMethods")}</option>
                <option value="human">{methodLabel("human")}</option>
                <option value="ai">{methodLabel("ai")}</option>
                <option value="script">{methodLabel("script")}</option>
              </select>
            </div>
          </div>
        )}
      </section>

      <section aria-labelledby="find-matters" className="mb-6">
        <h2 id="find-matters" className="mb-2 text-base font-semibold">{t("site.find.matters")}</h2>
        <div className="inline-flex rounded-lg border border-neutral-300 p-1 dark:border-neutral-600" role="group" aria-labelledby="find-matters">
          {[["", "site.find.topPerformance"], ["value", "site.find.bestValue"]].map(([value, label]) => (
            <button key={label} type="button" aria-pressed={preferValue === (value === "value")}
              onClick={() => setParam("prefer", value)}
              className="min-h-10 rounded-md px-4 text-sm font-medium text-neutral-700 aria-pressed:bg-primary-600 aria-pressed:text-white dark:text-neutral-200 dark:aria-pressed:bg-primary-400 dark:aria-pressed:text-neutral-950">
              {t(label)}
            </button>
          ))}
        </div>
        <p className="mt-2 max-w-3xl text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          {t(preferValue ? "site.find.valueHint" : "site.find.topHint")}
        </p>
        <p className="mt-1 max-w-3xl text-xs leading-5 text-neutral-500 dark:text-neutral-400">{t("site.find.costNote")}</p>
      </section>

      {/* Phone: note, cards, then "Need a different answer?". Wide screen:
          cards on the left, the note and the links on the right. */}
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_18rem] lg:grid-rows-[auto_1fr]">
        <div className="lg:col-start-2 lg:row-start-1">
          <ReadingNote />
        </div>
        <div className="lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <div ref={rankings.top} className="mb-3 flex scroll-mt-6 flex-wrap items-baseline gap-x-4 gap-y-1">
            <h2 className="text-lg font-semibold">{t("site.find.evidence")}</h2>
            {!rankings.loading && total > 0 && <span className="text-sm text-neutral-500 dark:text-neutral-400">{t("site.find.count", { count: total })}</span>}
            {(tasks.length > 0 || notHere) && <button type="button" className={`${s.textButton} !min-h-0 !px-0`} onClick={() => choose([])}>{t("site.find.showAllTasks")}</button>}
            {(otherFilters || tasks.length > 0) && <button type="button" className={`${s.textButton} !min-h-0 !px-0`} onClick={clearAll}>{t("platform.filters.clear")}</button>}
          </div>
          <p role="status" aria-live="polite" className="sr-only">
            {rankings.loading || rankings.isFetching ? t("platform.state.updating") : t("site.find.count", { count: total })}
          </p>
          {preferValue && items.length > 0 && !items.some((evaluation) => bestValueOf(evaluation, cardMethod(evaluation))) && (
            <p className="mb-3 rounded-lg bg-saffron-50 px-3 py-2 text-sm dark:bg-saffron-950/30">{t("site.find.noValueOnPage")}</p>
          )}
          {notHere ? emptyState : (
            <QueryState loading={rankings.loading} error={rankings.error}
              onRetry={() => { void rankings.refetch(); void options.refetch(); }}>
              {items.length ? (
                <>
                  <div className={`sharp-grid sm:grid-cols-2 transition-opacity ${rankings.changing ? "opacity-50" : ""}`} aria-busy={rankings.changing}>
                    {items.map((evaluation) => (
                      <QueryErrorBoundary key={evaluation.id}>
                        <EvaluationCard evaluation={evaluation} preferValue={preferValue} />
                      </QueryErrorBoundary>
                    ))}
                  </div>
                  <Pagination label={t("platform.find.pagesLabel")} {...rankings.pagination} />
                </>
              ) : emptyState ?? <QueryState loading>{null}</QueryState>}
            </QueryState>
          )}
        </div>
        <div className="lg:col-start-2 lg:row-start-2">
          <DifferentAnswer />
        </div>
      </div>

      <nav aria-label={t("site.find.endLinks")} className="mt-8 grid gap-3 border-t border-neutral-200 pt-6 sm:grid-cols-3 dark:border-neutral-700">
        <Link to="/report" className={s.secondaryButton}>{t("site.find.foundMistake")}</Link>
        <Link to="/what-works" className={s.secondaryButton}>{t("site.find.learnOthers")}</Link>
        <Link to="/evaluations" className={s.secondaryButton}>{t("site.find.exploreEvaluations")}</Link>
      </nav>
    </PlatformPage>
  );
}
