import { useMemo } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  ArrowLeft,
  BarChart3,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  FilePlus2,
  Info,
  Plus,
  Search,
  Users,
} from "lucide-react";
import {
  usePlatformEvaluation,
  usePlatformEvaluations,
  usePlatformLeaderboard,
  usePlatformOptions,
} from "../hooks/usePlatform";
import { platformDownloadUrl } from "../api/platform";
import { submissionDetailPath } from "../utils/submissionPath";
import {
  EmptyState,
  MethodTabs,
  PageHeading,
  PlatformPage,
  QueryState,
  ScopeFilters,
} from "../components/platform/PlatformUI";
import { EvaluationDownload } from "../components/platform/EvaluationDownload";
import { EvaluationResultStatus } from "../components/platform/EvaluationResultStatus";
import { caseLabel } from "../components/platform/platformUtils";
import EvaluationEvidence from "../components/platform/EvaluationEvidence";
import {
  AllEvaluationsOverview,
  EvaluationMethodsOverview,
} from "../components/platform/LeaderboardOverview";
import { platformStyles as s } from "../components/platform/platformStyles";
import {
  applyScopeToParams,
  compareEvaluationResults,
  createEvaluationLink,
  csvCell,
  evaluationLink,
  evaluationMatchesScope,
  formatCost,
  formatScore,
  hasScopeFilters,
  incompleteCostNote,
  languageSummary,
  methodLabel,
  responseCostNote,
  scopeApiFilters,
  discoveryScopeFromParams,
  rememberLanguageChange,
  clearRememberedLanguages,
  taskLabel,
  withoutCostNote,
} from "../components/platform/platformUtils";
import type {
  Evaluation,
  EvaluationMethod,
  EvaluationMethodFilter,
  LeaderboardEntry,
  PlatformLeaderboard,
} from "../types/platform";

type SortKey = "rank" | "name" | "score" | "cost" | "count";
type SortOrder = "asc" | "desc";
const UUID_IDENTIFIER = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function validSort(value: string | null): SortKey {
  return value === "name" ||
    value === "score" ||
    value === "cost" ||
    value === "count"
    ? value
    : "rank";
}

function compareRows(
  a: LeaderboardEntry,
  b: LeaderboardEntry,
  key: SortKey,
  order: SortOrder,
): number {
  // An unmeasured cost stays last in either order; it is never treated as zero.
  if (key === "cost" && (a.avg_cost_usd === null || b.avg_cost_usd === null)) {
    if (a.avg_cost_usd === b.avg_cost_usd) return a.rank - b.rank;
    return a.avg_cost_usd === null ? 1 : -1;
  }
  if (key === "count" && (a.sample_count === null || b.sample_count === null)) {
    if (a.sample_count === b.sample_count) return a.rank - b.rank;
    return a.sample_count === null ? 1 : -1;
  }
  const difference =
    key === "name"
      ? a.name.localeCompare(b.name)
      : key === "score"
        ? a.score - b.score
        : key === "cost"
          ? (a.avg_cost_usd ?? 0) - (b.avg_cost_usd ?? 0)
          : key === "count"
            ? (a.sample_count ?? 0) - (b.sample_count ?? 0)
            : a.rank - b.rank;
  return (order === "asc" ? difference : -difference) || a.rank - b.rank;
}

function downloadResults(
  evaluation: Evaluation,
  leaderboard: PlatformLeaderboard,
  rows: LeaderboardEntry[],
) {
  const fields = [
    "evaluation_id",
    "evaluation",
    "task",
    "input_language",
    "output_language",
    "context_tags",
    "method",
    "rank",
    "model_id", "configuration_id", "harness", "package_hash", "avg_latency_ms", "avg_tokens",
    "model",
    "skill",
    "metric",
    "score",
    "sample_count",
    "average_cost_usd_per_response",
    "measured_responses",
    "cost_basis",
    "candidate_cost_complete",
    "cost_note",
    "dataset_version",
    "ai_run_id",
    "judge_model_ids",
    "rubric_version",
    "evaluation_result_status",
    "evaluation_date_kind",
    "results_updated_at",
  ];
  const records = rows.map((row) => [
    evaluation.id,
    evaluation.name,
    evaluation.task,
    evaluation.input_language,
    evaluation.output_language,
    evaluation.tags.join("; "),
    leaderboard.method,
    row.rank,
    row.model_id, row.configuration_id, row.harness, row.package_hash, row.avg_latency_ms, row.avg_tokens,
    row.name,
    row.skill_name,
    leaderboard.metric_label,
    row.score,
    row.sample_count,
    row.avg_cost_usd,
    row.cost_sample_count,
    leaderboard.method === "script" ? null : responseCostNote,
    leaderboard.candidate_cost_complete?.toString(),
    leaderboard.cost_note,
    leaderboard.dataset_version,
    leaderboard.run_id,
    leaderboard.judge_model_ids?.join("; "),
    leaderboard.rubric_version,
    leaderboard.result_summary?.status,
    leaderboard.result_summary?.date_kind,
    leaderboard.result_summary?.evaluated_at,
  ]);
  const csv = [fields, ...records]
    .map((row) => row.map(csvCell).join(","))
    .join("\r\n");
  const url = URL.createObjectURL(
    new Blob(["\ufeff", csv], { type: "text/csv;charset=utf-8" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = `${
    evaluation.name
      .replace(/[^a-z0-9-]+/gi, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 70) || "evaluation"
  }-${leaderboard.method}-leaderboard.csv`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function ResultsTable({
  evaluation,
  leaderboard,
  rows,
  sort,
  order,
  onSort,
}: {
  evaluation: Evaluation;
  leaderboard: PlatformLeaderboard;
  rows: LeaderboardEntry[];
  sort: SortKey;
  order: SortOrder;
  onSort: (key: SortKey) => void;
}) {
  const costUnavailable =
    leaderboard.method === "ai" &&
    (leaderboard.candidate_cost_complete === false || Boolean(leaderboard.cost_note));
  const costNote = costUnavailable ? leaderboard.cost_note || incompleteCostNote : null;
  const quality =
    evaluation.top_performing?.method === leaderboard.method
      ? evaluation.top_performing
      : null;
  const value =
    !costUnavailable && evaluation.best_value?.method === leaderboard.method
      ? evaluation.best_value
      : null;
  const direction = leaderboard.higher_is_better
    ? "Higher is better"
    : "Lower is better";
  const sampleLabel =
    leaderboard.method === "script" ? "Scored cases" : "Votes";

  function heading(key: SortKey, title: string, note?: string, right = false) {
    const active = sort === key;
    const Icon = active && order === "asc" ? ChevronUp : ChevronDown;
    return (
      <th
        scope="col"
        className={`px-4 py-3 font-medium ${right ? "text-right" : "text-left"}`}
        aria-sort={
          active ? (order === "asc" ? "ascending" : "descending") : "none"
        }
      >
        <button
          type="button"
          className={`inline-flex items-center gap-1 rounded text-neutral-700 hover:text-primary-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-neutral-300 dark:hover:text-primary-300 ${right ? "justify-end" : ""}`}
          onClick={() => onSort(key)}
        >
          {title}
          <Icon
            size={13}
            className={
              active
                ? "text-primary-600 dark:text-primary-400"
                : "text-neutral-400"
            }
            aria-hidden="true"
          />
        </button>
        {note && (
          <span className="mt-1 block text-[11px] font-normal text-neutral-500 dark:text-neutral-400">
            {note}
          </span>
        )}
      </th>
    );
  }

  return (
    <section
      className={`${s.card} overflow-hidden`}
      aria-label={`${evaluation.name} leaderboard`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-5 py-4 dark:border-neutral-700">
        <div>
          <h2 className="font-semibold">{evaluation.name}</h2>
          <p className="mt-1 text-xs text-neutral-500 dark:text-neutral-400">
            {languageSummary(evaluation)} · {methodLabel(leaderboard.method)}
          </p>
          <EvaluationResultStatus
            summary={leaderboard.result_summary}
            method={leaderboard.method}
            canViewResults={evaluation.can_view_results}
            className="mt-3"
          />
        </div>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          {rows.length} of {leaderboard.rows.length} ranked models
        </span>
      </div>
      {leaderboard.method !== "script" && (
        <p className="border-b border-neutral-200 px-5 py-3 text-xs leading-relaxed text-neutral-600 dark:border-neutral-700 dark:text-neutral-400">
          {costNote || responseCostNote}
        </p>
      )}
      <div
        className="overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label="Rankings table; scroll horizontally on small screens"
      >
        <table className="w-full min-w-[730px] text-sm">
          <caption className="sr-only">
            {evaluation.name}, {methodLabel(leaderboard.method)}.{" "}
            {leaderboard.metric_label}: {direction.toLowerCase()}. Each ranking
            is for this evaluation only. Sorting the table does not change the
            score rank.
          </caption>
          <thead className="border-b border-neutral-200 bg-neutral-50 text-xs dark:border-neutral-700 dark:bg-neutral-800/70">
            <tr>
              {heading("rank", "#")}
              {heading("name", "Model + skill")}
              {heading("score", leaderboard.metric_label, direction, true)}
              {heading("count", sampleLabel, undefined, true)}
              {heading(
                "cost",
                "Average cost",
                leaderboard.method === "script" ? "USD / response" : "USD / recorded response",
                true,
              )}
              <th
                scope="col"
                className="px-4 py-3 text-right font-medium text-neutral-700 dark:text-neutral-300"
              >
                Setup
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {rows.map((row) => {
              const setupSource = platformDownloadUrl(row.setup_url);
              return (
                <tr
                  key={`${row.configuration_id ?? row.model_id}-${row.submission_id ?? "model"}`}
                  className="hover:bg-primary-50/40 dark:hover:bg-primary-950/30"
                >
                  <td className="px-4 py-5 align-top font-mono tabular-nums text-neutral-500 dark:text-neutral-400">
                    {row.rank}
                  </td>
                  <td className="max-w-sm px-4 py-5 align-top">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="break-words font-semibold">
                        {row.name}
                      </span>
                      {quality &&
                        (row.configuration_id ?? row.model_id) === (quality.configuration_id ?? quality.model_id) &&
                        (quality.submission_id ?? null) ===
                          row.submission_id && (
                          <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-medium text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
                            Top performing
                          </span>
                        )}
                      {value &&
                        (row.configuration_id ?? row.model_id) === (value.configuration_id ?? value.model_id) &&
                        (value.submission_id ?? null) === row.submission_id && (
                          <span className="rounded-full bg-saffron-50 px-2 py-0.5 text-[10px] font-medium text-saffron-700 dark:bg-saffron-950 dark:text-saffron-300">
                            Best value
                          </span>
                        )}
                    </div>
                    {row.harness && <div className="text-xs">{row.harness} · {row.package_hash?.slice(0,12) ?? "Baseline"}</div>}
                    {row.skill_name ? (
                      <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                        with {row.skill_name}
                      </p>
                    ) : row.skill_download_available ? (
                      <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                        with an imported skill
                      </p>
                    ) : null}
                    {row.model_id !== row.name && !UUID_IDENTIFIER.test(row.model_id) && (
                      <p className="mt-1 break-all font-mono text-[10px] text-neutral-400 dark:text-neutral-500">
                        {row.model_id}
                      </p>
                    )}
                  </td>
                  <td className="px-4 py-5 text-right align-top font-mono font-semibold tabular-nums">
                    {formatScore(row.score, leaderboard.metric_label)}
                  </td>
                  <td className="px-4 py-5 text-right align-top font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                    {row.sample_count === null ? (
                      <span aria-label="Test case count not recorded">—</span>
                    ) : (
                      row.sample_count.toLocaleString()
                    )}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-5 text-right align-top tabular-nums ${row.avg_cost_usd === null ? "text-xs text-neutral-500 dark:text-neutral-400" : "font-mono text-neutral-700 dark:text-neutral-300"}`}
                  >
                    {costUnavailable ? "Unavailable" : formatCost(row.avg_cost_usd)}
                    {row.avg_latency_ms != null && <div className="text-xs">{Math.round(row.avg_latency_ms)} ms avg</div>}
                    {row.avg_tokens != null && <div className="text-xs">{Math.round(row.avg_tokens)} tokens avg</div>}
                    {!costUnavailable && row.avg_cost_usd !== null &&
                      row.cost_sample_count !== undefined && (
                        <span className="mt-1 block font-sans text-[10px] text-neutral-500 dark:text-neutral-400">
                          {row.cost_sample_count.toLocaleString()} measured
                          responses
                        </span>
                      )}
                  </td>
                  <td className="px-4 py-4 text-right align-top">
                    <div className="flex flex-col items-end gap-1">
                      <EvaluationDownload
                        evaluationId={evaluation.id}
                        record={row}
                        label={
                          row.skill_name || row.skill_download_available
                            ? "Skill"
                            : "Download"
                        }
                        className="whitespace-nowrap !px-2.5 !py-1.5 !text-xs"
                      />
                      {row.submission_id && evaluation.benchmark_id && (
                        <Link
                          className={`${s.textButton} whitespace-nowrap !px-1 !py-1 !text-xs`}
                          to={submissionDetailPath(
                            evaluation.benchmark_id,
                            row.submission_id,
                          )}
                        >
                          Details
                          <ExternalLink size={12} aria-hidden="true" />
                        </Link>
                      )}
                      {setupSource && (
                        <a
                          className={`${s.textButton} whitespace-nowrap !px-1 !py-1 !text-xs`}
                          href={setupSource}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Source
                          <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      )}
                      {!row.download_url &&
                        !row.skill_download_available &&
                        !setupSource &&
                        !(row.submission_id && evaluation.benchmark_id) && (
                          <span
                            className="text-neutral-400"
                            aria-label="No downloadable setup"
                          >
                            —
                          </span>
                        )}
                    </div>
                  </td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr>
                <td
                  colSpan={6}
                  className="px-5 py-10 text-center text-neutral-500 dark:text-neutral-400"
                >
                  No models or skills match your search.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-neutral-50/60 px-5 py-3 dark:border-neutral-700 dark:bg-neutral-800/30">
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          Score rank stays the same when you sort by another column.
        </p>
        <button
          type="button"
          className={`${s.textButton} !px-2 !py-1.5 !text-xs`}
          onClick={() => downloadResults(evaluation, leaderboard, rows)}
          disabled={!rows.length}
        >
          <Download size={14} aria-hidden="true" />
          Download CSV
        </button>
      </div>
    </section>
  );
}

export default function PlatformLeaderboards() {
  const [params, setParams] = useSearchParams();
  const scope = discoveryScopeFromParams(params);
  const task = params.get("task") ?? "";
  const evaluationParam = params.get("evaluation");
  const requestedId = evaluationParam && evaluationParam !== "all" ? evaluationParam : null;
  const methodParam = params.get("method");
  const requestedMethod: EvaluationMethod | undefined =
    methodParam === "human" || methodParam === "ai" || methodParam === "script"
      ? methodParam
      : undefined;
  const requestedEvaluation = usePlatformEvaluation(
    requestedId,
    requestedMethod,
  );
  const options = usePlatformOptions();
  // The evaluation selector stays independent of method: switching methods
  // must never quietly switch to a different test set.
  const evaluations = usePlatformEvaluations({
    ...scopeApiFilters(scope),
    task: task || undefined,
  });
  const baseItems = evaluations.data?.items ?? [];
  const requested =
    requestedEvaluation.data &&
    evaluationMatchesScope(requestedEvaluation.data, scope, task)
      ? requestedEvaluation.data
      : undefined;
  const items = (
    requested && !baseItems.some((item) => item.id === requested.id)
      ? [requested, ...baseItems]
      : [...baseItems]
  ).sort(compareEvaluationResults);
  const selected = requestedId
    ? (requested ?? items.find((item) => item.id === requestedId))
    : undefined;
  const method: EvaluationMethodFilter = params.has("method")
    ? requestedMethod ?? "all"
    : requestedId ? selected?.methods[0] ?? "all" : "all";
  const methodAvailable = method !== "all" && (selected?.methods.includes(method) ?? false);
  const runId = requestedId && method === "ai" ? params.get("run_id") : null;
  const tab = params.get("tab") === "questions" ? "questions" : params.get("tab") === "methodology" ? "methodology" : "leaderboard";
  // Previously shared question/methodology links now open their card in the catalog.
  const inlineEvidenceLink = Boolean(requestedId && tab !== "leaderboard" && !runId);
  const evidenceMethod = method === "all" ? selected?.result_summary?.method ?? selected?.methods[0] ?? "human" : method;
  const leaderboard = usePlatformLeaderboard(
    selected?.id ?? null,
    method === "all" ? "human" : method,
    methodAvailable && Boolean(selected?.can_view_results),
    runId,
  );
  const sort = validSort(params.get("sort"));
  const order: SortOrder = params.get("order") === "desc" ? "desc" : "asc";
  const search = params.get("search") ?? "";
  const rows = useMemo(() => {
    const terms = search
      .trim()
      .toLocaleLowerCase()
      .split(/\s+/)
      .filter(Boolean);
    return (leaderboard.data?.rows ?? [])
      .map((row) =>
        leaderboard.data?.method === "ai" &&
        (leaderboard.data.candidate_cost_complete === false || Boolean(leaderboard.data.cost_note))
          ? { ...row, avg_cost_usd: null }
          : row,
      )
      .filter((row) =>
        terms.every((term) =>
          `${row.name} ${row.model_id} ${row.skill_name ?? ""}`
            .toLocaleLowerCase()
            .includes(term),
        ),
      )
      .slice()
      .sort((a, b) => compareRows(a, b, sort, order));
  }, [leaderboard.data, search, sort, order]);

  function updateParams(
    changes: Record<string, string | null>,
    resetSort = false,
  ) {
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        for (const [key, value] of Object.entries(changes)) {
          if (value) next.set(key, value);
          else next.delete(key);
        }
        if (resetSort) {
          next.delete("sort");
          next.delete("order");
          next.delete("search");
        }
        return next;
      },
      { replace: true },
    );
  }

  function changeSort(key: SortKey) {
    const defaultOrder =
      key === "count" || (key === "score" && leaderboard.data?.higher_is_better)
        ? "desc"
        : "asc";
    updateParams({
      sort: key,
      order: sort === key ? (order === "asc" ? "desc" : "asc") : defaultOrder,
    });
  }

  return (
    <PlatformPage>
      <PageHeading
        title="Leaderboards"
        description="Models and skills, ranked for your task."
        action={
          <Link
            className={s.secondaryButton}
            to={
              selected
                ? evaluationLink("/evaluate", selected.id, method === "all" ? {} : { method })
                : "/evaluate"
            }
          >
            <Users size={17} aria-hidden="true" />
            Evaluate AI
          </Link>
        }
      />
      <ScopeFilters
        value={scope}
        options={options.data}
        leadingFilter={
          <div>
            <label htmlFor="leaderboard-task" className={s.label}>
              Task
            </label>
            <select
              id="leaderboard-task"
              className={s.input}
              value={task}
              onChange={(event) =>
                updateParams(
                  { task: event.target.value, evaluation: null, run_id: null, tab: null, card: null, card_method: null, card_tab: null, card_expanded: null },
                  true,
                )
              }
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
          for (const key of ["evaluation", "sort", "order", "search", "run_id", "tab", "card", "card_method", "card_tab", "card_expanded"])
            updated.delete(key);
          setParams(updated, { replace: true });
        }}
      />
      {hasScopeFilters(scope) && (
        <button
          type="button"
          className={`${s.textButton} mb-4 !py-1.5`}
          onClick={() => {
            clearRememberedLanguages();
            const updated = applyScopeToParams(params, { input_language: "", output_language: "", tags: [] });
            for (const key of ["evaluation", "sort", "order", "search", "run_id", "tab", "card", "card_method", "card_tab", "card_expanded"])
              updated.delete(key);
            setParams(updated, { replace: true });
          }}
        >
          Clear language and context filters
        </button>
      )}
      {requestedId && !inlineEvidenceLink && (
        <button
          type="button"
          className={`${s.textButton} mb-4 !px-0`}
          onClick={() => updateParams({ evaluation: null, run_id: null, method, tab: null }, true)}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          All evaluations
        </button>
      )}
      <MethodTabs
        includeAll
        value={method}
        onChange={(next) =>
          updateParams(
            { method: next, run_id: next === method ? runId : null },
            true,
          )
        }
      />
      {!inlineEvidenceLink && selected?.can_view_results && (method === "all" || methodAvailable) && <div className="mb-5">
        <h2 className="mb-3 text-xl font-semibold">{selected.name}</h2>
        <div className="flex flex-wrap gap-2 border-b border-neutral-200 pb-2 dark:border-neutral-700" role="group" aria-label="Evaluation details">
          {(["leaderboard","questions","methodology"] as const).map(choice => <button key={choice} type="button" aria-pressed={tab===choice} className={tab===choice ? s.primaryButton : s.textButton} onClick={()=>updateParams({tab:choice==="leaderboard"?null:choice},true)}>{choice==="leaderboard"?"Leaderboard":choice==="questions"?`${caseLabel(selected)}${(leaderboard.data?.result_summary?.case_count ?? selected.result_summary?.case_count ?? selected.dataset_case_count) != null ? ` (${leaderboard.data?.result_summary?.case_count ?? selected.result_summary?.case_count ?? selected.dataset_case_count})` : ""}`:"Methodology"}</button>)}
        </div>
      </div>}
      <QueryState
        loading={
          evaluations.isLoading ||
          Boolean(requestedId && !selected && requestedEvaluation.isLoading)
        }
        error={
          evaluations.error ||
          options.error ||
          (requestedId && !selected ? requestedEvaluation.error : null)
        }
        onRetry={() => {
          void evaluations.refetch();
          void options.refetch();
          if (requestedId) void requestedEvaluation.refetch();
        }}
      >
        {!requestedId || (inlineEvidenceLink && selected?.can_view_results && (method === "all" || methodAvailable)) ? (
          <>
            <AllEvaluationsOverview evaluations={items} scope={scope} task={task} method={method} />
            {evaluations.hasNextPage && (
              <button
                type="button"
                className={`${s.secondaryButton} mt-4`}
                disabled={evaluations.isFetchingNextPage}
                onClick={() => { void evaluations.fetchNextPage(); }}
              >
                {evaluations.isFetchingNextPage ? "Loading more…" : "Load more evaluations"}
              </button>
            )}
          </>
        ) : !selected ? (
          <EmptyState
            title={
              requestedId
                ? "This evaluation is not available with these filters"
                : "No evaluations match this selection"
            }
            description={
              requestedId
                ? "It may be private, or use different languages and context. Choose another evaluation or clear the filters."
                : "Published evaluations will appear here as contributors add tasks and results."
            }
            action={
              <>
                <button
                  type="button"
                  className={s.secondaryButton}
                  onClick={() => { clearRememberedLanguages(); setParams({}, { replace: true }); }}
                >
                  Clear filters
                </button>
                <Link
                  className={s.primaryButton}
                  to={createEvaluationLink(scope, task)}
                >
                  <Plus size={17} aria-hidden="true" />
                  Create an evaluation
                </Link>
              </>
            }
          />
        ) : !selected.can_view_results ? (
          <EmptyState
            title="These results are shared with the team"
            description="Sign in with a team account to view this evaluation’s leaderboard."
            icon={<Users size={23} aria-hidden="true" />}
            action={
              <Link className={s.secondaryButton} to="/login">
                Sign in
              </Link>
            }
          />
        ) : tab !== "leaderboard" && (method === "all" || methodAvailable) ? (
          <EvaluationEvidence key={`${selected.id}:${evidenceMethod}:${runId ?? ""}`} evaluation={selected} method={evidenceMethod} runId={runId} tab={tab} />
        ) : method === "all" ? (
          <EvaluationMethodsOverview evaluation={selected} />
        ) : !methodAvailable ? (
          <EmptyState
            title={`No ${methodLabel(method).toLowerCase()} for this evaluation`}
            description="Methods use separate results. Choose a method that this evaluation uses, or create a new evaluation."
            icon={<BarChart3 size={23} aria-hidden="true" />}
            action={
              <>
                {selected.methods.map((available) => (
                  <button
                    type="button"
                    key={available}
                    className={s.secondaryButton}
                    onClick={() =>
                      updateParams({ method: available, run_id: null }, true)
                    }
                  >
                    {methodLabel(available)}
                  </button>
                ))}
                {selected.can_manage && (
                  <Link
                    className={s.textButton}
                    to={evaluationLink("/studio", selected.id, {
                      action: "manage",
                    })}
                  >
                    Manage evaluation
                  </Link>
                )}
              </>
            }
          />
        ) : (
          <QueryState
            loading={leaderboard.isLoading}
            error={leaderboard.error}
            onRetry={() => {
              void leaderboard.refetch();
            }}
          >
            {leaderboard.data && leaderboard.data.rows.length ? (
              <>
                <div className="mb-4 flex flex-wrap items-center gap-3">
                  <div className="relative min-w-52 flex-1">
                    <Search
                      size={17}
                      className="pointer-events-none absolute left-3 top-3.5 text-neutral-500"
                      aria-hidden="true"
                    />
                    <input
                      className={`${s.input} pl-9 !text-sm`}
                      type="search"
                      aria-label="Search models and skills"
                      placeholder="Search models and skills"
                      value={search}
                      onChange={(event) =>
                        updateParams({ search: event.target.value })
                      }
                    />
                  </div>
                  {selected.tags.map((tag) => (
                    <span className={s.pill} key={tag}>
                      {tag}
                    </span>
                  ))}
                </div>
                <ResultsTable
                  evaluation={
                    runId
                      ? { ...selected, top_performing: null, best_value: null }
                      : selected
                  }
                  leaderboard={leaderboard.data}
                  rows={rows}
                  sort={sort}
                  order={order}
                  onSort={changeSort}
                />
                {method === "ai" && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <div>
                      <p>
                        {runId
                          ? "Results from the selected AI judging run."
                          : "Results from the latest available AI judging run."}
                      </p>
                      {leaderboard.data.run_status === "budget_exhausted" && (
                        <p className="mt-1 font-medium text-saffron-700 dark:text-saffron-300">
                          Budget limit reached · partial results
                        </p>
                      )}
                      {leaderboard.data.completed_pairs !== undefined &&
                        leaderboard.data.completed_pairs !== null &&
                        leaderboard.data.total_pairs !== undefined &&
                        leaderboard.data.total_pairs !== null && (
                          <p className="mt-1">
                            {leaderboard.data.completed_pairs.toLocaleString()}{" "}
                            of {leaderboard.data.total_pairs.toLocaleString()}{" "}
                            comparisons completed
                          </p>
                        )}
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {runId && (
                        <button
                          type="button"
                          className={`${s.textButton} !px-2 !py-1 !text-xs`}
                          onClick={() => updateParams({ run_id: null }, true)}
                        >
                          Show latest results
                        </button>
                      )}
                      <Link
                        className={`${s.textButton} !px-2 !py-1 !text-xs`}
                        to={evaluationLink("/studio", selected.id, {
                          action: "run",
                          ...(leaderboard.data.run_id
                            ? { run: leaderboard.data.run_id }
                            : {}),
                        })}
                      >
                        View AI judging runs
                      </Link>
                    </div>
                  </div>
                )}
                <details className="mt-5 rounded-lg border border-neutral-200 p-4 text-sm dark:border-neutral-700">
                  <summary className="flex cursor-pointer items-center gap-2 rounded font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                    <Info size={16} aria-hidden="true" />
                    How to read these results
                  </summary>
                  <div className="mt-3 max-w-3xl space-y-3 leading-relaxed text-neutral-600 dark:text-neutral-400">
                    {leaderboard.data.method === "ai" &&
                      leaderboard.data.run_id && (
                        <div className="mt-3 rounded-lg bg-neutral-100/70 p-4 text-xs dark:bg-neutral-800/60">
                          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                            <div>
                              <dt className="font-medium text-neutral-700 dark:text-neutral-300">
                                AI judges
                              </dt>
                              <dd className="mt-1 break-words text-neutral-500 dark:text-neutral-400">
                                {leaderboard.data.judge_model_ids?.join(", ") ||
                                  "Not recorded"}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-medium text-neutral-700 dark:text-neutral-300">
                                Dataset version
                              </dt>
                              <dd className="mt-1 text-neutral-500 dark:text-neutral-400">
                                {leaderboard.data.dataset_version ??
                                  "Not recorded"}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-medium text-neutral-700 dark:text-neutral-300">
                                Run
                              </dt>
                              <dd className="mt-1 break-all font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                                {leaderboard.data.run_id}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-medium text-neutral-700 dark:text-neutral-300">
                                Rubric version
                              </dt>
                              <dd className="mt-1 break-all font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                                {leaderboard.data.rubric_version ||
                                  "Not recorded"}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      )}
                    <p>{withoutCostNote(leaderboard.data.description, leaderboard.data.cost_note)}</p>
                    <p>
                      {leaderboard.data.method === "script"
                        ? "Scores use the stated scorer on this evaluation’s test material. Lower or higher is better as marked in the table."
                        : "Elo rating summarizes pairwise votes. Higher is better. It is a relative rating, not a percentage or an accuracy score."}{" "}
                      Results from different evaluations or voting methods are
                      kept separate.
                    </p>
                    <p>
                      “Unavailable” means billing is not confirmed complete.
                      “Not measured” means no comparable cost evidence is
                      available. Neither means a model is free.
                    </p>
                    {selected.recommendation_note &&
                      leaderboard.data.method !== "script" && (
                        <p>{withoutCostNote(selected.recommendation_note, selected.cost_note)}</p>
                      )}
                    <Link
                      className="inline-flex items-center gap-1.5 rounded text-primary-700 underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 dark:text-primary-300"
                      to={evaluationLink("/studio", selected.id, {
                        action: "contribute",
                      })}
                    >
                      <FilePlus2 size={15} aria-hidden="true" />
                      Contribute a test case
                    </Link>
                  </div>
                </details>
              </>
            ) : (
              <>
                <EvaluationResultStatus
                  summary={leaderboard.data?.result_summary}
                  method={method}
                  canViewResults={selected.can_view_results}
                  className="mb-4"
                />
                <EmptyState
                  title="No ranked results yet"
                  description={`This evaluation has not published ${methodLabel(method).toLowerCase()} results. The leaderboard will appear after votes or scored submissions are recorded.`}
                  icon={<BarChart3 size={23} aria-hidden="true" />}
                  action={
                    <Link
                      className={s.primaryButton}
                      to={evaluationLink("/evaluate", selected.id, { method })}
                    >
                      Open evaluation
                    </Link>
                  }
                />
              </>
            )}
          </QueryState>
        )}
      </QueryState>
    </PlatformPage>
  );
}
