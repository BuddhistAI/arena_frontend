// One line for each test on Test AIs, and what each way of grading has
// reached (design: docs/designs/2026-12-22-papers-and-tests.md, 4).
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import { Bot, KeyRound, Users, type LucideIcon } from "lucide-react";
import { scriptLang } from "../../lib/script";
import type { Evaluation, EvaluationMethod, EvaluationResultSummary } from "../../types/platform";
import { ui } from "../ui/styles";
import { caseCount, resultSummaryOf, taskLabel } from "./platformUtils";

export const METHOD_ICON: Record<EvaluationMethod, LucideIcon> = { human: Users, ai: Bot, script: KeyRound };
const METHOD_NAME: Record<EvaluationMethod, string> = { human: "papers.tests.people", ai: "papers.tests.ai", script: "papers.tests.program" };

type Graded = Pick<Evaluation, "methods" | "result_summary" | "method_results"> & { status: string };

function reached(t: TFunction, summary: EvaluationResultSummary | null | undefined): string {
  if (!summary || summary.status === "not_started") return t("papers.tests.progressNone");
  if (summary.status === "completed") return t(summary.method === "ai" ? "papers.tests.progressDone" : "papers.tests.progressResults");
  if (summary.method === "human" && summary.minimum_votes_per_model != null && summary.least_votes != null)
    return t("papers.tests.progressPeopleOf", { least: summary.least_votes, target: summary.minimum_votes_per_model });
  if (summary.method === "ai" && summary.completed_count != null && summary.total_count)
    return t("papers.tests.progressPeopleOf", { least: summary.completed_count, target: summary.total_count });
  if (summary.comparison_count) return t("papers.tests.progressPeople", { count: summary.comparison_count });
  return summary.has_results ? t("papers.tests.progressResults") : t("papers.tests.progressNone");
}

/** Each way of grading with its own progress; two ways are never one number. */
export function GradingProgress({ test }: { test: Graded }) {
  const { t } = useTranslation();
  return (
    <span className="flex flex-wrap gap-x-4 gap-y-1">
      {test.methods.map((method) => {
        const Icon = METHOD_ICON[method];
        return (
          <span key={method} className="inline-flex items-center gap-1.5">
            <Icon size={14} aria-hidden="true" />
            {t(METHOD_NAME[method])}: {test.status === "draft" ? t("papers.tests.draft") : reached(t, resultSummaryOf(test, method))}
          </span>
        );
      })}
    </span>
  );
}

export const TestList = ({ label, children }: { label: string; children: ReactNode }) => (
  <ul aria-labelledby={label} className={`${ui.card} divide-y divide-neutral-200 dark:divide-neutral-700`}>{children}</ul>
);

export function TestRow({ name, to, facts, action }: { name: string; to: string; facts: ReactNode; action?: ReactNode }) {
  return (
    <li className="flex items-center justify-between gap-3 px-4 py-2">
      <div className="min-w-0">
        <Link to={to} lang={scriptLang(name)} className="inline-flex min-h-8 items-center font-medium text-primary-700 [overflow-wrap:anywhere] hover:underline dark:text-primary-300">{name}</Link>
        <div className="pb-1 text-sm leading-5 text-neutral-600 dark:text-neutral-400">{facts}</div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </li>
  );
}

/** How many AIs and questions, for a line of facts. */
export function testSize(t: TFunction, test: Pick<Evaluation, "task" | "task_names" | "dataset_case_count"> & { model_ids?: string[]; question_count?: number }): string {
  const questions = test.dataset_case_count ?? test.question_count ?? 0;
  return [taskLabel(test.task, test.task_names), test.model_ids?.length ? t("papers.tests.ais", { count: test.model_ids.length }) : null,
    questions ? caseCount(test.task, questions) : null].filter(Boolean).join(" · ");
}
