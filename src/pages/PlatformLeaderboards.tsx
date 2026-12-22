import { tagLabel } from "../components/platform/termNames";
import { useMemo, useState } from "react";
import { Link, useLocation, useNavigationType, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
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
  ResultsFilters,
} from "../components/platform/PlatformUI";
import { EvaluationDownload } from "../components/platform/EvaluationDownload";
import { EvaluationResultStatus } from "../components/platform/EvaluationResultStatus";
import { DetailTabs } from "../components/platform/EvaluationCardTabs";
import { caseLabel } from "../components/platform/platformUtils";
import { WithModelLogo } from "../components/platform/ModelName";
import { isGemba } from "../components/platform/rankings";
import { boardOf, boardScale } from "../components/platform/taskRanking";
import { RankingChart } from "../components/platform/RankingChart";
import EvaluationEvidence from "../components/platform/EvaluationEvidence";
import {
  AllEvaluationsOverview,
  EvaluationMethodsOverview,
} from "../components/platform/LeaderboardOverview";
import { platformStyles as s } from "../components/platform/platformStyles";
import {
  applyScopeToParams,
  csvCell,
  evaluationLink,
  evaluationMatchesScope,
  formatCost,
  formatScore,
  hasScopeFilters,
  scopeFromParams,
  incompleteCostNote,
  languageSummary,
  methodLabel,
  responseCostNote,
  discoveryScopeFromParams,
  rememberLanguageChange,
  clearRememberedLanguages,
  taskChoices,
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
import { scriptLang } from "../lib/script";
import OpenTests from "../components/platform/OpenTests";
import { TestActions } from "../components/platform/TestActions";
import YourEvaluations from "../components/platform/YourEvaluations";
import { NextStep, StepCount, StepLine } from "../components/Steps";

/** Everything in the URL that stops making sense when a filter changes. */
const SELECTION_PARAMS = [
  "evaluation", "sort", "order", "search", "run_id", "tab",
  "card", "card_method", "card_tab", "card_expanded", "page", "others_page",
];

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
    // The export is data: its notes stay in English, like its column names.
    leaderboard.method === "script" ? null : responseCostNote({ lng: "en" }),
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
  const { t, i18n } = useTranslation();
  const costUnavailable =
    leaderboard.method === "ai" &&
    (leaderboard.candidate_cost_complete === false || Boolean(leaderboard.cost_note));
  const costNote = costUnavailable ? leaderboard.cost_note || incompleteCostNote() : null;
  const quality =
    evaluation.top_performing?.method === leaderboard.method
      ? evaluation.top_performing
      : null;
  const value =
    !costUnavailable && evaluation.best_value?.method === leaderboard.method
      ? evaluation.best_value
      : null;
  const direction = leaderboard.higher_is_better
    ? t("platform.ranking.higherIsBetter")
    : t("platform.ranking.lowerIsBetter");
  const sampleLabel =
    leaderboard.method === "script" ? t("platform.ranking.scoredExamples") : t("platform.ranking.comparisons");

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

  // The number at an AI's bar, where that is not the score itself.
  const board = boardOf(leaderboard, evaluation);
  const scale = boardScale(board);
  const meanings = new Map(board.rows.map((row) => [`${row.rank} ${row.name}`, scale.meaning(row.score)]));

  // A program that asks an AI for the grades is not graded by rules.
  const grading = leaderboard.method === "script" && isGemba(leaderboard.metric_label) ? t("site.find.card.judgedAi") : methodLabel(leaderboard.method);
  return (
    <section
      className={`${s.card} overflow-hidden`}
      aria-label={t("platform.leaderboards.tableLabel", { name: evaluation.name })}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 px-5 py-4 dark:border-neutral-700">
        <div>
          <p className="text-sm text-neutral-600 dark:text-neutral-300">
            {(evaluation.input_language || evaluation.output_language) && `${languageSummary(evaluation)} · `}{grading}
          </p>
          <EvaluationResultStatus task={evaluation.task}
            inlineEvidence
            summary={leaderboard.result_summary}
            method={leaderboard.method}
            canViewResults={evaluation.can_view_results}
            className="mt-3"
          />
        </div>
        <span className="text-xs text-neutral-500 dark:text-neutral-400">
          {t("platform.leaderboards.rankedModels", { shown: rows.length, total: leaderboard.rows.length })}
        </span>
      </div>
      {leaderboard.method !== "script" && (
        <p className="border-b border-neutral-200 px-5 py-3 text-xs leading-relaxed text-neutral-600 dark:border-neutral-700 dark:text-neutral-400">
          {costNote || responseCostNote()}
        </p>
      )}
      <div
        className="overflow-x-auto"
        tabIndex={0}
        role="region"
        aria-label={t("platform.leaderboards.tableRegion")}
      >
        <table className="w-full min-w-[730px] text-sm max-sm:table-fixed max-sm:[&_th]:px-2 max-sm:[&_td]:p-2.5 max-sm:[&_td]:[overflow-wrap:anywhere]">
          <caption className="sr-only">
            {t("platform.leaderboards.caption", {
              context: leaderboard.higher_is_better ? "higher" : "lower",
              name: evaluation.name,
              method: grading,
              metric: leaderboard.metric_label,
            })}
          </caption>
          <colgroup className="sm:hidden">
            <col className="w-10" />
            <col className="w-[clamp(8rem,calc(100vw-12rem),14rem)]" />
            <col className="w-28" />
            <col /><col /><col />
          </colgroup>
          <thead className="border-b border-neutral-200 bg-neutral-50 text-xs dark:border-neutral-700 dark:bg-neutral-800/70">
            <tr>
              {heading("rank", "#")}
              {heading("name", t("platform.ranking.modelAndSkill"))}
              {heading("score", leaderboard.metric_label, direction, true)}
              {heading("count", sampleLabel, undefined, true)}
              {heading(
                "cost",
                t("platform.cost.average"),
                leaderboard.method === "script" ? t("platform.cost.usdPerResponse") : t("platform.cost.usdPerRecordedResponse"),
                true,
              )}
              <th
                scope="col"
                className="px-4 py-3 text-right font-medium text-neutral-700 dark:text-neutral-300"
              >
                {t("platform.shared.setup")}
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
                    <WithModelLogo name={row.name} modelId={row.model_id} method={leaderboard.method}>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="break-words font-semibold">
                          {row.name}
                        </span>
                        {quality &&
                          (row.configuration_id ?? row.model_id) === (quality.configuration_id ?? quality.model_id) &&
                          (quality.submission_id ?? null) ===
                            row.submission_id && (
                            <span className="rounded-full bg-primary-50 px-2 py-0.5 text-[10px] font-medium text-primary-700 dark:bg-primary-900/40 dark:text-primary-300">
                              {t("platform.ranking.topPerforming")}
                            </span>
                          )}
                        {value &&
                          (row.configuration_id ?? row.model_id) === (value.configuration_id ?? value.model_id) &&
                          (value.submission_id ?? null) === row.submission_id && (
                            <span className="rounded-full bg-saffron-50 px-2 py-0.5 text-[10px] font-medium text-saffron-700 dark:bg-saffron-950 dark:text-saffron-300">
                              {t("platform.ranking.bestValue")}
                            </span>
                          )}
                      </div>
                      {row.harness && <div className="text-xs">{row.harness} · {row.package_hash?.slice(0,12) ?? t("platform.ranking.baseline")}</div>}
                      {row.skill_name ? (
                        <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                          {t("platform.ranking.withSkill", { skill: row.skill_name })}
                        </p>
                      ) : row.skill_download_available ? (
                        <p className="mt-1.5 text-xs text-neutral-500 dark:text-neutral-400">
                          {t("platform.ranking.importedSkill")}
                        </p>
                      ) : null}
                      {row.model_id !== row.name && !UUID_IDENTIFIER.test(row.model_id) && (
                        <p className="mt-1 break-all font-mono text-[11px] text-neutral-600 dark:text-neutral-400">
                          {row.model_id}
                        </p>
                      )}
                      {/* On phones these columns start off the screen. */}
                      <p aria-hidden="true" className="mt-1.5 text-xs text-neutral-600 sm:hidden dark:text-neutral-400">
                        {[
                          row.sample_count === null ? "" : t(leaderboard.method === "script" ? "site.find.card.items" : "platform.status.comparisons", { count: row.sample_count }),
                          costUnavailable || row.avg_cost_usd === null ? "" : t("site.find.card.cost", { cost: formatCost(row.avg_cost_usd) }),
                        ].filter(Boolean).join(" · ")}
                      </p>
                      {(row.skill_name || row.skill_download_available) && (
                        <EvaluationDownload evaluationId={evaluation.id} record={row} label={t("platform.shared.skill")}
                          className="mt-2 whitespace-nowrap !px-2.5 !py-1.5 !text-xs sm:!hidden" />
                      )}
                    </WithModelLogo>
                  </td>
                  <td className="px-4 py-5 text-right align-top font-mono font-semibold tabular-nums">
                    {formatScore(row.score, leaderboard.metric_label)}
                    <span className="mt-1 block font-sans text-xs font-normal text-neutral-600 empty:hidden dark:text-neutral-400">{meanings.get(`${row.rank} ${row.name}`)}</span>
                  </td>
                  <td className="px-4 py-5 text-right align-top font-mono tabular-nums text-neutral-600 dark:text-neutral-400">
                    {row.sample_count === null ? (
                      <span aria-label={t("platform.leaderboards.itemCountMissing")}>—</span>
                    ) : (
                      row.sample_count.toLocaleString(i18n.language)
                    )}
                  </td>
                  <td
                    className={`whitespace-nowrap px-4 py-5 text-right align-top tabular-nums ${row.avg_cost_usd === null ? "text-xs text-neutral-500 dark:text-neutral-400" : "font-mono text-neutral-700 dark:text-neutral-300"}`}
                  >
                    {costUnavailable ? t("platform.cost.unavailable") : formatCost(row.avg_cost_usd)}
                    {row.avg_latency_ms != null && <div className="text-xs">{t("platform.cost.latency", { ms: Math.round(row.avg_latency_ms) })}</div>}
                    {row.avg_tokens != null && <div className="text-xs">{t("platform.cost.tokens", { tokens: Math.round(row.avg_tokens) })}</div>}
                    {!costUnavailable && row.avg_cost_usd !== null &&
                      row.cost_sample_count !== undefined && (
                        <span className="mt-1 block font-sans text-[10px] text-neutral-500 dark:text-neutral-400">
                          {t("platform.cost.measuredResponses", { count: row.cost_sample_count })}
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
                            ? t("platform.shared.skill")
                            : t("platform.shared.download")
                        }
                        className={`${row.skill_name || row.skill_download_available ? "max-sm:!hidden " : ""}whitespace-nowrap !px-2.5 !py-1.5 !text-xs`}
                      />
                      {row.submission_id && evaluation.benchmark_id && (
                        <Link
                          className={`${s.textButton} whitespace-nowrap !px-1 !py-1 !text-xs`}
                          to={submissionDetailPath(
                            evaluation.benchmark_id,
                            row.submission_id,
                          )}
                        >
                          {t("platform.shared.submissionDetails")}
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
                          {t("platform.shared.source")}
                          <ExternalLink size={12} aria-hidden="true" />
                        </a>
                      )}
                      {!row.download_url &&
                        !row.skill_download_available &&
                        !setupSource &&
                        !(row.submission_id && evaluation.benchmark_id) && (
                          <span
                            className="text-neutral-400"
                            aria-label={t("platform.leaderboards.noSetup")}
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
                  {t("platform.leaderboards.noMatches")}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-neutral-200 bg-neutral-50/60 px-5 py-3 dark:border-neutral-700 dark:bg-neutral-800/30">
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {t("platform.leaderboards.rankNote")}
        </p>
        <button
          type="button"
          className={`${s.textButton} !px-2 !py-1.5 !text-xs`}
          onClick={() => downloadResults(evaluation, leaderboard, rows)}
          disabled={!rows.length}
        >
          <Download size={14} aria-hidden="true" />
          {t("platform.leaderboards.downloadCsv")}
        </button>
      </div>
    </section>
  );
}

/** A link inside the line under the heading. */

export default function PlatformLeaderboards() {
  const { t } = useTranslation();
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
    true,
  );
  const options = usePlatformOptions();
  const selected =
    requestedEvaluation.data &&
    evaluationMatchesScope(requestedEvaluation.data, scope, task)
      ? requestedEvaluation.data
      : undefined;
  const method: EvaluationMethodFilter = params.has("method")
    ? requestedMethod ?? "all"
    : requestedId && !selected?.shared_answers ? selected?.methods[0] ?? "all" : "all";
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
  // The first page of Test AIs folds the list of every test. A link to one
  // card, a kind of work, a type of grading or a language opens the list, and
  // so does the old address /leaderboards. A language remembered from an
  // earlier visit does not. Read again when a link opens this page anew (the
  // menu, for example); the page's own filters replace the address, and its
  // page buttons say so (samePage), so neither moves what the person is reading.
  const location = useLocation();
  const navigationType = useNavigationType();
  const chosen = location.pathname !== "/evaluations" || Boolean(requestedId || requestedMethod || task || search) ||
    ["card", "page", "others_page"].some((key) => params.has(key)) || hasScopeFilters(scopeFromParams(params));
  const [arrival, setArrival] = useState({ key: location.key, chosen, open: chosen });
  const pageButton = navigationType === "PUSH" && location.state?.samePage;
  if (navigationType !== "REPLACE" && location.key !== arrival.key && !pageButton) setArrival({ key: location.key, chosen, open: chosen });
  const firstPage = !requestedId && !arrival.chosen;
  const showList = Boolean(requestedId) || arrival.open;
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
          next.delete("page");
          next.delete("others_page");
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
      {!requestedId && <><StepLine current={2} className="mb-2 max-sm:hidden" /><StepCount current={2} /></>}
      {/* One open test keeps its own button; the first page starts a new one. */}
      <PageHeading
        title={t("site.menu.evaluations")}
        action={requestedId ? (
          <Link
            className={`${s.secondaryButton} max-sm:!px-2 max-[370px]:!text-xs`}
            to={
              selected
                ? evaluationLink("/evaluate", selected.id, method === "all" ? {} : { method })
                : "/evaluate"
            }
          >
            <Users size={17} className="max-[370px]:hidden" aria-hidden="true" />
            {t("platform.shared.evaluateAIs")}
          </Link>
        ) : firstPage ? undefined : (
          <Link className={s.secondaryButton} to="/evaluations/new">
            <Plus size={17} aria-hidden="true" />
            {t("papers.tests.start")}
          </Link>
        )}
      />
      {firstPage && <><TestActions /><YourEvaluations /><OpenTests /></>}
      {!requestedId && (
        <h2 className="mb-3 text-lg font-semibold">
          {firstPage ? (
            <button type="button" aria-expanded={showList} onClick={() => setArrival({ ...arrival, open: !arrival.open })}
              className="flex min-h-11 w-full items-center justify-between gap-3 rounded-lg border border-neutral-200 bg-white px-4 text-left hover:border-primary-400 dark:border-neutral-700 dark:bg-neutral-900">
              {t("papers.tests.finished")}
              <ChevronDown size={18} aria-hidden="true" className={`shrink-0 ${showList ? "rotate-180" : ""}`} />
            </button>
          ) : t("papers.tests.finished")}
        </h2>
      )}
      {/* The filters are for the list; with one test open they would push its
          ranking down. They come back when they are why the test does not show. */}
      {showList && (!requestedId || inlineEvidenceLink || (!selected && !requestedEvaluation.isPending)) &&
      <ResultsFilters method={method === "all" ? undefined : methodLabel(method)} scope={scope} task={task ? taskLabel(task, options.data?.tasks.find(item => item.id === task)?.label) : undefined}>
        <ScopeFilters
          value={scope}
          options={options.data}
          leadingFilter={<>
            <div>
              <label htmlFor="leaderboard-method" className={s.label}>{t("platform.methods.tabsLabel")}</label>
              <select id="leaderboard-method" className={s.input} value={method} onChange={(event) => updateParams({ method: event.target.value, run_id: null }, true)}>
                {(["all", "human", "ai", "script"] as const).map((choice) => <option key={choice} value={choice}>{choice === "all" ? t("platform.methods.all") : methodLabel(choice)}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="leaderboard-task" className={s.label}>
                {t("platform.tasks.label")}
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
          </>}
          onChange={(next) => {
            rememberLanguageChange(scope, next);
            const updated = applyScopeToParams(params, next);
            for (const key of SELECTION_PARAMS)
              updated.delete(key);
            setParams(updated, { replace: true });
          }}
        />
        {(task || method !== "all" || hasScopeFilters(scope)) && (
          <button
            type="button"
            className={`${s.textButton} mb-4 !py-1.5`}
            onClick={() => {
              clearRememberedLanguages();
              const updated = applyScopeToParams(params, { input_language: "", output_language: "", tags: [] });
              updated.delete("task");
              updated.delete("method");
              for (const key of SELECTION_PARAMS)
                updated.delete(key);
              setParams(updated, { replace: true });
            }}
          >
            {task || method !== "all" ? t("platform.filters.clear") : t("platform.filters.clearScope")}
          </button>
        )}
      </ResultsFilters>}
      {requestedId && !inlineEvidenceLink && (
        <button
          type="button"
          className={`${s.textButton} mb-4 !px-0`}
          onClick={() => updateParams({ evaluation: null, run_id: null, method, tab: null }, true)}
        >
          <ArrowLeft size={16} aria-hidden="true" />
          {t("platform.shared.allEvaluations")}
        </button>
      )}
      {requestedId && selected && !inlineEvidenceLink && selected.methods.length > 1 && <MethodTabs
        includeAll
        only={selected.methods}
        value={method}
        onChange={(next) =>
          updateParams(
            { method: next, run_id: next === method ? runId : null },
            true,
          )
        }
      />}
      {!inlineEvidenceLink && selected?.can_view_results && (method === "all" || methodAvailable) && <div className="mb-5">
        <h2 className="mb-3 text-xl font-semibold">{selected.name}</h2>
        <div className="flex border-b border-neutral-200 dark:border-neutral-700" role="group" aria-label={t("platform.leaderboards.detailsLabel")}>
          <DetailTabs tab={tab} label={caseLabel(selected)}
            count={leaderboard.data?.result_summary?.case_count ?? selected.result_summary?.case_count ?? selected.dataset_case_count}
            onSelect={choice => updateParams({ tab: choice === "leaderboard" ? null : choice }, true)} />
        </div>
      </div>}
      {showList && <QueryState
        loading={Boolean(requestedId) && requestedEvaluation.isPending}
        error={
          options.error ||
          (requestedId && !selected ? requestedEvaluation.error : null)
        }
        onRetry={() => {
          void options.refetch();
          if (requestedId) void requestedEvaluation.refetch();
        }}
      >
        {!requestedId || (inlineEvidenceLink && selected?.can_view_results && (method === "all" || methodAvailable)) ? (
          <AllEvaluationsOverview scope={scope} task={task} method={method} />
        ) : !selected ? (
          <EmptyState
            title={
              requestedId
                ? t("platform.leaderboards.unavailableTitle")
                : t("platform.leaderboards.noMatchTitle")
            }
            description={
              requestedId
                ? t("platform.leaderboards.unavailableDescription")
                : t("platform.leaderboards.noMatchDescription")
            }
            action={
              <>
                <button
                  type="button"
                  className={s.secondaryButton}
                  onClick={() => { clearRememberedLanguages(); setParams({}, { replace: true }); }}
                >
                  {t("platform.filters.clear")}
                </button>
                <Link
                  className={s.primaryButton}
                  to="/evaluations/new"
                >
                  <Plus size={17} aria-hidden="true" />
                  {t("platform.shared.createEvaluation")}
                </Link>
              </>
            }
          />
        ) : !selected.can_view_results ? (
          <EmptyState
            title={t("platform.leaderboards.teamTitle")}
            description={t("platform.leaderboards.teamDescription")}
            icon={<Users size={23} aria-hidden="true" />}
            action={
              <Link className={s.secondaryButton} to="/login">
                {t("platform.shared.signIn")}
              </Link>
            }
          />
        ) : tab !== "leaderboard" && (method === "all" || methodAvailable) ? (
          <EvaluationEvidence key={`${selected.id}:${evidenceMethod}:${runId ?? ""}`} evaluation={selected} method={evidenceMethod} runId={runId} tab={tab} />
        ) : method === "all" ? (
          <EvaluationMethodsOverview evaluation={selected} />
        ) : !methodAvailable ? (
          <EmptyState
            title={t("platform.leaderboards.noMethod", { context: method })}
            description={t("platform.leaderboards.noMethodDescription")}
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
                    {t("platform.shared.manageEvaluation")}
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
                {/* The whole ranking, whatever a person searches or sorts in the table. */}
                <div className={`${s.card} mb-4 p-4 sm:p-6`}>
                  <RankingChart name={selected.name} board={boardOf(leaderboard.data, selected)} total={leaderboard.data.rows.length} method={leaderboard.data.method}
                    costShown={leaderboard.data.candidate_cost_complete !== false && !leaderboard.data.cost_note} />
                </div>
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
                      aria-label={t("platform.leaderboards.searchModels")}
                      placeholder={t("platform.leaderboards.searchModels")}
                      value={search}
                      onChange={(event) =>
                        updateParams({ search: event.target.value })
                      }
                    />
                  </div>
                  {selected.tags.map((tag) => (
                    <span className={s.pill} key={tag}>
                      {tagLabel(tag, selected.tag_names?.[tag])}
                    </span>
                  ))}
                </div>
                <ResultsTable
                  evaluation={
                    // The picks belong to the run in the ranking, not to an older one.
                    runId && runId !== selected.ranking_preview?.run_id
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
                          ? t("platform.leaderboards.selectedRun")
                          : t("platform.leaderboards.latestRun")}
                      </p>
                      {leaderboard.data.run_status === "budget_exhausted" && (
                        <p className="mt-1 font-medium text-saffron-700 dark:text-saffron-300">
                          {t("platform.leaderboards.budgetReached")}
                        </p>
                      )}
                      {leaderboard.data.completed_pairs !== undefined &&
                        leaderboard.data.completed_pairs !== null &&
                        leaderboard.data.total_pairs !== undefined &&
                        leaderboard.data.total_pairs !== null && (
                          <p className="mt-1">
                            {t("platform.shared.comparisonsCompleted", {
                              completed: leaderboard.data.completed_pairs,
                              total: leaderboard.data.total_pairs,
                            })}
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
                          {t("platform.leaderboards.showLatest")}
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
                        {t("platform.shared.viewAiRuns")}
                      </Link>
                    </div>
                  </div>
                )}
                <details className="mt-5 rounded-lg border border-neutral-200 p-4 text-sm dark:border-neutral-700">
                  <summary className="flex cursor-pointer items-center gap-2 rounded font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500">
                    <Info size={16} aria-hidden="true" />
                    {t("platform.leaderboards.howToRead")}
                  </summary>
                  <div className="mt-3 max-w-3xl space-y-3 leading-relaxed text-neutral-600 dark:text-neutral-400">
                    {leaderboard.data.method === "ai" &&
                      leaderboard.data.run_id && (
                        <div className="mt-3 rounded-lg bg-neutral-100/70 p-4 text-xs dark:bg-neutral-800/60">
                          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
                            <div>
                              <dt className="font-medium text-neutral-700 dark:text-neutral-300">
                                {t("platform.shared.aiJudges")}
                              </dt>
                              <dd className="mt-1 break-words text-neutral-500 dark:text-neutral-400">
                                {leaderboard.data.judge_model_ids?.join(", ") ||
                                  t("platform.shared.notRecorded")}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-medium text-neutral-700 dark:text-neutral-300">
                                {t("platform.shared.datasetVersion")}
                              </dt>
                              <dd className="mt-1 text-neutral-500 dark:text-neutral-400">
                                {leaderboard.data.dataset_version ??
                                  t("platform.shared.notRecorded")}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-medium text-neutral-700 dark:text-neutral-300">
                                {t("platform.leaderboards.run")}
                              </dt>
                              <dd className="mt-1 break-all font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                                {leaderboard.data.run_id}
                              </dd>
                            </div>
                            <div>
                              <dt className="font-medium text-neutral-700 dark:text-neutral-300">
                                {t("platform.leaderboards.rubricVersion")}
                              </dt>
                              <dd className="mt-1 break-all font-mono text-[10px] text-neutral-500 dark:text-neutral-400">
                                {leaderboard.data.rubric_version ||
                                  t("platform.shared.notRecorded")}
                              </dd>
                            </div>
                          </dl>
                        </div>
                      )}
                    <p lang={scriptLang(leaderboard.data.description)}>{withoutCostNote(leaderboard.data.description, leaderboard.data.cost_note)}</p>
                    <p>
                      {leaderboard.data.method === "script"
                        ? t("platform.leaderboards.readScript")
                        : t("platform.leaderboards.readElo")}
                    </p>
                    <p>
                      {t("platform.leaderboards.costTerms")}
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
                      {t("platform.shared.contributeExample")}
                    </Link>
                  </div>
                </details>
              </>
            ) : (
              <>
                <EvaluationResultStatus task={selected.task}
                  summary={leaderboard.data?.result_summary}
                  method={method}
                  canViewResults={selected.can_view_results}
                  className="mb-4"
                />
                <EmptyState
                  title={t("platform.ranking.noRankedResults")}
                  description={t("platform.leaderboards.noResults", { context: method })}
                  icon={<BarChart3 size={23} aria-hidden="true" />}
                  action={
                    <Link
                      className={s.primaryButton}
                      to={evaluationLink("/evaluate", selected.id, { method })}
                    >
                      {t("platform.shared.openEvaluation")}
                    </Link>
                  }
                />
              </>
            )}
          </QueryState>
        )}
      </QueryState>}
      {!requestedId && (
        <p className="mt-6 flex flex-wrap gap-2">
          <Link to="/studio?action=create&source=skill" className={s.secondaryButton}>{t("papers.tests.skill")}</Link>
          <Link to="/evaluations/help" className={s.secondaryButton}>{t("papers.tests.help")}</Link>
        </p>
      )}
      {!requestedId && (
        <NextStep current={2} title={t("site.steps.next", { number: 3, name: t("site.menu.find") })} text={t("site.steps.toResults")}>
          <Link to="/find" className={s.primaryButton}>{t("site.steps.seeResults")}</Link>
        </NextStep>
      )}
    </PlatformPage>
  );
}
