import { caseCount } from "./platformUtils";
import { CalendarDays, CheckCircle2, Clock3 } from "lucide-react";
import { useTranslation } from "react-i18next";
import i18n from "i18next";
import type { EvaluationMethod, EvaluationResultSummary } from "../../types/platform";

function statusLabel(summary: EvaluationResultSummary): string {
  switch (summary.status) {
    case "completed": return i18n.t("platform.status.completed");
    case "in_progress": return i18n.t(summary.method === "human" ? "platform.status.votingOpen" : "platform.status.inProgress");
    case "not_started": return i18n.t("platform.status.notStarted");
    case "incomplete": return i18n.t(summary.method === "human" ? "platform.status.insufficientVotes" : "platform.status.partialResults");
    case "failed": return i18n.t("platform.status.runFailed");
    case "cancelled": return i18n.t("platform.status.cancelled");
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
    const unit = summary.method === "script" ? "submissions" : "models";
    parts.push(i18n.t(`platform.status.${unit}`, { count: summary.entry_count }));
  }
  if (summary.case_count != null && summary.case_count > 0) {
    parts.push(caseCount(task, summary.case_count));
  }
  if (summary.method === "ai" && summary.completed_count != null && summary.total_count != null) {
    parts.push(i18n.t("platform.status.comparisonProgress", { completed: summary.completed_count, total: summary.total_count }));
  } else if (summary.comparison_count != null && summary.comparison_count > 0) {
    const unit = summary.method === "human" ? "votes" : "comparisons";
    parts.push(i18n.t(`platform.status.${unit}`, { count: summary.comparison_count }));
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
  const { t, i18n: { language } } = useTranslation();
  if (!canViewResults) {
    return <p className={`text-xs text-neutral-500 dark:text-neutral-400 ${className}`}>{t("platform.shared.teamResults")}</p>;
  }
  // A multi-method evaluation's default summary must not describe another board.
  const result = summary && (!method || summary.method === method) ? summary : null;
  const date = resultDate(result?.evaluated_at);
  const complete = result?.status === "completed" && result.has_results;
  const label = result ? statusLabel(result) : t("platform.status.notRecorded");
  const dateLabel = result?.date_kind === "last_vote" ? t("platform.status.lastVote") : result?.date_kind === "scored" ? t("platform.status.scored") : t("platform.status.evaluated");
  const missingDate = !result || result.has_results
    ? t("platform.status.dateNotRecorded")
    : t("platform.status.noCompletedResults");
  // English keeps its day-month-year dates.
  const dateLocale = language === "en" ? "en-GB" : language;
  const evidence = result ? evidenceSummary(result, task) : "";
  const Icon = complete ? CheckCircle2 : Clock3;

  const target = result?.method === "human" ? result.minimum_votes_per_model : undefined;
  const least = result?.least_votes;
  const counts = evidence && <p className="leading-relaxed text-neutral-600 dark:text-neutral-300">{evidence}</p>;
  return (
    <div className={`space-y-1.5 text-xs ${className}`} aria-label={t("platform.status.label")}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ${complete ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300" : "bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300"}`}>
          <Icon size={13} aria-hidden="true" />
          {label}
        </span>
        {inlineEvidence && counts}
        {/* "Not started" already says there is no date. */}
        {(date || result?.status !== "not_started") && <span className="inline-flex items-center gap-1.5 text-neutral-600 dark:text-neutral-400">
          <CalendarDays size={13} aria-hidden="true" />
          {date ? <>
            {dateLabel}{" "}
            <time
              dateTime={result?.evaluated_at ?? undefined}
              title={new Intl.DateTimeFormat(language, { dateStyle: "full", timeStyle: "long" }).format(date)}
            >
              {new Intl.DateTimeFormat(dateLocale, { day: "numeric", month: "short", year: "numeric" }).format(date)}
            </time>
          </> : missingDate}
        </span>}
      </div>
      {!inlineEvidence && counts}
      {target != null && least != null && least < target && (
        <div
          className="flex flex-wrap items-center gap-x-2 gap-y-1 text-neutral-600 dark:text-neutral-300"
          title={t("platform.status.votesProgressDetail", { count: target, least })}
        >
          <span
            role="progressbar"
            aria-label={t("platform.status.votesProgressDetail", { count: target, least })}
            aria-valuemin={0}
            aria-valuemax={target}
            aria-valuenow={least}
            className="h-1.5 w-16 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700"
          >
            <span className="block h-full rounded-full bg-primary-500" style={{ width: `${(least / target) * 100}%` }} />
          </span>
          <span>
            {result?.status === "incomplete"
              ? `${t("platform.status.votingClosed")} `
              : result?.has_results ? `${t("platform.status.provisional")} ` : ""}
            {t("platform.status.votesProgress", { count: target, least })}
          </span>
        </div>
      )}
    </div>
  );
}
