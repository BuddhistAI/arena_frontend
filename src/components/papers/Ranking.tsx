// The AIs by their average score, whoever graded: the page says who did.
import { useTranslation } from "react-i18next";
import type { GradeResults } from "../../types/papers";

export function Ranking({ ais }: { ais: GradeResults["ais"] }) {
  const { t, i18n } = useTranslation();
  const percent = new Intl.NumberFormat(i18n.language, { style: "percent", maximumFractionDigits: 0 });
  return (
    <ol className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 dark:divide-neutral-700 dark:border-neutral-700">
      {ais.map((ai) => (
        <li key={ai.name} className="px-4 py-3 text-sm leading-6">
          <p className="flex flex-wrap justify-between gap-x-4">
            <span className="font-medium [overflow-wrap:anywhere]">{ai.name}</span>
            <span>{t("papers.grade.average", { score: new Intl.NumberFormat(i18n.language).format(ai.score) })}</span>
          </p>
          <p className="text-neutral-600 dark:text-neutral-400">
            {(["correct", "partly", "wrong"] as const).map((verdict) => `${t(`papers.grade.verdicts.${verdict}`)} ${percent.format(ai.verdicts[verdict])}`).join(" · ")}
          </p>
          {ai.equal_to_first && <p>{t("papers.fix.equal")}</p>}
        </li>
      ))}
    </ol>
  );
}
