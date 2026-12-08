import { RotateCcw } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useStartBattle } from "../hooks/useBattles";
import type { Battle } from "../types/battle";

const buttonClass =
  "inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed";

interface FailedBattleProps {
  battle: Battle;
  // Called with the new Battle's id once it is queued.
  onStarted: (battleId: string) => void;
}

// A Failed Battle: it cannot be voted on and does not count toward the
// Daily Battle Limit, so the user can start another straight away, here
// with the same Arena Challenge and text, or with the form above.
const FailedBattle = ({ battle, onStarted }: FailedBattleProps) => {
  const { t } = useTranslation();
  const startMutation = useStartBattle();

  const tryAgain = () =>
    startMutation.mutate(
      { arena_challenge_id: battle.arena_challenge_id, input_text: battle.input_text },
      { onSuccess: (started) => onStarted(started.id) }
    );

  return (
    <div className="space-y-3">
      <p role="alert" className="text-sm text-red-600 dark:text-red-400">
        {t("zeroShotArena.failed")}
      </p>
      {startMutation.isError && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {startMutation.error.message}
        </p>
      )}
      <button
        type="button"
        className={buttonClass}
        onClick={tryAgain}
        disabled={startMutation.isPending}
      >
        <RotateCcw className="w-4 h-4" />
        {startMutation.isPending
          ? t("zeroShotArena.starting")
          : t("zeroShotArena.tryAgain")}
      </button>
    </div>
  );
};

export default FailedBattle;
