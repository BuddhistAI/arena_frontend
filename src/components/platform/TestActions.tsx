import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ArrowRight, FlaskConical, Scale } from "lucide-react";
import { useMyAssignments } from "../../hooks/useMyAssignments";

/** The two things to do on Test AIs. Grading is the main one (NT, 2026-12-22). */
export function TestActions() {
  const { t } = useTranslation();
  const { toGrade } = useMyAssignments();
  const actions = [
    { to: "/evaluate", icon: Scale, title: "papers.tests.grade", text: toGrade.length ? t("papers.tests.waiting", { count: toGrade.length }) : t("papers.tests.gradeText"), main: true },
    { to: "/evaluations/new", icon: FlaskConical, title: "papers.tests.start", text: t("papers.tests.startText"), main: false },
  ];
  return (
    <ul className="mb-8 grid gap-3 sm:grid-cols-2">
      {actions.map(({ to, icon: Icon, title, text, main }) => (
        <li key={to}>
          <Link to={to} className={`flex min-h-20 items-center gap-4 rounded-xl border px-4 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ${main
            ? "border-primary-600 bg-primary-600 text-white hover:bg-primary-700 dark:border-primary-400 dark:bg-primary-400 dark:text-neutral-950 dark:hover:bg-primary-300"
            : "border-neutral-300 bg-white hover:border-primary-400 hover:bg-primary-50 dark:border-neutral-600 dark:bg-neutral-900 dark:hover:bg-neutral-800"}`}>
            <Icon size={26} aria-hidden="true" className="shrink-0" />
            <span className="min-w-0 flex-1">
              <span className="block text-lg font-semibold leading-6">{t(title)}</span>
              <span className="block text-sm leading-5">{text}</span>
            </span>
            <ArrowRight size={18} aria-hidden="true" className="shrink-0" />
          </Link>
        </li>
      ))}
    </ul>
  );
}
