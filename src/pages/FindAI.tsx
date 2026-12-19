import { tagLabel } from "../components/platform/termNames";
import { useDeferredValue } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  BarChart3,
  ExternalLink,
  Plus,
  Search,
} from "lucide-react";
import { usePlatformOptions } from "../hooks/usePlatform";
import { useEvaluationPages } from "../hooks/useEvaluationPages";
import { platformDownloadUrl } from "../api/platform";
import {
  EmptyState,
  MethodIcon,
  PageHeading,
  PlatformPage,
  QueryState,
  ScopeFilters,
  ResultsFilters,
} from "../components/platform/PlatformUI";
import { EvaluationDownload } from "../components/platform/EvaluationDownload";
import { EvaluationResultStatus } from "../components/platform/EvaluationResultStatus";
import { useEvaluationCardState } from "../components/platform/useEvaluationCardState";
import { CompactRanking, EvaluationCardTabs, InlineLeaderboard } from "../components/platform/EvaluationCardTabs";
import { Pagination } from "../components/platform/Pagination";
import { QueryErrorBoundary } from "../components/QueryErrorBoundary";
import { platformStyles as s } from "../components/platform/platformStyles";
import {
  applyScopeToParams,
  closeEvaluationCard,
  createEvaluationLink,
  evaluationLink,
  formatCost,
  formatScore,
  hasScopeFilters,
  languageSummary,
  methodFrom,
  methodLabel,
  responseCostNote,
  scopeApiFilters,
  discoveryScopeFromParams,
  rememberLanguageChange,
  clearRememberedLanguages,
  taskChoices,
  taskLabel,
  withoutCostNote,
} from "../components/platform/platformUtils";
import type { Evaluation, Recommendation } from "../types/platform";
import { scriptLang } from "../lib/script";

function PickDetails({ pick, evaluation, value, hideCost }: {
  pick: Recommendation;
  evaluation: Evaluation;
  value?: boolean;
  hideCost?: boolean;
}) {
  const { t } = useTranslation();
  const source = platformDownloadUrl(pick.setup_url);
  const label = value ? t("platform.ranking.bestValue") : t("platform.ranking.topPerforming");
  const votes = pick.sample_count;
  return (
    <section aria-label={value
      ? t("platform.ranking.bestValueIn", { name: evaluation.name })
      : t("platform.ranking.topPerformingIn", { name: evaluation.name })}
      className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600 dark:text-neutral-300">
      <span className={value ? "font-medium text-saffron-800 dark:text-saffron-300" : "font-medium text-primary-700 dark:text-primary-300"}>{label}</span>
      {pick.method !== "script" && <>
        <span>{votes == null ? t("platform.ranking.voteCountMissing") : t("platform.ranking.basedOnVotes", { count: votes })}</span>
        {votes != null && votes < 10 && <>
          <strong>{t("platform.ranking.earlyResult")}</strong>
          <span>{t("platform.ranking.fewVotes")}</span>
        </>}
      </>}
      {!hideCost && pick.avg_cost_usd != null && <span>{t("platform.cost.perResponse", { cost: formatCost(pick.avg_cost_usd) })}</span>}
      {!pick.skill_name && (pick.skill_download_available || source) && <span>{t("platform.ranking.importedSkill")}</span>}
      <EvaluationDownload evaluationId={evaluation.id} record={pick}
        label={pick.skill_name || pick.skill_download_available ? t("platform.ranking.getSkill") : t("platform.ranking.getSetup")} className="!px-2 !py-1.5" />
      {source && <a className={`${s.textButton} !px-2 !py-1.5 !text-xs`} href={source} target="_blank" rel="noopener noreferrer">
        {t("platform.ranking.skillSource")} <ExternalLink size={13} aria-hidden="true" />
      </a>}
    </section>
  );
}

function RankedTaskCard({ evaluation }: { evaluation: Evaluation }) {
  const { t, i18n } = useTranslation();
  const method =
    evaluation.top_performing?.method ?? evaluation.methods[0] ?? "human";
  const recommendation = evaluation.top_performing;
  const costNote = method === "ai" ? evaluation.cost_note : null;
  const { expanded } = useEvaluationCardState(evaluation, method);
  const preview = evaluation.ranking_preview?.method === method ? evaluation.ranking_preview : null;
  const bestValue = !costNote && evaluation.best_value?.method === method ? evaluation.best_value : null;
  // Several submissions can share a model ID. Avoid assigning value to another setup.
  const valueIndex = bestValue ? preview?.rows.slice(0, 3).findIndex(row =>
    row.model_id === bestValue.model_id && row.configuration_id === bestValue.configuration_id &&
    row.name === bestValue.name && row.skill_name === bestValue.skill_name && row.score === bestValue.score
  ) ?? -1 : -1;
  const recommendationNote = withoutCostNote(
    evaluation.recommendation_note,
    costNote,
  );
  return (
    <article
      className={`${s.card} p-4 sm:p-6`}
      aria-labelledby={`evaluation-${evaluation.id}`}
    >
      <header className="mb-4">
        <h2
          id={`evaluation-${evaluation.id}`}
          lang={scriptLang(evaluation.name)}
          className="break-words text-xl font-semibold leading-snug tracking-tight text-neutral-950 sm:text-2xl dark:text-neutral-50"
        >
          {evaluation.name}
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-600 dark:text-neutral-300">
          <span>{taskLabel(evaluation.task, evaluation.task_names)}</span>
          <span className="inline-flex items-center gap-1.5">
            <MethodIcon method={method} size={15} />
            {methodLabel(method)}
          </span>
          {(evaluation.input_language || evaluation.output_language) && (
            <span>{languageSummary(evaluation)}</span>
          )}
          {evaluation.result_visibility === "team" && evaluation.can_view_results && (
            <span className={s.pill}>{t("platform.shared.teamResults")}</span>
          )}
        </div>
        <EvaluationResultStatus task={evaluation.task}
          summary={evaluation.result_summary}
          method={method}
          canViewResults={evaluation.can_view_results}
          inlineEvidence
          className="mt-3"
        />
      </header>
      <EvaluationCardTabs evaluation={evaluation} method={method}>
        {expanded ? <InlineLeaderboard evaluation={evaluation} method={method} /> : <>
          <CompactRanking evaluation={evaluation} method={method} renderExtra={(_, index) => <>
            {index === 0 && recommendation && <PickDetails pick={recommendation} evaluation={evaluation} hideCost={Boolean(costNote)} />}
            {index === valueIndex && bestValue && <PickDetails pick={bestValue} evaluation={evaluation} value />}
          </>} />
          {bestValue && valueIndex < 0 && <div className="border-t border-neutral-200 py-3 text-sm dark:border-neutral-700">
            <strong>{bestValue.name}</strong>{bestValue.skill_name && <span> {t("platform.ranking.withSkill", { skill: bestValue.skill_name })}</span>}
            <span className="float-right tabular-nums">{formatScore(bestValue.score, bestValue.metric_label)}</span>
            <PickDetails pick={bestValue} evaluation={evaluation} value />
          </div>}
        </>}
        {preview && recommendation && /character error rate|^cer$/i.test(preview.metric_label) && (
          <p className={`${s.muted} mt-2`}>{t("platform.ranking.cerNote", { edits: (recommendation.score * 100).toLocaleString(i18n.language, {maximumFractionDigits: 1}) })}</p>
        )}
        {costNote && (
          <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">
            {t("platform.cost.billingPending")}
          </p>
        )}
        <footer className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600 dark:text-neutral-400">
            {evaluation.publisher && (
              <span className="break-words">{t("platform.ranking.publishedBy", { publisher: evaluation.publisher })}</span>
            )}
            {method === "script" &&
              recommendation?.sample_count !== evaluation.result_summary?.case_count &&
              recommendation?.sample_count !== null &&
              recommendation?.sample_count !== undefined && (
                <span>
                  {t("platform.ranking.scoredExamplesTop", { count: recommendation.sample_count })}
                </span>
              )}
          </div>
          <Link
            className={`${s.textButton} !px-3 !py-2`}
            to={evaluationLink("/leaderboards", evaluation.id, { method, ...(preview?.run_id ? { run_id: preview.run_id } : {}) })}
          >
            <BarChart3 size={16} aria-hidden="true" />
            {t("platform.shared.viewLeaderboard")}
          </Link>
        </footer>
        {(recommendationNote || evaluation.tags.length > 0) && (
          <details className="mt-1 border-t border-neutral-100 pt-3 text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
            <summary className="cursor-pointer rounded py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
              {t("platform.ranking.evaluationDetails")}
            </summary>
            {evaluation.tags.length > 0 && (
              <p className="mt-2 break-words">{t("platform.ranking.contextTags", { tags: evaluation.tags.map((tag) => tagLabel(tag, evaluation.tag_names?.[tag])).join(" · ") })}</p>
            )}
            {recommendationNote && <p className="mt-2 max-w-3xl leading-relaxed">
              {method === "script"
                ? t("platform.ranking.scriptRecommendation")
                : recommendationNote}
            </p>}
          </details>
        )}
      </EvaluationCardTabs>
    </article>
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
    { source: "discovery", onLeavePage: closeEvaluationCard },
  );
  const hasFilters = hasScopeFilters(scope) || Boolean(task || query || method);
  const { items, total } = rankings;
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
      <PageHeading
        title={t("platform.find.title")}
      />
      <ResultsFilters scope={scope} task={task ? taskLabel(task, options.data?.tasks.find(item => item.id === task)?.label) : undefined} query={query} method={method ? methodLabel(methodFrom(method)) : undefined}>
        <ScopeFilters
          value={scope}
          options={options.data}
          leadingFilter={
            <div>
              <div className="flex flex-wrap justify-between gap-x-2">
                <label htmlFor="find-task" className={s.label}>{t("platform.tasks.label")}</label>
                <Link className="text-sm font-medium text-primary-700 hover:underline dark:text-primary-300"
                  to={createEvaluationLink(scope) + "&new_task=1"}>{t("platform.tasks.newTask")}</Link>
              </div>
              <select
                id="find-task"
                className={s.input}
                value={task}
                onChange={(event) => updateParam("task", event.target.value)}
              >
                <option value="">{t("platform.tasks.all")}</option>
                {taskChoices(options.data?.tasks, { inUseOnly: true }).map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
                {task &&
                  !taskChoices(options.data?.tasks, { inUseOnly: true }).some((option) => option.id === task) && (
                    <option value={task}>{taskLabel(task)}</option>
                  )}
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
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 basis-full min-[370px]:flex-1">
            <Search
              size={18}
              className="pointer-events-none absolute left-3 top-3.5 text-neutral-500"
              aria-hidden="true"
            />
            <input
              type="search"
              className={`${s.input} pl-10`}
              aria-label={t("platform.find.searchLabel")}
              placeholder={t("platform.find.searchPlaceholder")}
              value={query}
              onChange={(event) => updateParam("q", event.target.value)}
            />
          </div>
          <select
            className={`${s.input} !w-auto max-w-full !text-sm !pr-1`}
            aria-label={t("platform.methods.filterLabel")}
            value={method ?? ""}
            onChange={(event) => updateParam("method", event.target.value)}
          >
            <option value="">{t("platform.methods.allMethods")}</option>
            <option value="human">{methodLabel("human")}</option>
            <option value="ai">{methodLabel("ai")}</option>
            <option value="script">{methodLabel("script")}</option>
          </select>
          {hasFilters && (
            <button
              type="button"
              className={s.textButton}
              onClick={() => { clearRememberedLanguages(); setParams({}, { replace: true }); }}
            >
              {t("platform.filters.clear")}
            </button>
          )}
        </div>
      </ResultsFilters>
      <div ref={rankings.top} className="mb-3 flex scroll-mt-20 flex-wrap items-center justify-between gap-2 text-sm text-neutral-600 dark:text-neutral-400 lg:scroll-mt-6">
        <p role="status" aria-live="polite">
          {rankings.loading || rankings.isFetching
            ? t("platform.state.updating")
            : t("platform.find.rankedCount", { count: total })}
        </p>
        <Link className="text-primary-700 hover:underline dark:text-primary-300" to="/docs#overview">{t("platform.find.taskGuide")}</Link>
        {items.some(item => item.top_performing?.avg_cost_usd != null || item.best_value?.avg_cost_usd != null) && (
          <details className="text-sm">
            <summary className="cursor-pointer text-primary-700 dark:text-primary-300">{t("platform.cost.howCalculated")}</summary>
            <p className="mt-2 max-w-md">{responseCostNote()}</p>
          </details>
        )}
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
              className={`space-y-5 transition-opacity ${rankings.changing ? "opacity-50" : ""}`}
              aria-busy={rankings.changing}
            >
              {items.map((evaluation) => (
                <QueryErrorBoundary key={evaluation.id}>
                  <RankedTaskCard evaluation={evaluation} />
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
                <Link
                  className={s.primaryButton}
                  to={`/evaluate?${evaluationParams}`}
                >
                  {t("platform.find.exploreEvaluations")}
                </Link>
                <Link
                  className={s.textButton}
                  to={createEvaluationLink(scope, task || reviewTask)}
                >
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
          <Link
            className={`${s.textButton} !px-0`}
            to={createEvaluationLink(scope, task)}
          >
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
