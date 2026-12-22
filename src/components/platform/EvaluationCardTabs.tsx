import { type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { useEvaluationCardState } from "./useEvaluationCardState";
import { Maximize2, Minimize2 } from "lucide-react";
import type { Evaluation, EvaluationMethod, RankingPreview } from "../../types/platform";
import { usePlatformLeaderboard } from "../../hooks/usePlatform";
import { caseLabel, methodLabel } from "./platformUtils";
import EvaluationEvidence from "./EvaluationEvidence";
import { QueryState } from "./PlatformUI";
import { WithModelLogo } from "./ModelName";
import { platformStyles as s } from "./platformStyles";
import { formatScore, formatCost } from "./platformUtils";

type DetailTab = "leaderboard" | "questions" | "methodology";

export function DetailTabs({ tab, onSelect, label, count }: {
  tab: DetailTab;
  onSelect: (choice: DetailTab) => void;
  label: string;
  count?: number | null;
}) {
  const { t } = useTranslation();
  return <div className="@container flex min-w-0 max-w-lg flex-1 items-center justify-between">
    {(["leaderboard", "questions", "methodology"] as const).map(choice =>
      <button key={choice} type="button" aria-pressed={choice === tab}
        className="min-h-11 border-b-2 border-transparent text-[11px] font-medium text-neutral-600 hover:text-primary-700 focus-visible:outline-primary-500 aria-pressed:border-primary-600 aria-pressed:text-primary-700 @min-[254px]:text-xs @sm:px-3 @sm:text-sm dark:text-neutral-300 dark:aria-pressed:border-primary-400 dark:aria-pressed:text-primary-300"
        onClick={() => onSelect(choice)}>
        {choice === "leaderboard" ? t("platform.tabs.leaderboard") : choice === "questions" ? <>
          {label}{count != null && <span className="@max-[340px]:sr-only"> ({count})</span>}
        </> : <>
          {/* Short on narrow cards; screen readers always hear the full name. */}
          <span aria-hidden="true" className="@min-[254px]:hidden">{t("platform.tabs.methodologyShort")}</span>
          <span className="@max-[254px]:sr-only">{t("platform.tabs.methodology")}</span>
        </>}
      </button>
    )}
  </div>;
}

/** The URL retains the expanded card on refresh and after sign-in. */
export function EvaluationCardTabs({ evaluation, method, children }: {
  evaluation: Evaluation;
  method: EvaluationMethod;
  children: ReactNode;
}) {
  const { t } = useTranslation();
  const { tab, expanded, select } = useEvaluationCardState(evaluation, method);
  const count = (evaluation.result_summary?.method === method ? evaluation.result_summary.case_count : null) ?? evaluation.dataset_case_count;
  const label = caseLabel(evaluation);
  const ExpandIcon = expanded ? Minimize2 : Maximize2;

  return <>
    <div className="flex items-center gap-2 border-b border-neutral-200 pl-3 pr-1 sm:pl-4 dark:border-neutral-700" role="group" aria-label={t("platform.tabs.detailsLabel", { name: evaluation.name, method: methodLabel(method) })}>
      <DetailTabs tab={tab} onSelect={select} label={label} count={count} />
      <button type="button" className={`${s.textButton} ml-auto min-h-11 min-w-10 !p-2`} aria-expanded={expanded}
        aria-label={expanded ? t("platform.tabs.collapse") : t("platform.tabs.expand")} title={expanded ? t("platform.tabs.collapse") : t("platform.tabs.expand")}
        onClick={() => select("leaderboard", !expanded)}>
        <ExpandIcon size={17} aria-hidden="true" />
      </button>
    </div>
    {tab === "leaderboard" ? children : <div className="min-w-0 p-4 sm:p-5">
      <EvaluationEvidence key={`${evaluation.id}:${method}`} evaluation={evaluation} method={method} runId={evaluation.ranking_preview?.method === method ? evaluation.ranking_preview.run_id : undefined} tab={tab} />
    </div>}
  </>;
}

export function CompactRanking({ evaluation, method, renderExtra }: {
  evaluation: Evaluation;
  method: EvaluationMethod;
  renderExtra?: (row: RankingPreview["rows"][number], index: number) => ReactNode;
}) {
  const { t } = useTranslation();
  const preview = evaluation.ranking_preview?.method === method ? evaluation.ranking_preview : null;
  const top = evaluation.top_performing?.method === method ? evaluation.top_performing : null;
  // Compatibility during rolling deployment; never invent the second or third rank.
  const board: RankingPreview | null = preview ?? (top ? {
    method, metric_label: top.metric_label, higher_is_better: method !== "script",
    rows: [{ ...top, rank: 1, model_id: top.model_id, name: top.name, score: top.score, skill_name: top.skill_name }],
  } : null);
  if (!board?.rows.length) return <p className={s.muted}>{t("platform.ranking.noRankedResultsSentence")}</p>;
  return <table className="w-full text-sm [overflow-wrap:anywhere]">
    <caption className="sr-only">{t("platform.ranking.topModelsCaption", { name: evaluation.name })}</caption>
    <thead className="border-b border-neutral-200 text-[13px] text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">
      <tr><th scope="col" className="w-7 py-2 pr-2 text-left font-medium">#</th><th scope="col" className="py-2 pr-2 text-left font-medium">{t("platform.ranking.model")}</th><th scope="col" className="w-[38%] py-2 text-right font-semibold sm:w-auto">{board.metric_label}{preview && <span className="block text-xs font-normal">{board.higher_is_better ? t("platform.ranking.higherIsBetter") : t("platform.ranking.lowerIsBetter")}</span>}</th></tr>
    </thead>
    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
      {board.rows.slice(0,3).map((row,index) => <tr className={row.rank === 1 ? "bg-primary-50/60 text-primary-800 dark:bg-primary-950/30 dark:text-primary-200" : undefined} key={`${row.configuration_id ?? row.model_id}:${index}`}>
        <td className="py-2.5 pl-1 pr-2 align-top tabular-nums">{row.rank}</td>
        <td className="py-2.5 pr-2"><WithModelLogo name={row.name} modelId={row.model_id} method={method}>
          <span className={row.rank === 1 ? "font-semibold" : "font-medium"}>{row.name}</span>
          {row.skill_name && <span className="block text-xs text-neutral-600 dark:text-neutral-300">{t("platform.ranking.withSkill", { skill: row.skill_name })}</span>}
          {row.harness && <details className="mt-1 text-xs">
            <summary className="cursor-pointer">{t("platform.ranking.modelSetup")}</summary>
            {row.model_id} · {row.harness} · {row.package_hash?.slice(0,12) ?? t("platform.ranking.baseline")}
          </details>}
          {renderExtra?.(row, index)}
        </WithModelLogo></td>
        <td className="py-2.5 text-right align-top font-semibold tabular-nums whitespace-nowrap">{formatScore(row.score,board.metric_label)}</td>
      </tr>)}
    </tbody>
  </table>;
}

/** Fetch the complete ranking only when the user expands this card. */
export function InlineLeaderboard({ evaluation, method }: { evaluation: Evaluation; method: EvaluationMethod }) {
  const { t } = useTranslation();
  const { expanded, tab } = useEvaluationCardState(evaluation, method);
  const show = expanded && tab === "leaderboard";
  const runId = evaluation.ranking_preview?.method === method ? evaluation.ranking_preview.run_id : undefined;
  const query = usePlatformLeaderboard(evaluation.id, method, show && evaluation.can_view_results, runId);
  const board = query.data;
  if (!show) return null;
  return <div className="min-w-0">
    <QueryState loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
      {board && (board.rows.length ? <div className="overflow-x-auto" tabIndex={0} role="region" aria-label={t("platform.ranking.fullRankingRegion")}>
        <table className="w-full min-w-[480px] text-sm">
          <caption className="sr-only">{t("platform.ranking.fullRankingCaption", { name: evaluation.name })}</caption>
          <thead className="border-b border-neutral-200 text-xs text-neutral-500 dark:border-neutral-700">
            <tr><th scope="col" className="py-2 pr-2 text-left">#</th><th scope="col" className="py-2 pr-2 text-left">{t("platform.ranking.model")}</th><th scope="col" className="py-2 text-right">{board.metric_label}</th><th scope="col" className="py-2 text-right">{board.method === "script" ? t("platform.ranking.scoredExamples") : t("platform.ranking.comparisons")}</th><th scope="col" className="py-2 text-right">{t("platform.cost.average")}</th></tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {board.rows.map(row => <tr key={`${row.configuration_id ?? row.model_id}:${row.submission_id ?? ""}`}>
              <td className="py-2 pr-2 align-top tabular-nums">{row.rank}</td>
              <td className="py-2 pr-2 break-words font-medium"><WithModelLogo name={row.name} modelId={row.model_id} method={board.method}><span>{row.name}</span>{row.harness && <span className="block text-xs">{row.model_id} · {row.harness} · {row.package_hash?.slice(0,12) ?? t("platform.ranking.baseline")}</span>}{row.skill_name && <span className="block text-xs text-neutral-500">{t("platform.ranking.withSkill", { skill: row.skill_name })}</span>}</WithModelLogo></td>
              <td className="py-2 text-right align-top tabular-nums">{formatScore(row.score, board.metric_label)}</td>
              <td className="py-2 text-right align-top tabular-nums">{row.sample_count ?? "—"}</td>
              <td className="py-2 text-right align-top whitespace-nowrap text-xs">{board.method === "ai" && (board.candidate_cost_complete === false || board.cost_note) ? t("platform.cost.unavailable") : formatCost(row.avg_cost_usd)}</td>
            </tr>)}
          </tbody>
        </table>
      </div> : <p className={s.muted}>{t("platform.ranking.noRankedResultsSentence")}</p>)}
    </QueryState>
  </div>;
}
