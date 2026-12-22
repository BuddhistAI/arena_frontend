// The three steps of BuddhistAI: an exam paper, a test with it, the results
// (design: docs/designs/2026-12-22-three-steps.md).
import type { ReactNode } from "react";
import type { StepNumber } from "./navigation";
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

/** The end of a step's page: what comes next. */
export function NextStep({ title, text, children }: {
  title: string;
  text?: string;
  children: ReactNode;
}) {
  return (
    <section aria-labelledby="next-step" className={`${ui.card} mt-8 flex flex-col gap-4 p-5 md:flex-row md:items-center md:justify-between`}>
      <div className="min-w-0">
        <h2 id="next-step" className={ui.h2}>{title}</h2>
        {text && <p className={`${ui.muted} mt-1 leading-6`}>{text}</p>}
      </div>
      <div className="flex shrink-0 flex-wrap gap-2">{children}</div>
    </section>
  );
}
