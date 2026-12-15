import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router-dom";
import type { Evaluation, EvaluationMethod } from "../../types/platform";
import { usePlatformLeaderboard } from "../../hooks/usePlatform";
import EvaluationEvidence, { caseLabel } from "./EvaluationEvidence";
import { QueryState } from "./PlatformUI";
import { platformStyles as s } from "./platformStyles";
import { formatScore, formatCost } from "./platformUtils";

type CardTab = "leaderboard" | "questions" | "methodology";

/** Each card keeps its own content. The URL identifies the open evidence
 * panel so login redirects and shared links return to the same card. */
export function EvaluationCardTabs({ evaluation, method, children }: {
  evaluation: Evaluation;
  method: EvaluationMethod;
  children: ReactNode;
}) {
  const [params, setParams] = useSearchParams();
  const focused = params.get("card") === evaluation.id && params.get("card_method") === method;
  const legacy = !params.has("card") && params.get("evaluation") === evaluation.id &&
    (!params.has("method") || params.get("method") === method) && !params.has("run_id");
  const requested = focused ? params.get("card_tab") : legacy ? params.get("tab") : null;
  const tab: CardTab = requested === "questions" || requested === "methodology" ? requested : "leaderboard";
  const count = (evaluation.result_summary?.method === method ? evaluation.result_summary.case_count : null) ?? evaluation.dataset_case_count;
  const label = caseLabel(evaluation);

  function select(choice: CardTab) {
    setParams(current => {
      const next = new URLSearchParams(current);
      if (next.get("tab") === "questions" || next.get("tab") === "methodology") {
        next.delete("evaluation");
        next.delete("tab");
        next.delete("run_id");
      }
      if (choice === "leaderboard") {
        if (focused || legacy) {
          next.delete("card");
          next.delete("card_method");
          next.delete("card_tab");
        }
      } else {
        next.set("card", evaluation.id);
        next.set("card_method", method);
        next.set("card_tab", choice);
      }
      return next;
    }, { replace: true });
  }

  return <>
    <div className="flex flex-wrap gap-1 border-b border-neutral-200 px-2 py-2 dark:border-neutral-700" role="group" aria-label={`${evaluation.name} · ${method} details`}>
      {(["leaderboard", "questions", "methodology"] as const).map(choice =>
        <button key={choice} type="button" aria-pressed={choice === tab}
          className={`${choice === tab ? s.primaryButton : s.textButton} !px-3 !py-2 !text-xs`}
          onClick={() => select(choice)}>
          {choice === "leaderboard" ? "Leaderboard" : choice === "questions" ? `${label}${count != null ? ` (${count})` : ""}` : "Methodology"}
        </button>
      )}
    </div>
    {tab === "leaderboard" ? children : <div className="min-w-0 p-4">
      <EvaluationEvidence key={`${evaluation.id}:${method}`} evaluation={evaluation} method={method} tab={tab} />
    </div>}
  </>;
}

/** Fetch a full ranking only on demand; other cards remain compact. */
export function InlineLeaderboard({ evaluation, method }: { evaluation: Evaluation; method: EvaluationMethod }) {
  const [expanded, setExpanded] = useState(false);
  const query = usePlatformLeaderboard(evaluation.id, method, expanded && evaluation.can_view_results);
  const board = query.data;
  return <div className="min-w-0">
    <button type="button" className={s.secondaryButton} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
      {expanded ? "Hide full ranking" : "Show all models"}
    </button>
    {expanded && <div className="mt-3 min-w-0">
      <QueryState loading={query.isLoading} error={query.error} onRetry={() => void query.refetch()}>
        {board && (board.rows.length ? <div className="overflow-x-auto" tabIndex={0} role="region" aria-label="Full ranking; scroll horizontally">
          <table className="w-full min-w-[360px] text-sm">
            <caption className="sr-only">{evaluation.name} full ranking</caption>
            <thead className="border-b border-neutral-200 text-xs text-neutral-500 dark:border-neutral-700">
              <tr><th scope="col" className="py-2 pr-2 text-left">#</th><th scope="col" className="py-2 pr-2 text-left">Model</th><th scope="col" className="py-2 text-right">{board.metric_label}</th><th scope="col" className="py-2 text-right">Average cost</th></tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
              {board.rows.map(row => <tr key={`${row.model_id}:${row.submission_id ?? ""}`}>
                <td className="py-2 pr-2 align-top tabular-nums">{row.rank}</td>
                <td className="py-2 pr-2 break-words font-medium">{row.name}{row.skill_name && <span className="block text-xs text-neutral-500">with {row.skill_name}</span>}</td>
                <td className="py-2 text-right align-top tabular-nums">{formatScore(row.score, board.metric_label)}</td>
                <td className="py-2 text-right align-top whitespace-nowrap text-xs">{board.method === "ai" && (board.candidate_cost_complete === false || board.cost_note) ? "Unavailable" : formatCost(row.avg_cost_usd)}</td>
              </tr>)}
            </tbody>
          </table>
        </div> : <p className={s.muted}>No ranked results yet.</p>)}
      </QueryState>
    </div>}
  </div>;
}
