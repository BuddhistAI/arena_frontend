import { useEffect, useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useMyAssignments } from "../hooks/useMyAssignments";
import { EVALUATION_TABS, activeEvaluationTab } from "./navigation";

/** One row of tabs for the four parts of Test AIs (/evaluations). On a narrow screen it
 *  scrolls sideways and keeps the current tab in view. */
export default function EvaluationTabs() {
  const { t } = useTranslation();
  const { pathname, search } = useLocation();
  const { toGrade } = useMyAssignments();
  const active = activeEvaluationTab(pathname, search);
  const current = useRef<HTMLAnchorElement>(null);
  useEffect(() => {
    current.current?.scrollIntoView?.({ block: "nearest", inline: "nearest" });
  }, [active]);
  if (!active) return null;
  return (
    <nav aria-label={t("site.tabs.label")} className="shrink-0 border-b border-neutral-200 bg-white dark:border-neutral-800 dark:bg-neutral-950">
      <ul className="mx-auto flex max-w-6xl gap-1 overflow-x-auto px-3 sm:px-5 lg:px-7">
        {EVALUATION_TABS.map((tab) => {
          const selected = tab.id === active;
          const count = tab.id === "grade" ? toGrade.length : 0;
          return (
            <li key={tab.id} className="shrink-0">
              <Link ref={selected ? current : undefined} to={tab.path} aria-current={selected ? "page" : undefined}
                className="flex min-h-12 items-center gap-2 whitespace-nowrap border-b-2 border-transparent px-3 text-sm font-medium text-neutral-600 hover:text-neutral-950 aria-[current=page]:border-primary-600 aria-[current=page]:text-primary-800 dark:text-neutral-400 dark:hover:text-white dark:aria-[current=page]:border-primary-400 dark:aria-[current=page]:text-primary-200">
                {t(tab.label)}
                {count > 0 && (
                  <span className="rounded-full bg-primary-600 px-2 py-0.5 text-xs font-semibold text-white dark:bg-primary-400 dark:text-neutral-950">
                    <span aria-hidden="true">{count}</span>
                    <span className="sr-only">{t("site.account.assignmentCount", { count })}</span>
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
