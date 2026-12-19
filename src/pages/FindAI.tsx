import { useDeferredValue, useId, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight, Plus, Search, SlidersHorizontal, Trophy } from "lucide-react";
import { usePlatformOptions } from "../hooks/usePlatform";
import { useEvaluationPages } from "../hooks/useEvaluationPages";
import {
  EmptyState,
  PageHeading,
  PlatformPage,
  QueryState,
  ScopeFilters,
} from "../components/platform/PlatformUI";
import { Pagination } from "../components/platform/Pagination";
import { QueryErrorBoundary } from "../components/QueryErrorBoundary";
import { platformStyles as s } from "../components/platform/platformStyles";
import { plainScore } from "../components/platform/plainScore";
import {
  applyScopeToParams,
  closeEvaluationCard,
  createEvaluationLink,
  evaluationLink,
  hasScopeFilters,
  languageSummary,
  methodFrom,
  methodLabel,
  scopeApiFilters,
  discoveryScopeFromParams,
  rememberLanguageChange,
  clearRememberedLanguages,
  taskChoices,
  taskLabel,
} from "../components/platform/platformUtils";
import type { Evaluation } from "../types/platform";
import { scriptLang } from "../lib/script";

/** Enough cards to fill two or three columns evenly. */
const CARDS_PER_PAGE = 12;

/**
 * One evaluation, small enough that a screen holds several: what it tests,
 * the AI that did best, and that result in plain words. The whole card opens
 * the full ranking, where the examples, method and downloads live.
 */
function EvaluationCard({ evaluation }: { evaluation: Evaluation }) {
  const { t } = useTranslation();
  const method = evaluation.top_performing?.method ?? evaluation.methods[0] ?? "human";
  const best = evaluation.can_view_results ? evaluation.top_performing : null;
  const preview = evaluation.ranking_preview?.method === method ? evaluation.ranking_preview : null;
  const summary = evaluation.result_summary?.method === method ? evaluation.result_summary : null;
  const score = best && plainScore({
    method, metric: best.metric_label, score: best.score, votes: best.sample_count,
  });
  const ongoing = summary?.status === "in_progress";
  const href = evaluationLink("/leaderboards", evaluation.id, {
    method, ...(preview?.run_id ? { run_id: preview.run_id } : {}),
  });
  const titleId = `evaluation-${evaluation.id}`;
  return (
    <article
      aria-labelledby={titleId}
      className="group relative flex flex-col rounded-xl border border-neutral-200 bg-white p-4 shadow-sm transition-colors focus-within:ring-2 focus-within:ring-primary-500 hover:border-primary-400 dark:border-neutral-700 dark:bg-neutral-900 dark:hover:border-primary-500"
    >
      <h2 id={titleId} lang={scriptLang(evaluation.name)}
        className="line-clamp-2 break-words text-base font-semibold leading-snug text-neutral-950 dark:text-neutral-50">
        {/* The link covers the card, so the whole card opens the ranking. */}
        <Link to={href} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none">
          {evaluation.name}
        </Link>
      </h2>
      <p className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
        {taskLabel(evaluation.task, evaluation.task_names)}
        {(evaluation.input_language || evaluation.output_language) && <> · {languageSummary(evaluation)}</>}
      </p>
      {best && score ? (
        <div className="mt-3">
          <p className="flex min-w-0 items-center gap-1.5 text-sm font-medium text-neutral-900 dark:text-neutral-100">
            <Trophy size={15} className="shrink-0 text-saffron-600 dark:text-saffron-300" aria-hidden="true" />
            <span className="sr-only">{t("platform.find.bestAi")}: </span>
            <span className="truncate">{best.name}</span>
          </p>
          {best.skill_name && (
            <p className="truncate text-xs text-neutral-600 dark:text-neutral-400">
              {t("platform.ranking.withSkill", { skill: best.skill_name })}
            </p>
          )}
          <p className="mt-0.5 text-xs text-neutral-600 dark:text-neutral-400">{score.text}</p>
        </div>
      ) : (
        <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-400">
          {evaluation.can_view_results ? t("platform.ranking.noRankedResults") : t("platform.shared.teamResults")}
        </p>
      )}
      <div className="mt-auto flex items-center gap-2 pt-3 text-xs text-neutral-500 dark:text-neutral-400">
        {summary && summary.entry_count > 0 && (
          <span>{t("platform.find.compared", { count: summary.entry_count })}</span>
        )}
        {(score?.early || ongoing) && (
          <span className="rounded-full bg-saffron-50 px-2 py-0.5 font-medium text-saffron-800 dark:bg-saffron-950/40 dark:text-saffron-300">
            {score?.early
              ? t("platform.ranking.earlyResult")
              : t(method === "human" ? "platform.status.votingOpen" : "platform.status.inProgress")}
          </span>
        )}
        <ArrowRight size={15} aria-hidden="true"
          className="ml-auto shrink-0 text-primary-600 transition-transform group-hover:translate-x-0.5 dark:text-primary-300" />
      </div>
    </article>
  );
}

function TaskChip({ selected, onClick, children }: {
  selected: boolean;
  onClick: () => void;
  children: string;
}) {
  return (
    <button type="button" aria-pressed={selected} onClick={onClick}
      className={`inline-flex min-h-10 shrink-0 items-center whitespace-nowrap rounded-full border px-3.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ${selected
        ? "border-primary-600 bg-primary-600 font-medium text-white dark:border-primary-400 dark:bg-primary-400 dark:text-neutral-950"
        : "border-neutral-300 bg-white text-neutral-700 hover:border-primary-400 hover:bg-primary-50 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200 dark:hover:bg-neutral-800"}`}>
      {children}
    </button>
  );
}

export default function FindAI() {
  const { t } = useTranslation();
  const [params, setParams] = useSearchParams();
  const scope = discoveryScopeFromParams(params);
  const task = params.get("task") ?? "";
  const query = params.get("q") ?? "";
  const deferredQuery = useDeferredValue(query);
  const method = params.get("method");
  const options = usePlatformOptions();
  const rankings = useEvaluationPages(
    {
      ...scopeApiFilters(scope),
      task: task || undefined,
      q: deferredQuery || undefined,
      method: method ? methodFrom(method) : undefined,
    },
    { source: "discovery", onLeavePage: closeEvaluationCard, pageSize: CARDS_PER_PAGE },
  );
  // Languages, context and method sit behind "More filters"; how many are on
  // shows on the button so a hidden filter never silently narrows the list.
  const extraFilters = (scope.input_language ? 1 : 0) + (scope.output_language ? 1 : 0) +
    scope.tags.length + (method ? 1 : 0);
  const [filtersOpen, setFiltersOpen] = useState(extraFilters > 0);
  const filtersId = useId();
  const hasFilters = hasScopeFilters(scope) || Boolean(task || query || method);
  const { items, total } = rankings;
  const tasks = taskChoices(options.data?.tasks, { inUseOnly: true }).map(({ id, label }) => ({ id, label }));
  if (task && !tasks.some((option) => option.id === task)) tasks.push({ id: task, label: taskLabel(task) });
  const searchTerm = (task || query).trim().toLowerCase();
  const reviewTask = ["translation", "translate", "translator"].includes(searchTerm) ? "translation"
    : ["proofreading", "proofread", "proofreader"].includes(searchTerm) ? "proofreading" : undefined;
  const evaluationParams = applyScopeToParams(new URLSearchParams(), scope);
  if (task) evaluationParams.set("task", task);
  if (query) evaluationParams.set("q", query);
  if (method) evaluationParams.set("method", methodFrom(method));

  function updateParam(key: string, value: string) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        next.delete("page");
        return next;
      },
      { replace: true },
    );
  }

  return (
    <PlatformPage>
      <PageHeading title={t("platform.find.title")} description={t("platform.find.subtitle")} />
      <div className="mb-5 space-y-3">
        <div className="flex gap-2">
          <div className="relative min-w-0 flex-1">
            <Search size={18} className="pointer-events-none absolute left-3 top-3.5 text-neutral-500" aria-hidden="true" />
            <input
              type="search"
              className={`${s.input} pl-10`}
              aria-label={t("platform.find.searchLabel")}
              placeholder={t("platform.find.searchPlaceholder")}
              value={query}
              onChange={(event) => updateParam("q", event.target.value)}
            />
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
        <div role="group" aria-label={t("platform.find.tasksLabel")}
          className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0">
          <TaskChip selected={!task} onClick={() => updateParam("task", "")}>{t("platform.tasks.all")}</TaskChip>
          {tasks.map((option) => (
            <TaskChip key={option.id} selected={task === option.id}
              onClick={() => updateParam("task", task === option.id ? "" : option.id)}>
              {option.label}
            </TaskChip>
          ))}
        </div>
        {filtersOpen && (
          <div id={filtersId}>
            <ScopeFilters
              value={scope}
              options={options.data}
              leadingFilter={
                <div>
                  <label htmlFor={`${filtersId}-method`} className={s.label}>{t("platform.methods.tabsLabel")}</label>
                  <select
                    id={`${filtersId}-method`}
                    className={s.input}
                    aria-label={t("platform.methods.filterLabel")}
                    value={method ?? ""}
                    onChange={(event) => updateParam("method", event.target.value)}
                  >
                    <option value="">{t("platform.methods.allMethods")}</option>
                    <option value="human">{methodLabel("human")}</option>
                    <option value="ai">{methodLabel("ai")}</option>
                    <option value="script">{methodLabel("script")}</option>
                  </select>
                </div>
              }
              onChange={(next) => {
                rememberLanguageChange(scope, next);
                const updated = applyScopeToParams(params, next);
                updated.delete("page");
                setParams(updated, { replace: true });
              }}
            />
          </div>
        )}
        {hasFilters && (
          <button type="button" className={`${s.textButton} !min-h-0 !px-0 !py-1`}
            onClick={() => { clearRememberedLanguages(); setParams({}, { replace: true }); }}>
            {t("platform.filters.clear")}
          </button>
        )}
      </div>
      <div ref={rankings.top} className="scroll-mt-20 lg:scroll-mt-6">
        <p role="status" aria-live="polite" className="sr-only">
          {rankings.loading || rankings.isFetching
            ? t("platform.state.updating")
            : t("platform.find.rankedCount", { count: total })}
        </p>
      </div>
      <QueryState
        loading={rankings.loading}
        error={rankings.error || options.error}
        onRetry={() => {
          void rankings.refetch();
          void options.refetch();
        }}
      >
        {items.length ? (
          <>
            <div
              className={`grid gap-3 sm:grid-cols-2 xl:grid-cols-3 transition-opacity ${rankings.changing ? "opacity-50" : ""}`}
              aria-busy={rankings.changing}
            >
              {items.map((evaluation) => (
                <QueryErrorBoundary key={evaluation.id}>
                  <EvaluationCard evaluation={evaluation} />
                </QueryErrorBoundary>
              ))}
            </div>
            <Pagination label={t("platform.find.pagesLabel")} {...rankings.pagination} />
          </>
        ) : (
          <EmptyState
            title={hasFilters ? t("platform.find.emptyTitle") : t("platform.find.noneTitle")}
            description={!hasFilters
              ? t("platform.find.noneDescription")
              : task || query.trim()
              ? t("platform.find.emptyNoMatch", { term: task ? taskLabel(task) : query.trim() })
              : t("platform.find.emptyFewerFilters")}
            action={
              <>
                {reviewTask && <Link className={s.primaryButton} to="/studio?action=personal">{t("platform.find.compareClaude")}</Link>}
                {reviewTask && <Link className={s.secondaryButton} to="/resources?type=workflows&q=glossary">
                  {t("platform.find.reviewWithGlossary")}
                </Link>}
                <Link className={s.primaryButton} to={`/evaluate?${evaluationParams}`}>
                  {t("platform.find.exploreEvaluations")}
                </Link>
                <Link className={s.textButton} to={createEvaluationLink(scope, task || reviewTask)}>
                  <Plus size={17} aria-hidden="true" />
                  {t("platform.shared.createEvaluation")}
                </Link>
              </>
            }
          />
        )}
      </QueryState>
      {items.length > 0 && (
        <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <Link className={`${s.textButton} !px-0`} to={createEvaluationLink(scope, task)}>
            {t("platform.shared.createEvaluation")}
          </Link>
          <Link className={`${s.textButton} !px-0`} to="/resources?type=guides">
            {t("platform.find.browseGuides")}
          </Link>
        </div>
      )}
    </PlatformPage>
  );
}
