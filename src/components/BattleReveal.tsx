import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { Battle } from "../types/battle";

const buttonClass =
  "inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700";

// After the Vote: which Arena Model was A and which was B, and the way to
// the next Battle. Rating changes are never shown.
const BattleReveal = ({ battle, onNext }: { battle: Battle; onNext: () => void }) => {
  const { t } = useTranslation();

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
        {t("zeroShotArena.revealTitle")}
      </h3>
      <dl className="grid gap-2 md:grid-cols-2 text-neutral-700 dark:text-neutral-200">
        <div>
          <dt className="text-xs text-neutral-500 dark:text-neutral-400">
            {t("zeroShotArena.modelA")}
          </dt>
          <dd className="font-medium">{battle.model_a?.display_name}</dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500 dark:text-neutral-400">
            {t("zeroShotArena.modelB")}
          </dt>
          <dd className="font-medium">{battle.model_b?.display_name}</dd>
        </div>
      </dl>
      {battle.result && (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {t("zeroShotArena.youVoted", {
            vote: t(`zeroShotArena.vote.${battle.result}`),
          })}
        </p>
      )}
      <button type="button" className={buttonClass} onClick={onNext}>
        {t("zeroShotArena.nextBattle")}
        <ArrowRight className="w-4 h-4" />
      </button>
    </section>
  );
};

export default BattleReveal;
