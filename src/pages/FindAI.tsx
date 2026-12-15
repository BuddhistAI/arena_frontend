import { useDeferredValue } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  BarChart3,
  Coins,
  ExternalLink,
  Plus,
  Search,
  Sparkles,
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
} from "../components/platform/PlatformUI";
import { EvaluationDownload } from "../components/platform/EvaluationDownload";
import { EvaluationResultStatus } from "../components/platform/EvaluationResultStatus";
import { EvaluationCardTabs, InlineLeaderboard } from "../components/platform/EvaluationCardTabs";
import { Pagination } from "../components/platform/Pagination";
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
  taskLabel,
  withoutCostNote,
} from "../components/platform/platformUtils";
import type { Evaluation, Recommendation } from "../types/platform";

function RecommendationCard({
  recommendation,
  value,
  evaluation,
  costUnavailable = false,
  wide = false,
}: {
  recommendation: Recommendation | null;
  value?: boolean;
  evaluation: Evaluation;
  costUnavailable?: boolean;
  wide?: boolean;
}) {
  const Icon = value ? Coins : Sparkles;
  const source = platformDownloadUrl(recommendation?.setup_url);
  const label = value ? "Best value" : "Top performing";
  const usesVotes =
    recommendation?.method === "human" || recommendation?.method === "ai";
  const voteCount = recommendation?.sample_count;
  const hasVoteCount = voteCount !== null && voteCount !== undefined;
  const isEarlyResult = usesVotes && hasVoteCount && voteCount < 10;
  return (
    <section
      className={`min-w-0 rounded-lg border p-4 ${wide ? "sm:grid sm:grid-cols-[minmax(0,1fr)_auto] sm:gap-x-6" : ""} ${value ? "border-saffron-100 bg-saffron-50/60 dark:border-saffron-900 dark:bg-saffron-950/40" : "border-primary-100 bg-primary-50/60 dark:border-primary-900 dark:bg-primary-950/40"}`}
      aria-label={`${label} in ${evaluation.name}`}
    >
      <h3
        className={`mb-1 flex items-center gap-2 text-sm font-medium ${value ? "text-saffron-700 dark:text-saffron-300" : "text-primary-700 dark:text-primary-300"}`}
      >
        <Icon size={17} aria-hidden="true" />
        {label}
      </h3>
      {recommendation ? (
        <>
          <div className="min-w-0">
            <p className="break-words text-lg font-semibold text-neutral-900 dark:text-neutral-100">
              {recommendation.name}
            </p>
            {(recommendation.skill_name || recommendation.skill_download_available || source) && (
              <p className={`${s.muted} mt-1 break-words`}>
                {recommendation.skill_name ? `with ${recommendation.skill_name}` : "with an imported skill"}
              </p>
            )}
            {usesVotes && (
              <div className="mt-1 text-sm leading-relaxed text-neutral-600 dark:text-neutral-400">
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span>
                    {hasVoteCount
                      ? `Based on ${voteCount.toLocaleString()} ${voteCount === 1 ? "vote" : "votes"}`
                      : "Vote count not reported"}
                  </span>
                  {isEarlyResult && (
                    <span className="font-medium">Early result</span>
                  )}
                </p>
                {isEarlyResult && (
                  <p className="mt-1">
                    Few votes so far; the ranking may change.
                  </p>
                )}
              </div>
            )}
          </div>
          <div className={`mt-3 flex flex-wrap gap-x-6 gap-y-2 ${wide ? "sm:col-start-2 sm:row-span-2 sm:row-start-1 sm:mt-0 sm:self-center sm:text-right" : ""}`}>
            <div>
              <p className="font-mono text-lg font-semibold tabular-nums">
                {formatScore(recommendation.score, recommendation.metric_label)}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
                {recommendation.metric_label}
              </p>
            </div>
            {!costUnavailable && recommendation.avg_cost_usd != null && (
              <div>
                <p className="font-mono text-lg font-semibold tabular-nums">
                  {formatCost(recommendation.avg_cost_usd)}
                </p>
                <p className={s.muted}>Avg. cost per response</p>
              </div>
            )}
          </div>
          {recommendation.harness && (
            <details className="col-span-full mt-2 break-words text-xs text-neutral-600 dark:text-neutral-400">
              <summary className="cursor-pointer">Model setup</summary>
              {recommendation.model_id} · {recommendation.harness} · {recommendation.package_hash?.slice(0,12) ?? "Baseline"}
            </details>
          )}
          {(recommendation.download_url ||
            recommendation.skill_download_available ||
            source) && (
            <div className="col-span-full mt-3 flex flex-wrap items-center gap-2">
              <EvaluationDownload
                evaluationId={evaluation.id}
                record={recommendation}
                label={`Get ${recommendation.skill_name || recommendation.skill_download_available ? "skill" : "setup"}`}
                className="!px-3 !py-2"
              />
              {source && (
                <a
                  className={`${s.textButton} !px-2 !py-2 !text-xs`}
                  href={source}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Skill source
                  <ExternalLink size={13} aria-hidden="true" />
                </a>
              )}
            </div>
          )}
        </>
      ) : (
        <p className="font-medium">No ranked results yet</p>
      )}
    </section>
  );
}

function RankedTaskCard({ evaluation }: { evaluation: Evaluation }) {
  const method =
    evaluation.top_performing?.method ?? evaluation.methods[0] ?? "human";
  const recommendation = evaluation.top_performing;
  const costNote = method === "ai" ? evaluation.cost_note : null;
  const bestValue = costNote ? null : evaluation.best_value;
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
          className="break-words text-xl font-semibold leading-snug tracking-tight text-neutral-950 sm:text-2xl dark:text-neutral-50"
        >
          {evaluation.name}
        </h2>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-600 dark:text-neutral-300">
          <span>{taskLabel(evaluation.task)}</span>
          <span className="inline-flex items-center gap-1.5">
            <MethodIcon method={method} size={15} />
            {methodLabel(method)}
          </span>
          {(evaluation.input_language || evaluation.output_language) && (
            <span>{languageSummary(evaluation)}</span>
          )}
          {evaluation.result_visibility === "team" && evaluation.can_view_results && (
            <span className={s.pill}>Team results</span>
          )}
        </div>
        <EvaluationResultStatus
          summary={evaluation.result_summary}
          method={method}
          canViewResults={evaluation.can_view_results}
          inlineEvidence
          className="mt-3"
        />
      </header>
      <EvaluationCardTabs evaluation={evaluation} method={method}>
        <div className={`mt-4 grid gap-3 ${bestValue ? "sm:grid-cols-2" : ""}`}>
          <RecommendationCard
            recommendation={recommendation}
            evaluation={evaluation}
            costUnavailable={Boolean(costNote)}
            wide={!bestValue}
          />
          {bestValue && (
            <RecommendationCard recommendation={bestValue} evaluation={evaluation} value />
          )}
        </div>
        {costNote && (
          <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">
            Costs and best value are unavailable while billing is pending.
          </p>
        )}
        <footer className="mt-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 text-xs text-neutral-600 dark:text-neutral-400">
            {evaluation.publisher && (
              <span className="break-words">Published by @{evaluation.publisher}</span>
            )}
            {method === "script" &&
              recommendation?.sample_count !== null &&
              recommendation?.sample_count !== undefined && (
                <span>
                  {recommendation.sample_count.toLocaleString()}{" "}
                  {recommendation.sample_count === 1 ? "scored example" : "scored examples"}{" "}
                  for the top model
                </span>
              )}
          </div>
          <InlineLeaderboard evaluation={evaluation} method={method} />
          <Link
            className={`${s.textButton} !px-3 !py-2`}
            to={evaluationLink("/leaderboards", evaluation.id, { method })}
          >
            <BarChart3 size={16} aria-hidden="true" />
            View leaderboard
          </Link>
        </footer>
        {(recommendationNote || evaluation.tags.length > 0) && (
          <details className="mt-1 border-t border-neutral-100 pt-3 text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
            <summary className="cursor-pointer rounded py-1 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
              Evaluation details
            </summary>
            {evaluation.tags.length > 0 && (
              <p className="mt-2 break-words">Context · {evaluation.tags.join(" · ")}</p>
            )}
            {recommendationNote && <p className="mt-2 max-w-3xl leading-relaxed">
              {method === "script"
                ? "Top performing is the highest-ranked submission under this evaluation’s scoring rule. A best-value pick needs comparable measured costs, which uploaded predictions do not yet provide."
                : recommendationNote}
            </p>}
          </details>
        )}
      </EvaluationCardTabs>
    </article>
  );
}

export default function FindAI() {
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
        title="BuddhistAI — Find the best AI for each task"
        description="Choose a task and languages. Narrow your results by tradition, topic or text."
      />
      <ScopeFilters
        value={scope}
        options={options.data}
        leadingFilter={
          <div>
            <label htmlFor="find-task" className={s.label}>
              Task
            </label>
            <select
              id="find-task"
              className={s.input}
              value={task}
              onChange={(event) => updateParam("task", event.target.value)}
            >
              <option value="">All tasks</option>
              {options.data?.tasks.map((option) => (
                <option key={option.id} value={option.id}>
                  {option.label}
                </option>
              ))}
              {task &&
                !options.data?.tasks.some((option) => option.id === task) && (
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
      <div className="mb-5 flex flex-wrap items-end gap-3">
        <div className="relative min-w-48 flex-1">
          <Search
            size={18}
            className="pointer-events-none absolute left-3 top-3.5 text-neutral-500"
            aria-hidden="true"
          />
          <input
            type="search"
            className={`${s.input} pl-10`}
            aria-label="Search ranked tasks"
            placeholder="Search ranked tasks"
            value={query}
            onChange={(event) => updateParam("q", event.target.value)}
          />
        </div>
        <select
          className={`${s.input} !w-auto max-w-full !text-sm`}
          aria-label="Filter by evaluation method"
          value={method ?? ""}
          onChange={(event) => updateParam("method", event.target.value)}
        >
          <option value="">All methods</option>
          <option value="human">Human voting</option>
          <option value="ai">AI voting</option>
          <option value="script">Script scoring</option>
        </select>
        {hasFilters && (
          <button
            type="button"
            className={s.textButton}
            onClick={() => { clearRememberedLanguages(); setParams({}, { replace: true }); }}
          >
            Clear filters
          </button>
        )}
      </div>
      <div ref={rankings.top} className="mb-4 flex scroll-mt-20 flex-wrap justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400 lg:scroll-mt-6">
        <p>Only evaluations with matching rankings are shown.</p>
        <p role="status" aria-live="polite">
          {rankings.loading || rankings.isFetching
            ? "Updating…"
            : `${total} ranked evaluation${total === 1 ? "" : "s"}`}
        </p>
      </div>
      {items.some((evaluation) => evaluation.top_performing?.method !== "script") && (
        <p className="mb-4 text-xs leading-relaxed text-neutral-600 dark:text-neutral-400">
          {responseCostNote}
        </p>
      )}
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
                <RankedTaskCard key={evaluation.id} evaluation={evaluation} />
              ))}
            </div>
            <Pagination label="Ranked task pages" {...rankings.pagination} />
          </>
        ) : (
          <EmptyState
            title="No ranked tasks match this selection"
            description="Published results will appear here once models have been evaluated for this selection. You can help fill the gap."
            action={
              <>
                {hasFilters && (
                  <button
                    type="button"
                    className={s.secondaryButton}
                    onClick={() => { clearRememberedLanguages(); setParams({}, { replace: true }); }}
                  >
                    Clear filters
                  </button>
                )}
                <Link
                  className={s.primaryButton}
                  to={`/evaluate?${evaluationParams}`}
                >
                  Explore evaluations
                </Link>
                <Link
                  className={s.textButton}
                  to={createEvaluationLink(scope, task)}
                >
                  <Plus size={17} aria-hidden="true" />
                  Create an evaluation
                </Link>
              </>
            }
          />
        )}
      </QueryState>
      {items.length > 0 && (
        <div className="mt-7 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <span className="text-neutral-500 dark:text-neutral-400">
            Missing a task or language?
          </span>
          <Link
            className={`${s.textButton} !px-0`}
            to={createEvaluationLink(scope, task)}
          >
            Create an evaluation
          </Link>
          <Link className={`${s.textButton} !px-0`} to="/resources?type=guides">
            Browse task guides
          </Link>
        </div>
      )}
    </PlatformPage>
  );
}
