import { useTranslation } from "react-i18next";
import type { Battle } from "../types/battle";
import type { ArenaChallengeType } from "../types/arenaChallenge";

const scriptCalls = (count?: number) =>
  count === undefined ? "" : count ? ` · ran scripts ${count}×` : " · ran no scripts";

// After the Vote: which Arena Model was A and which was B. The next Battle
// starts from the message box. Rating changes are never shown.
const BattleReveal = ({
  battle,
  arenaChallengeType,
}: {
  battle: Battle;
  arenaChallengeType: ArenaChallengeType;
}) => {
  const { t } = useTranslation();
  if (battle.status !== "voted") return null;

  return (
    <section className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 p-4 sm:p-5 space-y-3">
      <h3 className="font-serif text-lg text-neutral-900 dark:text-neutral-100">
        {t("arena.revealTitle")}
      </h3>
      <dl className="grid gap-2 md:grid-cols-2 text-neutral-700 dark:text-neutral-200">
        <div>
          <dt className="text-xs text-neutral-500 dark:text-neutral-400">
            {t("arena.modelA")}
          </dt>
          <dd className="font-medium">{battle.model_a?.display_name}
            {battle.model_a?.configuration && <span className="block break-words text-sm">
              {battle.model_a.configuration.model_id} · {battle.model_a.configuration.skill_name ?? "Baseline"} {battle.model_a.configuration.package_hash?.slice(0,12)} · {battle.model_a.configuration.harness}{scriptCalls(battle.model_a.configuration.script_calls)}
            </span>}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500 dark:text-neutral-400">
            {t("arena.modelB")}
          </dt>
          <dd className="font-medium">{battle.model_b?.display_name}
            {battle.model_b?.configuration && <span className="block break-words text-sm">
              {battle.model_b.configuration.model_id} · {battle.model_b.configuration.skill_name ?? "Baseline"} {battle.model_b.configuration.package_hash?.slice(0,12)} · {battle.model_b.configuration.harness}{scriptCalls(battle.model_b.configuration.script_calls)}
            </span>}
          </dd>
        </div>
      </dl>
      {battle.result && (
        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {t("arena.youVoted", {
            vote: t(`arena.vote.${battle.result}`),
          })}
        </p>
      )}
      {battle.note && (
        <p className="text-sm text-neutral-600 dark:text-neutral-300 border-l-2 border-blue-500 pl-3 whitespace-pre-wrap">
          <span className="font-medium">{t("arena.note.yours")}</span> {battle.note}
        </p>
      )}
      <p className="text-sm text-neutral-500 dark:text-neutral-400">
        {t("arena.nextHint", { context: arenaChallengeType })}
      </p>
    </section>
  );
};

export default BattleReveal;
