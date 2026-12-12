import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useBattle } from "../hooks/useBattles";
import BattleReveal from "./BattleReveal";
import BattleVoting from "./BattleVoting";
import FailedBattle from "./FailedBattle";
import MarkdownText from "./MarkdownText";
import type { ArenaChallengeType } from "../types/arenaChallenge";

const outputCardClass =
  "rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 p-4 space-y-2";

const Output = ({ label, output }: { label: string; output: string | null }) => (
  <section className={outputCardClass}>
    <h3 className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
      {label}
    </h3>
    {output === null ? (
      <div aria-hidden className="space-y-2 animate-pulse">
        <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-700 w-11/12" />
        <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-700 w-9/12" />
        <div className="h-3 rounded bg-neutral-200 dark:bg-neutral-700 w-10/12" />
      </div>
    ) : (
      <MarkdownText text={output} />
    )}
  </section>
);

interface BattleViewProps {
  battleId: string;
  // The Arena Challenge's name and language pair, shown under the text.
  arenaChallengeLabel: string | null;
  // Its type, which words the Battle: translations, or answers.
  arenaChallengeType: ArenaChallengeType;
  onStarted: (battleId: string) => void;
}

// One Battle in the Arena's thread, as its starter sees it: their text as a
// message, then Model A and Model B side by side. While it generates (polled
// every 2 seconds) both sides show a placeholder; once ready, the four Votes
// follow; once voted, which model was A and which was B. A Failed Battle
// offers to start another; onStarted gets the new Battle's id.
const BattleView = ({
  battleId,
  arenaChallengeLabel,
  arenaChallengeType,
  onStarted,
}: BattleViewProps) => {
  const { t } = useTranslation();
  const battle = useBattle(battleId);

  if (battle.isError) {
    return (
      <p role="alert" className="text-sm text-red-600 dark:text-red-400">
        {battle.error.message}
      </p>
    );
  }
  if (battle.data === undefined) {
    return (
      <div role="status" className="flex items-center gap-2 text-neutral-500 dark:text-neutral-400">
        <Loader2 className="w-4 h-4 animate-spin" />
        {t("arena.loadingBattle")}
      </div>
    );
  }

  const data = battle.data;
  return (
    <article className="space-y-4">
      <div className="flex flex-col items-end gap-1">
        {data.question_number !== null && (
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
            {t("arena.questionNumber", { number: data.question_number })}
          </span>
        )}
        <div className="max-w-[85%] rounded-2xl rounded-br-md bg-blue-600 px-4 py-2.5 text-white whitespace-pre-wrap">
          {data.input_text}
        </div>
        {arenaChallengeLabel && (
          <span className="text-xs text-neutral-500 dark:text-neutral-400">
            {arenaChallengeLabel}
          </span>
        )}
      </div>

      {data.status === "failed" ? (
        <FailedBattle battle={data} onStarted={onStarted} />
      ) : (
        <>
          {data.status === "generating" && (
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400"
            >
              <Loader2 className="w-4 h-4 animate-spin" />
              {t("arena.generating", { context: arenaChallengeType })}
            </p>
          )}
          <div className="grid gap-4 md:grid-cols-2">
            <Output label={t("arena.modelA")} output={data.output_a} />
            <Output label={t("arena.modelB")} output={data.output_b} />
          </div>
          {data.status === "ready" && (
            <BattleVoting battleId={battleId} arenaChallengeType={arenaChallengeType} />
          )}
          {data.status === "voted" && (
            <BattleReveal battle={data} arenaChallengeType={arenaChallengeType} />
          )}
        </>
      )}
    </article>
  );
};

export default BattleView;
