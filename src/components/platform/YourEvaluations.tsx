import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { useAuth } from "../../auth/use-auth-hook";
import { useMyAssignments } from "../../hooks/useMyAssignments";
import { useCreatedByMe } from "../../hooks/useCreatedByMe";
import { scriptLang } from "../../lib/script";
import { AssignmentCards } from "../MyAssignments";
import { evaluationLink } from "./platformUtils";
import type { ManagedEvaluation } from "../../types/contributions";

const SHOW_TO_GRADE = 4;
const SHOW_ON_PHONE = 2;
const SHOW_CREATED = 3;

const STATUS_TONE: Record<string, string> = {
  draft: "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200",
  published: "bg-green-50 text-green-800 dark:bg-green-950/40 dark:text-green-300",
};

const changed = (evaluation: ManagedEvaluation) => Date.parse(evaluation.updated_at || evaluation.created_at || "") || 0;

const LINK = "inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-primary-700 hover:underline dark:text-primary-300";

/**
 * "Your evaluations" at the top of Browse evaluations, for a signed-in
 * person: the evaluations they were invited to grade and have not finished,
 * and the ones they created, last changed first. Known limits: an
 * administrator gets nothing to grade (they may grade every evaluation),
 * and an evaluation with open grading is not an invitation.
 */
export default function YourEvaluations() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  const assigned = useMyAssignments();
  const created = useCreatedByMe();
  if (!isAuthenticated) return null;
  // Wait for both lists, so the page does not jump twice.
  const assignedDone = assigned.known || assigned.failed;
  const createdDone = created.isSuccess || created.isError;
  if (!assignedDone || !createdDone) return null;

  // The server sends them last changed first; sorting again here keeps the
  // order right while an older server ignores the option.
  const mine = (created.data?.items ?? [])
    .filter((evaluation) => evaluation.status !== "archived")
    .sort((a, b) => changed(b) - changed(a));
  const toGrade = assigned.toGrade;
  if (!toGrade.length && !mine.length) return null;

  return (
    <>
      <section aria-labelledby="your-evaluations" className="mb-8 space-y-5">
        <h2 id="your-evaluations" className="text-xl font-semibold text-neutral-900 dark:text-neutral-50">
          {t("site.yours.title")}
        </h2>
        {toGrade.length > 0 && (
          <div>
            <h3 id="yours-to-grade" className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-600 dark:text-neutral-300">
              {t("site.yours.toGrade")}
            </h3>
            {/* On a phone only 2 cards, so "Created by you" stays near the top. */}
            <div className="max-sm:[&_li:nth-child(n+3)]:hidden">
              <AssignmentCards assignments={toGrade.slice(0, SHOW_TO_GRADE)} level={4} />
            </div>
            {toGrade.length > SHOW_ON_PHONE && (
              <Link to="/evaluate" className={`${LINK} mt-1 ${toGrade.length > SHOW_TO_GRADE ? "" : "sm:hidden"}`}>
                {t("site.yours.seeAllGrade")}
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
          </div>
        )}
        {mine.length > 0 && (
          <div>
            <h3 id="yours-created" className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-600 dark:text-neutral-300">
              {t("site.yours.created")}
            </h3>
            <ul className="divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white dark:divide-neutral-700 dark:border-neutral-700 dark:bg-neutral-900">
              {mine.slice(0, SHOW_CREATED).map((evaluation) => (
                <li key={evaluation.id} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-2">
                  <Link to={evaluationLink("/studio", evaluation.id)} lang={scriptLang(evaluation.name)}
                    className="flex min-h-11 min-w-0 items-center break-words font-medium text-primary-700 hover:underline dark:text-primary-300">
                    {evaluation.name}
                    {(evaluation.revision || 1) > 1 ? ` · v${evaluation.revision}` : ""}
                  </Link>
                  {STATUS_TONE[evaluation.status] && (
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${STATUS_TONE[evaluation.status]}`}>
                      {t(`studio.status.${evaluation.status}`)}
                    </span>
                  )}
                </li>
              ))}
            </ul>
            <Link to="/studio" className={`${LINK} mt-1`}>
              {t("site.yours.seeAllCreate")}
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>
        )}
      </section>
      {/* Where the public list starts: a line and its name (its own headings follow). */}
      <p className="mb-4 border-t border-neutral-300 pt-4 text-sm font-semibold uppercase tracking-wide text-neutral-600 dark:border-neutral-700 dark:text-neutral-300">
        {t("platform.shared.allEvaluations")}
      </p>
    </>
  );
}
