import { tagLabel } from "./termNames";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Trans, useTranslation } from "react-i18next";
import { ArrowRight, BarChart3 } from "lucide-react";
import { useEvaluationPages } from "../../hooks/useEvaluationPages";
import {
  usePlatformEvaluation,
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
import { EvaluationCardTabs, InlineLeaderboard, CompactRanking } from "./EvaluationCardTabs";
import { WithModelLogo } from "./ModelName";
import { useEvaluationCardState } from "./useEvaluationCardState";
import { Pagination } from "./Pagination";
import { QueryErrorBoundary } from "../QueryErrorBoundary";
import { platformStyles as s } from "./platformStyles";
import {
  closeEvaluationCard,
  evaluationLink,
  evaluationMatchesScope,
  compareEvaluationResults,
  formatScore,
  languageSummary,
  methodLabel,
  resultSummaryOf,
  scopeApiFilters,
} from "./platformUtils";
import { scriptLang } from "../../lib/script";

function rankingContext(evaluation: Evaluation) {
  const languages = evaluation.input_language || evaluation.output_language
    ? languageSummary(evaluation)
    : null;
  return [languages, ...evaluation.tags.map((tag) => tagLabel(tag, evaluation.tag_names?.[tag]))].filter(Boolean).join(" · ");
}

/** Who published the evaluation: their public username, never their real name. */
function PublisherLine({ publisher, className = "" }: { publisher?: string | null; className?: string }) {
  if (!publisher) return null;
  return (
    <p className={`flex min-w-0 items-center gap-1.5 text-xs text-neutral-600 dark:text-neutral-300 ${className}`}>
      <span
        aria-hidden="true"
        className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary-50 text-[11px] font-medium uppercase text-primary-700 dark:bg-primary-900/40 dark:text-primary-300"
      >
        {publisher.charAt(0)}
      </span>
      <span className="min-w-0 [overflow-wrap:anywhere]">
        <Trans
          i18nKey="platform.ranking.publishedBy"
          values={{ publisher }}
          components={{ name: <span className="font-medium text-neutral-900 dark:text-neutral-100" /> }}
        />
      </span>
    </p>
  );
}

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
  const context = rankingContext(evaluation);
  return (
    <header className="border-b border-neutral-200 px-4 py-4 sm:px-5 dark:border-neutral-700">
      <h3 lang={scriptLang(evaluation.name)} className="text-xl font-semibold leading-snug text-neutral-950 [overflow-wrap:anywhere] dark:text-neutral-50">
        {evaluation.name}
      </h3>
      <PublisherLine publisher={evaluation.publisher} className="mt-1.5" />
      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-neutral-600 dark:text-neutral-300">
        <span className="inline-flex items-center gap-1.5">
          <MethodIcon method={method} size={15} />
          {methodLabel(method)}
        </span>
        {context && <span className="[overflow-wrap:anywhere]">{context}</span>}
      </div>
      {showStatus && <EvaluationResultStatus task={evaluation.task}
        summary={summary}
        method={method}
        canViewResults={evaluation.can_view_results}
        className="mt-3"
        inlineEvidence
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
  const { t } = useTranslation();
  return (
    <Link
      className={`${s.secondaryButton} !text-sm`}
      to={evaluationLink("/leaderboards", evaluation.id, { method })}
    >
      {t("platform.shared.viewLeaderboard")}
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
  const { t } = useTranslation();
  const { expanded } = useEvaluationCardState(evaluation, method);
  const top = evaluation.top_performing;
  if (!evaluation.can_view_results || !top || top.method !== method) return null;

  return (
    <section
      className={`${s.card} flex min-w-0 flex-col overflow-hidden ${expanded ? "md:col-span-2" : ""}`}
      data-expanded={expanded}
      aria-label={t("platform.leaderboards.methodLeaderboard", { name: evaluation.name, method: methodLabel(method) })}
    >
      <RankingHeader evaluation={evaluation} method={method} />
      <EvaluationCardTabs evaluation={evaluation} method={method}>
        <div className="px-4 py-3 sm:px-5">
          {expanded ? <InlineLeaderboard evaluation={evaluation} method={method} /> : <CompactRanking evaluation={evaluation} method={method} />}
          <div className="mt-3"><ViewLeaderboard evaluation={evaluation} method={method} /></div>
        </div>
      </EvaluationCardTabs>
    </section>
  );
}

/** A shared link that opens one card, as it was when this list was opened. */
function linkedCard(params: URLSearchParams): {
  id: string | null;
  method?: EvaluationMethod;
} {
  const id = params.get("card") ?? params.get("evaluation");
  const method = params.get(params.has("card") ? "card_method" : "method");
  return {
    id,
    method: method === "human" || method === "ai" || method === "script" ? method : undefined,
  };
}

/** Two lists, each in pages of ten that the server filters, sorts and cuts. */
export function AllEvaluationsOverview({
  scope,
  task,
  method,
}: {
  scope: ScopeSelection;
  task: string;
  method: EvaluationMethodFilter;
}) {
  const { t } = useTranslation();
  const [params] = useSearchParams();
  const filters = {
    ...scopeApiFilters(scope),
    task: task || undefined,
    method: method === "all" ? undefined : method,
  };
  // An open card closes with the page it is on, not with the other list's.
  function closeCardOutside(kept: Evaluation[], next: URLSearchParams) {
    const open = linkedCard(next);
    if (kept.some((evaluation) => evaluation.id === open.id)) return;
    closeEvaluationCard(next);
    if (next.has("evaluation")) next.set("method", method);
    for (const key of ["evaluation", "tab"]) next.delete(key);
  }
  // Each item is one evaluation with one method's results.
  const rankings = useEvaluationPages(
    { ...filters, ranked_only: true, per_method: true },
    { onLeavePage: (next) => closeCardOutside(others.items, next) },
  );
  const others = useEvaluationPages(
    { ...filters, unranked_only: true },
    { param: "others_page", onLeavePage: (next) => closeCardOutside(rankings.items, next) },
  );

  // A shared link can open a card that is on another page by now. Show it
  // first on the page the link opened, so the link always works.
  const view = JSON.stringify([scope, task, rankings.pagination.page, others.pagination.page]);
  const [link] = useState(() => ({ ...linkedCard(params), view }));
  const loaded = !rankings.loading && !others.loading;
  const listed =
    others.items.some((evaluation) => evaluation.id === link.id) ||
    rankings.items.some((evaluation) => evaluation.id === link.id &&
      (!link.method || evaluation.top_performing?.method === link.method));
  const missing = loaded && !listed && link.view === view &&
    (method === "all" || !link.method || link.method === method);
  const linkedEvaluation = usePlatformEvaluation(missing ? link.id : null, link.method).data;
  const extra = missing && linkedEvaluation &&
    evaluationMatchesScope(linkedEvaluation, scope, task) &&
    (method === "all" || linkedEvaluation.methods.includes(method))
    ? [linkedEvaluation]
    : [];
  const ranked = [...extra.filter((evaluation) => evaluation.top_performing), ...rankings.items];
  const unranked = [...extra.filter((evaluation) => !evaluation.top_performing), ...others.items];

  return (
    <div className="space-y-6">
      <div ref={rankings.top} className="scroll-mt-20 lg:scroll-mt-6">
        <h2 className="text-lg font-semibold">{t("platform.leaderboards.availableRankings")}</h2>
      </div>
      {rankings.loading ? (
        <p className={s.muted} role="status">{t("platform.leaderboards.loadingRankings")}</p>
      ) : rankings.error ? (
        <QueryState loading={false} error={rankings.error} onRetry={() => { void rankings.refetch(); }} />
      ) : ranked.length > 0 ? (
        <div>
          <div
            className={`sharp-grid transition-opacity md:grid-cols-2 ${rankings.changing ? "opacity-50" : ""}`}
            aria-busy={rankings.changing}
          >
            {ranked.map((evaluation) => evaluation.top_performing && (
              <QueryErrorBoundary key={`${evaluation.id}:${evaluation.top_performing.method}`}>
                <RankedEvaluationPreview
                  evaluation={evaluation}
                  method={evaluation.top_performing.method}
                />
              </QueryErrorBoundary>
            ))}
          </div>
          <Pagination label={t("platform.leaderboards.rankingPages")} {...rankings.pagination} />
        </div>
      ) : (
        <EmptyState
          title={t("platform.ranking.noRankedResults")}
          description={t("platform.leaderboards.humanNeedsVotes")}
          icon={<BarChart3 size={23} aria-hidden="true" />}
        />
      )}
      {(unranked.length > 0 || others.error) && (
        <section aria-label={t("platform.shared.otherEvaluations")}>
          <div ref={others.top} className="scroll-mt-20 lg:scroll-mt-6">
            <h2 className="mb-3 text-lg font-semibold">{t("platform.shared.otherEvaluations")}</h2>
          </div>
          {others.error ? (
            <QueryState loading={false} error={others.error} onRetry={() => { void others.refetch(); }} />
          ) : <>
            <div
              className={`${s.card} divide-y divide-neutral-200 overflow-hidden transition-opacity dark:divide-neutral-700 ${others.changing ? "opacity-50" : ""}`}
              aria-busy={others.changing}
            >
              {unranked.map((evaluation) => {
                const waiting = evaluation.can_view_results && !evaluation.top_performing && !evaluation.result_summary?.has_results;
                const choice = method === "all" ? evaluation.methods[0] : method;
                return (
                  <QueryErrorBoundary key={evaluation.id}><div className="min-w-0">
                    <div className="px-5 py-4">
                      <p lang={scriptLang(evaluation.name)} className="break-words text-lg font-semibold">{evaluation.name}</p>
                      <PublisherLine publisher={evaluation.publisher} className="mt-1" />
                      <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
                        {[...evaluation.methods.map(methodLabel), rankingContext(evaluation)].filter(Boolean).join(" · ")}
                      </p>
                      <EvaluationResultStatus task={evaluation.task}
                        summary={method === "all" ? evaluation.result_summary : resultSummaryOf(evaluation, method) ?? evaluation.result_summary}
                        method={method === "all" ? undefined : method}
                        canViewResults={evaluation.can_view_results}
                        className="mt-2"
                      />
                    </div>
                    {choice && evaluation.can_view_results ? <EvaluationCardTabs evaluation={evaluation} method={choice}>
                      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                        {waiting && <p className="text-xs text-neutral-500 dark:text-neutral-400">{t("platform.leaderboards.awaitingResults")}</p>}
                        <Link className={s.secondaryButton} to={evaluationLink(waiting ? "/evaluate" : "/leaderboards", evaluation.id, {method:choice})}>
                          {waiting ? t("platform.shared.openEvaluation") : t("platform.leaderboards.viewResults")}<ArrowRight size={15} aria-hidden="true" />
                        </Link>
                      </div>
                    </EvaluationCardTabs> : <p className="px-5 pb-4 text-xs text-neutral-500">{t("platform.leaderboards.teamOnly")}</p>}
                  </div></QueryErrorBoundary>
                );
              })}
            </div>
            <Pagination label={t("platform.leaderboards.otherPages")} {...others.pagination} />
          </>}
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
  const { t } = useTranslation();
  const board = query.data;
  return (
    <section
      className={`${s.card} min-w-0 overflow-hidden`}
      aria-label={t("platform.leaderboards.methodLeaderboard", { name: evaluation.name, method: methodLabel(method) })}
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
                    {t("platform.leaderboards.leadingCaption", { name: evaluation.name, method: methodLabel(method) })}
                  </caption>
                  <thead className="text-xs text-neutral-500 dark:text-neutral-400">
                    <tr>
                      <th scope="col" className="py-2 pr-3 text-left font-medium">#</th>
                      <th scope="col" className="py-2 pr-3 text-left font-medium">{t("platform.ranking.modelAndSkill")}</th>
                      <th scope="col" className="py-2 text-right font-medium">
                        {board.metric_label}
                        <span className="mt-1 block font-normal">
                          {board.higher_is_better ? t("platform.ranking.higherIsBetter") : t("platform.ranking.lowerIsBetter")}
                        </span>
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {board.rows.slice(0, 3).map((row) => (
                      <tr key={`${row.model_id}-${row.submission_id ?? "model"}`}>
                        <td className="py-3 pr-3 align-top tabular-nums">{row.rank}</td>
                        <td className="py-3 pr-3 align-top">
                          <WithModelLogo name={row.name} modelId={row.model_id} method={method}>
                            <p className="break-words font-medium">{row.name}</p>
                            {row.skill_name && <p className="mt-1 text-xs text-neutral-500">{t("platform.ranking.withSkill", { skill: row.skill_name })}</p>}
                          </WithModelLogo>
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
                  {t("platform.shared.comparisonsCompleted", { completed: board.completed_pairs, total: board.total_pairs })}
                </p>
              )}
              <div className="mt-4"><ViewLeaderboard evaluation={evaluation} method={method} /></div>
            </>
          ) : board ? (
            <>
              <p className={s.muted}>{t("platform.ranking.noRankedResults")}</p>
              <Link
                className={`${s.secondaryButton} mt-4 !text-sm`}
                to={evaluationLink("/evaluate", evaluation.id, { method })}
              >
                {t("platform.shared.openEvaluation")}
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
  const { t } = useTranslation();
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
      <p className={s.muted}>{t("platform.leaderboards.separateMethods")}</p>
      <div className="sharp-grid md:grid-cols-2">
        {entries.map(({ method, query }) => (
          <MethodPreview key={method} evaluation={evaluation} method={method} query={query} />
        ))}
      </div>
    </div>
  );
}
