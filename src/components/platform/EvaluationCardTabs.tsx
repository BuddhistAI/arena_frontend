import { type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import { Maximize2, Minimize2 } from "lucide-react";
import type { Evaluation, EvaluationMethod, RankingPreview } from "../../types/platform";
import { usePlatformLeaderboard } from "../../hooks/usePlatform";
import EvaluationEvidence, { caseLabel } from "./EvaluationEvidence";
import { QueryState } from "./PlatformUI";
import { platformStyles as s } from "./platformStyles";
import { formatScore, formatCost } from "./platformUtils";

type CardTab = "leaderboard" | "questions" | "methodology";

export function useEvaluationCardState(evaluation: Evaluation, method: EvaluationMethod) {
  const [params, setParams] = useSearchParams();
  const focused = params.get("card") === evaluation.id && params.get("card_method") === method;
  const legacy = !params.has("card") && params.get("evaluation") === evaluation.id &&
    (!params.has("method") || params.get("method") === method) && !params.has("run_id");
  const requested = focused ? params.get("card_tab") : legacy ? params.get("tab") : null;
  const tab: CardTab = requested === "questions" || requested === "methodology" ? requested : "leaderboard";
  const expanded = tab !== "leaderboard" || (focused && params.get("card_expanded") === "1");

  function select(choice: CardTab, expand = false) {
    setParams(current => {
      const next = new URLSearchParams(current);
      if (next.get("tab") === "questions" || next.get("tab") === "methodology") {
        next.delete("evaluation");
        next.delete("tab");
        next.delete("run_id");
      }
      if (choice === "leaderboard" && !expand) {
        if (focused || legacy) {
          for (const key of ["card", "card_method", "card_tab", "card_expanded"]) next.delete(key);
        }
      } else {
        next.set("card", evaluation.id);
        next.set("card_method", method);
        next.set("card_tab", choice);
        if (expand) next.set("card_expanded", "1");
        else next.delete("card_expanded");
      }
      return next;
    }, { replace: true });
  }
  return { tab, expanded, select };
}

/** The URL retains the expanded card on refresh and after sign-in. */
export function EvaluationCardTabs({ evaluation, method, children }: {
  evaluation: Evaluation;
  method: EvaluationMethod;
  children: ReactNode;
}) {
  const { tab, expanded, select } = useEvaluationCardState(evaluation, method);
  const count = (evaluation.result_summary?.method === method ? evaluation.result_summary.case_count : null) ?? evaluation.dataset_case_count;
  const label = caseLabel(evaluation);
  const ExpandIcon = expanded ? Minimize2 : Maximize2;

  return <>
    <div className="flex flex-wrap items-center justify-between gap-1 border-b border-neutral-200 px-2 py-2 dark:border-neutral-700" role="group" aria-label={`${evaluation.name} · ${method} details`}>
      <div className="flex flex-wrap items-center gap-1">
        {(["leaderboard", "questions", "methodology"] as const).map(choice =>
          <button key={choice} type="button" aria-pressed={choice === tab}
            className={`${choice === tab ? s.primaryButton : s.textButton} !px-2.5 !py-2 !text-xs`}
            onClick={() => select(choice)}>
            {choice === "leaderboard" ? "Leaderboard" : choice === "questions" ? `${label}${count != null ? ` (${count})` : ""}` : "Methodology"}
          </button>
        )}
      </div>
      <button type="button" className={`${s.textButton} !p-2`} aria-expanded={expanded}
        aria-label={expanded ? "Collapse card" : "Expand card"} title={expanded ? "Collapse card" : "Expand card"}
        onClick={() => select("leaderboard", !expanded)}>
        <ExpandIcon size={17} aria-hidden="true" />
      </button>
    </div>
    {tab === "leaderboard" ? children : <div className="min-w-0 p-4 sm:p-5">
      <EvaluationEvidence key={`${evaluation.id}:${method}`} evaluation={evaluation} method={method} tab={tab} />
    </div>}
  </>;
}

export function CompactRanking({ evaluation, method }: { evaluation: Evaluation; method: EvaluationMethod }) {
  const preview = evaluation.ranking_preview?.method === method ? evaluation.ranking_preview : null;
  const top = evaluation.top_performing?.method === method ? evaluation.top_performing : null;
  // Compatibility during rolling deployment; never invent the second or third rank.
  const board: RankingPreview | null = preview ?? (top ? {
    method, metric_label: top.metric_label, higher_is_better: method !== "script",
    rows: [{ ...top, rank: 1, model_id: top.model_id, name: top.name, score: top.score, skill_name: top.skill_name }],
  } : null);
  if (!board?.rows.length) return <p className={s.muted}>No ranked results yet.</p>;
  return <table className="w-full text-sm">
    <caption className="sr-only">{evaluation.name} top models</caption>
    <thead className="text-xs text-neutral-500 dark:text-neutral-400">
      <tr><th scope="col" className="py-2 pr-2 text-left font-medium">#</th><th scope="col" className="py-2 pr-2 text-left font-medium">Model</th><th scope="col" className="py-2 text-right font-medium">{board.metric_label}{preview && <span className="block font-normal">{board.higher_is_better ? "Higher is better" : "Lower is better"}</span>}</th></tr>
    </thead>
    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
      {board.rows.slice(0,3).map((row,index) => <tr key={`${row.configuration_id ?? row.model_id}:${index}`}>
        <td className="py-2 pr-2 align-top tabular-nums">{row.rank}</td>
        <td className="py-2 pr-2 break-words font-medium"><span>{row.name}</span>{row.harness && <span className="block text-xs">{row.model_id} · {row.harness} · {row.package_hash?.slice(0,12) ?? "Baseline"}</span>}{row.skill_name && <span className="block text-xs text-neutral-500">with {row.skill_name}</span>}</td>
        <td className="py-2 text-right align-top tabular-nums whitespace-nowrap">{formatScore(row.score,board.metric_label)}</td>
      </tr>)}
    </tbody>
  </table>;
}

/** Fetch the complete ranking only when the user expands this card. */
export function InlineLeaderboard({ evaluation, method }: { evaluation: Evaluation; method: EvaluationMethod }) {
  const { expanded, tab } = useEvaluationCardState(evaluation, method);
  const show = expanded && tab === "leaderboard";
  const runId = evaluation.ranking_preview?.method === method ? evaluation.ranking_preview.run_id : undefined;
  const query = usePlatformLeaderboard(evaluation.id, method, show && evaluation.can_view_results, runId);
  const board = query.data;
  if (!show) return null;
  return <div className="min-w-0">
    <QueryState loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
      {board && (board.rows.length ? <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Full ranking; scroll horizontally">
        <table className="w-full min-w-[480px] text-sm">
          <caption className="sr-only">{evaluation.name} full ranking</caption>
          <thead className="border-b border-neutral-200 text-xs text-neutral-500 dark:border-neutral-700">
            <tr><th scope="col" className="py-2 pr-2 text-left">#</th><th scope="col" className="py-2 pr-2 text-left">Model</th><th scope="col" className="py-2 text-right">{board.metric_label}</th><th scope="col" className="py-2 text-right">{board.method === "script" ? "Scored cases" : "Votes"}</th><th scope="col" className="py-2 text-right">Average cost</th></tr>
          </thead>
          <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
            {board.rows.map(row => <tr key={`${row.configuration_id ?? row.model_id}:${row.submission_id ?? ""}`}>
              <td className="py-2 pr-2 align-top tabular-nums">{row.rank}</td>
              <td className="py-2 pr-2 break-words font-medium"><span>{row.name}</span>{row.harness && <span className="block text-xs">{row.model_id} · {row.harness} · {row.package_hash?.slice(0,12) ?? "Baseline"}</span>}{row.skill_name && <span className="block text-xs text-neutral-500">with {row.skill_name}</span>}</td>
              <td className="py-2 text-right align-top tabular-nums">{formatScore(row.score, board.metric_label)}</td>
              <td className="py-2 text-right align-top tabular-nums">{row.sample_count ?? "—"}</td>
              <td className="py-2 text-right align-top whitespace-nowrap text-xs">{board.method === "ai" && (board.candidate_cost_complete === false || board.cost_note) ? "Unavailable" : formatCost(row.avg_cost_usd)}</td>
            </tr>)}
          </tbody>
        </table>
      </div> : <p className={s.muted}>No ranked results yet.</p>)}
    </QueryState>
  </div>;
}
