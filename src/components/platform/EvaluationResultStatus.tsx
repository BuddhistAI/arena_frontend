import { caseLabel } from "./platformUtils";
import { CalendarDays, CheckCircle2, Clock3 } from "lucide-react";
import type { EvaluationMethod, EvaluationResultSummary } from "../../types/platform";

function statusLabel(summary: EvaluationResultSummary): string {
  switch (summary.status) {
    case "completed": return "Completed";
    case "in_progress": return summary.method === "human" ? "Voting open" : "In progress";
    case "not_started": return "Not started";
    case "incomplete": return summary.method === "human" ? "Insufficient votes" : "Partial results";
    case "failed": return "Run failed";
    case "cancelled": return "Cancelled";
  }
}

/** A missing timestamp stays unknown; metadata edit dates never stand in for it. */
function resultDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : null;
}

function evidenceSummary(summary: EvaluationResultSummary, task?: string): string {
  const parts: string[] = [];
  if (summary.entry_count > 0) {
    const unit = summary.method === "script" ? "submission" : "model";
    parts.push(`${summary.entry_count.toLocaleString()} ${unit}${summary.entry_count === 1 ? "" : "s"}`);
  }
  if (summary.case_count != null && summary.case_count > 0) {
    const plural = task ? caseLabel({ task }).toLowerCase() : "items";
    parts.push(`${summary.case_count.toLocaleString()} ${summary.case_count === 1 ? plural.slice(0, -1) : plural}`);
  }
  if (summary.method === "ai" && summary.completed_count != null && summary.total_count != null) {
    parts.push(`${summary.completed_count.toLocaleString()}/${summary.total_count.toLocaleString()} comparisons`);
  } else if (summary.comparison_count != null && summary.comparison_count > 0) {
    const unit = summary.method === "human" ? "vote" : "comparison";
    parts.push(`${summary.comparison_count.toLocaleString()} ${unit}${summary.comparison_count === 1 ? "" : "s"}`);
  }
  return parts.join(" · ");
}

export function EvaluationResultStatus({
  summary,
  task,
  method,
  canViewResults = true,
  inlineEvidence = false,
  className = "",
}: {
  task?: string;
  summary?: EvaluationResultSummary | null;
  method?: EvaluationMethod;
  canViewResults?: boolean;
  inlineEvidence?: boolean;
  className?: string;
}) {
  if (!canViewResults) {
    return <p className={`text-xs text-neutral-500 dark:text-neutral-400 ${className}`}>Team results</p>;
  }
  // A multi-method evaluation's default summary must not describe another board.
  const result = summary && (!method || summary.method === method) ? summary : null;
  const date = resultDate(result?.evaluated_at);
  const complete = result?.status === "completed" && result.has_results;
  const label = result ? statusLabel(result) : "Status not recorded";
  const dateLabel = result?.date_kind === "last_vote" ? "Last vote" : result?.date_kind === "scored" ? "Scored" : "Evaluated";
  const missingDate = !result || result.has_results
    ? "Evaluation date not recorded"
    : result.status === "not_started" ? "Not evaluated yet" : "No completed results yet";
  const evidence = result ? evidenceSummary(result, task) : "";
  const Icon = complete ? CheckCircle2 : Clock3;

  const target = result?.method === "human" ? result.minimum_votes_per_model : undefined;
  const least = result?.least_votes;
  const counts = evidence && <p className="leading-relaxed text-neutral-600 dark:text-neutral-300">{evidence}</p>;
  return (
    <div className={`space-y-1.5 text-xs ${className}`} aria-label="Evaluation status and date">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ${complete ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300" : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"}`}>
          <Icon size={13} aria-hidden="true" />
          {label}
        </span>
        {inlineEvidence && counts}
        <span className="inline-flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
          <CalendarDays size={13} aria-hidden="true" />
          {date ? <>
            {dateLabel}{" "}
            <time
              dateTime={result?.evaluated_at ?? undefined}
              title={new Intl.DateTimeFormat(undefined, { dateStyle: "full", timeStyle: "long" }).format(date)}
            >
              {new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(date)}
            </time>
          </> : missingDate}
        </span>
      </div>
      {!inlineEvidence && counts}
      {target != null && least != null && least < target && (
        <p className="text-neutral-600 dark:text-neutral-300">
          {result?.status === "incomplete" ? "Voting closed." : least === 0 && !result?.has_results ? "Voting requirement." : "Results are provisional."} Each model needs {target} votes.
          {" "}The least reviewed model has {least}.
        </p>
      )}
    </div>
  );
}
