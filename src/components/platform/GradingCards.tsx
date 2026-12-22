import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { ui } from "../ui/styles";
import { MethodIcon } from "./PlatformUI";
import { methodLabel, sentenceGap } from "./platformUtils";
import type { EvaluationMethod } from "../../types/contributions";

const CARDS: { method: EvaluationMethod; to: string; button: string }[] = [
  { method: "human", to: "/evaluate", button: "site.tabs.grade" },
  { method: "ai", to: "/studio?action=create&method=ai", button: "site.testAIs.ai.button" },
  { method: "script", to: "/evaluate?method=script", button: "site.testAIs.script.button" },
];

/** The three ways the answers of a test are graded, each with its way in. */
export function GradingCards({ className = "" }: { className?: string }) {
  const { t } = useTranslation();
  return (
    <section aria-labelledby="grading-types" className={className}>
      <h2 id="grading-types" className="mb-3 text-xl font-semibold">{t("site.testAIs.types")}</h2>
      <ul className="grid gap-3 md:grid-cols-3 md:gap-4">
        {CARDS.map(({ method, to, button }) => (
          <li key={method} className={`${ui.card} flex flex-col p-4 md:p-5`}>
            <h3 className="flex items-center gap-2 font-semibold">
              <span className="shrink-0 text-primary-700 dark:text-primary-300"><MethodIcon method={method} size={18} /></span>
              {methodLabel(method)}
            </h3>
            <p className="mt-1 text-sm leading-6 text-neutral-700 dark:text-neutral-300">
              {t(`site.testAIs.${method}.who`)}
              {/* On phones only the line for AI builders stays: their button needs it. */}
              <span className={method === "script" ? "" : "max-md:hidden"}>{sentenceGap(t(`site.testAIs.${method}.who`))}{t(`site.testAIs.${method}.text`)}</span>
            </p>
            <p className="mb-3 mt-1 text-sm leading-6 text-neutral-600 md:mt-2 dark:text-neutral-400">
              {t("site.testAIs.worksWith")} {t(`site.testAIs.${method}.works`)}
            </p>
            <Link to={to} className={`${method === "human" ? ui.primary : ui.secondary} mt-auto self-start`}>{t(button)}</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
