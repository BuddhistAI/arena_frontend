import { Link } from "react-router-dom";
import { ArrowRight, BarChart3 } from "lucide-react";
import {
  usePlatformEvaluations,
  usePlatformLeaderboard,
} from "../../hooks/usePlatform";
import type {
  Evaluation,
  EvaluationMethod,
  EvaluationMethodFilter,
  EvaluationResultSummary,
  ScopeSelection,
} from "../../types/platform";
import { EmptyState, MethodIcon, QueryState } from "./PlatformUI";
import { EvaluationResultStatus } from "./EvaluationResultStatus";
import { caseLabel } from "./EvaluationEvidence";
import { platformStyles as s } from "./platformStyles";
import {
  evaluationLink,
  compareEvaluationResults,
  formatScore,
  languageSummary,
  methodLabel,
  scopeApiFilters,
} from "./platformUtils";

const OVERVIEW_PAGE_SIZE = 6;

function RankingHeader({
  evaluation,
  method,
  summary = evaluation.result_summary,
  showStatus = true,
}: {
  evaluation: Evaluation;
  method: EvaluationMethod;
  summary?: EvaluationResultSummary | null;
  showStatus?: boolean;
}) {
  return (
    <header className="border-b border-neutral-200 px-5 py-4 dark:border-neutral-700">
      <div className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-primary-700 dark:text-primary-300">
        <MethodIcon method={method} size={15} />
        {methodLabel(method)}
      </div>
      <h3 className="break-words font-semibold leading-relaxed">{evaluation.name}</h3>
      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
        {languageSummary(evaluation)}
        {evaluation.tags.length > 0 && ` · ${evaluation.tags.join(" · ")}`}
      </p>
      {showStatus && <EvaluationResultStatus
        summary={summary}
        method={method}
        canViewResults={evaluation.can_view_results}
        className="mt-3"
      />}
    </header>
  );
}

function ViewLeaderboard({
  evaluation,
  method,
}: {
  evaluation: Evaluation;
  method: EvaluationMethod;
}) {
  return (
    <Link
      className={`${s.secondaryButton} !text-sm`}
      to={evaluationLink("/leaderboards", evaluation.id, { method })}
    >
      View leaderboard
      <ArrowRight size={15} aria-hidden="true" />
    </Link>
  );
}

/** Catalog summaries are explicitly requested for this method, never inferred. */
function RankedEvaluationPreview({
  evaluation,
  method,
}: {
  evaluation: Evaluation;
  method: EvaluationMethod;
}) {
  const top = evaluation.top_performing;
  if (!evaluation.can_view_results || !top || top.method !== method) return null;

  return (
    <section
      className={`${s.card} flex min-w-0 flex-col overflow-hidden`}
      aria-label={`${evaluation.name}, ${methodLabel(method)} leaderboard`}
    >
      <RankingHeader evaluation={evaluation} method={method} />
      <div className="flex-1 px-5 py-4">
        <p className="text-xs text-neutral-500 dark:text-neutral-400">Top performing</p>
        <p className="mt-1 break-words font-semibold">{top.name}</p>
        {top.skill_name && <p className={`${s.muted} mt-1`}>with {top.skill_name}</p>}
        <p className="mt-3 text-sm text-neutral-600 dark:text-neutral-300">
          {top.metric_label}{" "}
          <strong className="ml-1 tabular-nums text-neutral-900 dark:text-neutral-100">
            {formatScore(top.score, top.metric_label)}
          </strong>
        </p>
        {top.sample_count !== null && top.sample_count !== undefined && (
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {top.sample_count.toLocaleString()}{" "}
            {method === "script"
              ? top.sample_count === 1 ? "scored case" : "scored cases"
              : top.sample_count === 1 ? "vote" : "votes"}{" "}
            for the top model
          </p>
        )}
        {method === "ai" && evaluation.cost_note && (
          <p className="mt-3 text-xs text-neutral-500 dark:text-neutral-400">
            Cost comparison unavailable until billing is confirmed complete.
          </p>
        )}
      </div>
      <div className="px-5 pb-5 flex flex-wrap gap-2">
        <ViewLeaderboard evaluation={evaluation} method={method} />
        <Link className={`${s.textButton} !text-sm`} to={evaluationLink("/leaderboards", evaluation.id, {method, tab:"questions"})}>View {caseLabel(evaluation).toLowerCase()}</Link>
      </div>
    </section>
  );
}

/** At most three paged catalog requests; never one request per evaluation. */
export function AllEvaluationsOverview({
  evaluations,
  scope,
  task,
  method,
}: {
  evaluations: Evaluation[];
  scope: ScopeSelection;
  task: string;
  method: EvaluationMethodFilter;
}) {
  const filters = {
    ...scopeApiFilters(scope),
    task: task || undefined,
    ranked_only: true,
    limit: OVERVIEW_PAGE_SIZE,
  };
  const human = usePlatformEvaluations(
    { ...filters, method: "human" }, false, method === "all" || method === "human",
  );
  const ai = usePlatformEvaluations(
    { ...filters, method: "ai" }, false, method === "all" || method === "ai",
  );
  const script = usePlatformEvaluations(
    { ...filters, method: "script" }, false, method === "all" || method === "script",
  );
  const queries = [
    { method: "human" as const, query: human },
    { method: "ai" as const, query: ai },
    { method: "script" as const, query: script },
  ].filter((entry) => method === "all" || entry.method === method);
  const ranked = queries.flatMap(({ method: choice, query }) =>
    (query.data?.items ?? [])
      .filter((evaluation) => evaluation.can_view_results &&
        evaluation.methods.includes(choice) &&
        evaluation.top_performing?.method === choice)
      .map((evaluation) => ({ evaluation, method: choice })),
  ).sort((a, b) =>
    compareEvaluationResults(a.evaluation, b.evaluation) ||
    a.method.localeCompare(b.method),
  );
  const rankedIds = new Set(ranked.map(({ evaluation }) => evaluation.id));
  const others = evaluations.filter((evaluation) =>
    !rankedIds.has(evaluation.id) &&
    (method === "all" || evaluation.methods.includes(method)),
  ).sort(compareEvaluationResults);
  const loading = queries.some(({ query }) => query.isLoading);
  const errors = queries.filter(({ query }) => query.error);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-semibold">Available rankings</h2>
        <p className={`${s.muted} mt-1`}>
          Completed evaluations first, newest results first. Each evaluation and method has its own ranking.
        </p>
      </div>
      {ranked.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {ranked.map(({ evaluation, method: choice }) => (
            <RankedEvaluationPreview
              key={`${evaluation.id}:${choice}`}
              evaluation={evaluation}
              method={choice}
            />
          ))}
        </div>
      )}
      {loading && (
        <p className={s.muted} role="status">Loading rankings…</p>
      )}
      {errors.map(({ method: choice, query }) => (
        <div key={choice}>
          <p className="mb-2 text-sm font-medium">{methodLabel(choice)}</p>
          <QueryState loading={false} error={query.error} onRetry={() => { void query.refetch(); }} />
        </div>
      ))}
      {!ranked.length && !loading && !errors.length && (
        <EmptyState
          title="No ranked results yet"
          description="Results will appear here after votes or scored submissions are recorded. You can open an evaluation below to take part."
          icon={<BarChart3 size={23} aria-hidden="true" />}
        />
      )}
      {queries.some(({ query }) => query.hasNextPage) && (
        <div className="flex flex-wrap gap-3">
          {queries.filter(({ query }) => query.hasNextPage).map(({ method: choice, query }) => (
            <button
              key={choice}
              type="button"
              className={s.secondaryButton}
              disabled={query.isFetchingNextPage}
              onClick={() => { void query.fetchNextPage(); }}
            >
              {query.isFetchingNextPage
                ? `Loading more ${methodLabel(choice)} results…`
                : `Load more ${methodLabel(choice)} results`}
            </button>
          ))}
        </div>
      )}
      {others.length > 0 && (
        <section aria-label="Other evaluations">
          <h2 className="mb-3 text-lg font-semibold">Other evaluations</h2>
          <div className={`${s.card} divide-y divide-neutral-200 overflow-hidden dark:divide-neutral-700`}>
            {others.map((evaluation) => {
              const waiting = evaluation.can_view_results && !evaluation.top_performing;
              const choice = method === "all" ? evaluation.methods[0] : method;
              return (
                <div key={evaluation.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-medium">{evaluation.name}</p>
                    <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                      {languageSummary(evaluation)} · {evaluation.methods.map(methodLabel).join(" · ")}
                    </p>
                    {(waiting || !evaluation.can_view_results) && (
                      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        {waiting ? "Awaiting results" : "Results shared with the team"}
                      </p>
                    )}
                    <EvaluationResultStatus
                      summary={evaluation.result_summary}
                      method={method === "all" ? undefined : method}
                      canViewResults={evaluation.can_view_results}
                      className="mt-2"
                    />
                  </div>
                  <Link
                    className={`${s.secondaryButton} !text-sm`}
                    to={evaluationLink(
                      waiting ? "/evaluate" : "/leaderboards",
                      evaluation.id,
                      waiting ? choice ? { method: choice } : {} : { method },
                    )}
                  >
                    {waiting ? "Open evaluation" : "View results"}
                    <ArrowRight size={15} aria-hidden="true" />
                  </Link>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

type BoardQuery = ReturnType<typeof usePlatformLeaderboard>;

function MethodPreview({
  evaluation,
  method,
  query,
}: {
  evaluation: Evaluation;
  method: EvaluationMethod;
  query: BoardQuery;
}) {
  const board = query.data;
  return (
    <section
      className={`${s.card} min-w-0 overflow-hidden`}
      aria-label={`${evaluation.name}, ${methodLabel(method)} leaderboard`}
    >
      <RankingHeader
        evaluation={evaluation}
        method={method}
        summary={board?.result_summary ?? null}
        showStatus={!query.isLoading}
      />
      <div className="px-5 py-4">
        <QueryState loading={query.isLoading} error={query.error} onRetry={() => { void query.refetch(); }}>
          {board && board.rows.length > 0 ? (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <caption className="sr-only">
                    Leading models in {evaluation.name}, {methodLabel(method)}. Each ranking is for this evaluation and method only.
                  </caption>
                  <thead className="text-xs text-neutral-500 dark:text-neutral-400">
                    <tr>
                      <th scope="col" className="py-2 pr-3 text-left font-medium">#</th>
                      <th scope="col" className="py-2 pr-3 text-left font-medium">Model + skill</th>
                      <th scope="col" className="py-2 text-right font-medium">
                        {board.metric_label}
                        <span className="mt-1 block font-normal">
                          {board.higher_is_better ? "Higher is better" : "Lower is better"}
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {board.rows.slice(0, 3).map((row) => (
                      <tr key={`${row.model_id}-${row.submission_id ?? "model"}`}>
                        <td className="py-3 pr-3 align-top tabular-nums">{row.rank}</td>
                        <td className="py-3 pr-3 align-top">
                          <p className="break-words font-medium">{row.name}</p>
                          {row.skill_name && <p className="mt-1 text-xs text-neutral-500">with {row.skill_name}</p>}
                        </td>
                        <td className="py-3 text-right align-top tabular-nums">{formatScore(row.score, board.metric_label)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {method === "ai" && board.completed_pairs !== undefined && board.completed_pairs !== null &&
                board.total_pairs !== undefined && board.total_pairs !== null && (
                <p className={`${s.muted} mt-3`}>
                  {board.completed_pairs?.toLocaleString()} of {board.total_pairs?.toLocaleString()} comparisons completed
                </p>
              )}
              <div className="mt-4"><ViewLeaderboard evaluation={evaluation} method={method} /></div>
            </>
          ) : board ? (
            <>
              <p className={s.muted}>No ranked results yet</p>
              <Link
                className={`${s.secondaryButton} mt-4 !text-sm`}
                to={evaluationLink("/evaluate", evaluation.id, { method })}
              >
                Open evaluation
              </Link>
            </>
          ) : null}
        </QueryState>
      </div>
    </section>
  );
}

/** A selected evaluation has at most three separately queried methods. */
export function EvaluationMethodsOverview({ evaluation }: { evaluation: Evaluation }) {
  const human = usePlatformLeaderboard(evaluation.id, "human", evaluation.can_view_results && evaluation.methods.includes("human"));
  const ai = usePlatformLeaderboard(evaluation.id, "ai", evaluation.can_view_results && evaluation.methods.includes("ai"));
  const script = usePlatformLeaderboard(evaluation.id, "script", evaluation.can_view_results && evaluation.methods.includes("script"));
  const entries = [
    { method: "human" as const, query: human },
    { method: "ai" as const, query: ai },
    { method: "script" as const, query: script },
  ].filter(({ method }) => evaluation.methods.includes(method)).sort((a, b) =>
    compareEvaluationResults(
      { id: a.method, result_summary: a.query.data?.result_summary, top_performing: a.query.data?.rows[0] },
      { id: b.method, result_summary: b.query.data?.result_summary, top_performing: b.query.data?.rows[0] },
    ),
  );
  return (
    <div className="space-y-4">
      <p className={s.muted}>Results stay separate for each evaluation method.</p>
      <div className="grid items-start gap-4 md:grid-cols-2">
        {entries.map(({ method, query }) => (
          <MethodPreview key={method} evaluation={evaluation} method={method} query={query} />
        ))}
      </div>
    </div>
  );
}
