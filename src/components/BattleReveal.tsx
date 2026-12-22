import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import type { Battle } from "../types/battle";
import type { ArenaWording } from "../types/arenaChallenge";
import { useCurrentUser } from "../hooks/useUsers";

const scriptCalls = (t: TFunction, count?: number) =>
  count === undefined
    ? ""
    : ` · ${count ? t("ui.configuration.scriptCalls", { times: count }) : t("ui.configuration.noScriptCalls")}`;

// After the Vote: which Arena Model was A and which was B. The next Battle
// starts from the message box, or with Next question where the Arena
// Challenge has preset questions. Rating changes are never shown. How each
// model was set up (model id, skill, package, harness) is for admins: an
// evaluator gets the names only, which is all they need and keeps the next
// comparisons blind.
const BattleReveal = ({
  battle,
  wording,
  presetQuestions = false,
}: {
  battle: Battle;
  wording: ArenaWording;
  presetQuestions?: boolean;
}) => {
  const { t } = useTranslation();
  const me = useCurrentUser();
  const showSetup = me.data?.data?.role === "admin";
  if (battle.status !== "voted") return null;

  return (
    <section className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 p-4 sm:p-5 space-y-3">
      <h3 className="font-serif text-lg text-neutral-900 dark:text-neutral-100">
        {t("arena.revealTitle")}
      </h3>
      {battle.names_hidden ? <p className="text-sm text-neutral-700 dark:text-neutral-200">{t("papers.answers.namesLater")}</p> : <dl className="grid gap-2 md:grid-cols-2 text-neutral-700 dark:text-neutral-200">
        <div>
          <dt className="text-xs text-neutral-500 dark:text-neutral-400">
            {t("arena.battlePage.responseA")}
          </dt>
          <dd className="font-medium">{battle.model_a?.display_name}
            {showSetup && battle.model_a?.configuration && <span className="block break-words text-sm">
              {battle.model_a.configuration.model_id} · {battle.model_a.configuration.skill_name ?? t("ui.configuration.baseline")} {battle.model_a.configuration.package_hash?.slice(0,12)} · {battle.model_a.configuration.harness}{scriptCalls(t, battle.model_a.configuration.script_calls)}
            </span>}
          </dd>
        </div>
        <div>
          <dt className="text-xs text-neutral-500 dark:text-neutral-400">
            {t("arena.battlePage.responseB")}
          </dt>
          <dd className="font-medium">{battle.model_b?.display_name}
            {showSetup && battle.model_b?.configuration && <span className="block break-words text-sm">
              {battle.model_b.configuration.model_id} · {battle.model_b.configuration.skill_name ?? t("ui.configuration.baseline")} {battle.model_b.configuration.package_hash?.slice(0,12)} · {battle.model_b.configuration.harness}{scriptCalls(t, battle.model_b.configuration.script_calls)}
            </span>}
          </dd>
        </div>
      </dl>}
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
        {presetQuestions ? t("arena.nextHintPreset") : t("arena.nextHint", { context: wording })}
      </p>
    </section>
  );
};

export default BattleReveal;
