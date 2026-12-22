// The three steps of BuddhistAI: an exam paper, a test with it, the results
// (design: docs/designs/2026-12-22-three-steps.md).
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { STEPS, type StepNumber } from "./navigation";
import { ui } from "./ui/styles";

/** The number of a step: saffron for the two steps where people take part, blue for the results. */
export function StepNumberMark({ number, className = "size-7" }: { number: StepNumber; className?: string }) {
  const color = number === 3
    ? "bg-primary-600 text-white dark:bg-primary-400 dark:text-neutral-950"
    : "bg-saffron-700 text-white dark:bg-saffron-300 dark:text-neutral-950";
  return (
    <span className={`flex shrink-0 items-center justify-center rounded-full text-sm font-semibold ${color} ${className}`}>
      {number}
    </span>
  );
}

/** "Step 2 of 3" above the heading on phones, where the step line stands at the end. */
export function StepCount({ current }: { current: StepNumber }) {
  const { t } = useTranslation();
  return (
    <p className="text-xs font-medium leading-4 text-neutral-600 sm:hidden dark:text-neutral-400">
      {t("studioSetup.steps.stepOf", { step: current, count: STEPS.length })}
    </p>
  );
}

/** Where this page stands in the three steps, with links to the other two. */
export function StepLine({ current, className = "" }: { current: StepNumber; className?: string }) {
  const { t } = useTranslation();
  return (
    <nav aria-label={t("site.steps.label")} className={className}>
      <ol className="flex flex-col text-sm sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-3">
        {STEPS.map((step) => (
          <li key={step.number} className="flex items-center gap-x-3">
            {step.number > 1 && <ArrowRight size={14} aria-hidden="true" className="hidden text-neutral-400 sm:block" />}
            {step.number === current ? (
              <span aria-current="step" className="flex min-h-11 items-center gap-2 font-semibold text-neutral-900 dark:text-neutral-50">
                <StepNumberMark number={step.number} className="size-6" />
                {t(step.label)}
              </span>
            ) : (
              <Link to={step.path} className="flex min-h-11 items-center gap-2 text-neutral-600 underline-offset-2 hover:text-neutral-950 hover:underline dark:text-neutral-400 dark:hover:text-white">
                <span className="flex size-6 shrink-0 items-center justify-center rounded-full border border-neutral-300 font-medium dark:border-neutral-600">{step.number}</span>
                {t(step.label)}
              </Link>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

/** The end of a step's page: what comes next. On phones the step line stands
 * here too; at the top it would push the first result off the screen. */
export function NextStep({ current, title, text, children }: {
  current: StepNumber;
  title: string;
  text: string;
  children: ReactNode;
}) {
  return (
    <div className="mt-8">
      <StepLine current={current} className="mb-3 sm:hidden" />
      <section aria-labelledby="next-step" className={`${ui.card} flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between`}>
        <div className="min-w-0">
          <h2 id="next-step" className={ui.h2}>{title}</h2>
          <p className={`${ui.muted} mt-1 leading-6`}>{text}</p>
        </div>
        <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
      </section>
    </div>
  );
}
