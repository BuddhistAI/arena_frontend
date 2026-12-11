import { useTranslation } from "react-i18next";
import { useVoteOnBattle } from "../hooks/useBattles";
import type { VoteResult } from "../types/battle";
import type { ArenaChallengeType } from "../types/arenaChallenge";

const RESULTS: VoteResult[] = ["a", "b", "draw", "both_worst"];

const buttonClass =
  "px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100 font-medium hover:bg-blue-50 hover:border-blue-500 dark:hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed";

// The four Votes on a ready Battle. One click votes; there is no skip, so
// "Tie" and "Both bad" are the way out of a Battle the user does not like.
const BattleVoting = ({
  battleId,
  arenaChallengeType,
}: {
  battleId: string;
  arenaChallengeType: ArenaChallengeType;
}) => {
  const { t } = useTranslation();
  const voteMutation = useVoteOnBattle(battleId);

  return (
    <section className="space-y-3">
      <h3 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
        {t("arena.votePrompt", { context: arenaChallengeType })}
      </h3>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {RESULTS.map((result) => (
          <button
            key={result}
            type="button"
            className={buttonClass}
            disabled={voteMutation.isPending}
            onClick={() => voteMutation.mutate(result)}
          >
            {t(`arena.vote.${result}`)}
          </button>
        ))}
      </div>
      {voteMutation.isPending && (
        <p role="status" className="text-sm text-neutral-500 dark:text-neutral-400">
          {t("arena.voting")}
        </p>
      )}
      {voteMutation.isError && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {voteMutation.error.message}
        </p>
      )}
    </section>
  );
};

export default BattleVoting;
