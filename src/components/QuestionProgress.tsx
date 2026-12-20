import { useTranslation } from "react-i18next";

// How many of an Arena Challenge's preset questions the signed-in evaluator
// has voted on or skipped, as "12 of 100 done" over a thin bar. Nothing
// before their first one: the question count says enough then.
const QuestionProgress = ({
  done,
  count,
  className = "",
}: {
  done: number;
  count: number;
  className?: string;
}) => {
  const { t } = useTranslation();
  if (count <= 0 || done <= 0) return null;
  const shown = Math.min(done, count);
  const label = t("arena.cards.progress", { done: shown, count });
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={count}
        aria-valuenow={shown}
        className="h-1.5 w-24 shrink-0 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-700"
      >
        <div className="h-full rounded-full bg-blue-600" style={{ width: `${(shown / count) * 100}%` }} />
      </div>
      <span className="text-xs text-neutral-600 dark:text-neutral-300">{label}</span>
    </div>
  );
};

export default QuestionProgress;
