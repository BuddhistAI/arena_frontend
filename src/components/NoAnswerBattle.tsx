import { useEffect, useRef } from "react";
import { ArrowRight, Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { dailyLimitResetOf } from "../api/battles";
import { useRefreshQuotaAfterFailure, useStartBattle } from "../hooks/useBattles";
import type { Battle } from "../types/battle";
import { DailyLimitReached } from "./DailyBattleLimit";
import { ui } from "./ui/styles";

interface NoAnswerBattleProps {
  battle: Battle;
  // Whether the Arena Challenge has preset questions: the next one then
  // starts by itself.
  presetQuestions: boolean;
  onStarted: (battleId: string) => void;
}

// A Battle decided without its starter: a model gave no visible answer, even
// when asked again, so it lost (both are poor if neither answered). Nobody is
// asked to vote on nothing, and it does not count toward the Daily Battle
// Limit. With preset questions the next one starts at once; otherwise the
// user can try the same text again.
const NoAnswerBattle = ({ battle, presetQuestions, onStarted }: NoAnswerBattleProps) => {
  const { t } = useTranslation();
  const startMutation = useStartBattle();
  useRefreshQuotaAfterFailure(battle.id);
  const limitResetsAt = startMutation.isError ? dailyLimitResetOf(startMutation.error) : null;
  const both = battle.result === "both_worst";

  const start = () =>
    startMutation.mutate(
      presetQuestions
        ? { arena_challenge_id: battle.arena_challenge_id }
        : { arena_challenge_id: battle.arena_challenge_id, input_text: battle.input_text },
      { onSuccess: (started) => onStarted(started.id) }
    );

  // Once per Battle, even when React runs effects twice in development.
  const startedFor = useRef<string | null>(null);
  useEffect(() => {
    if (!presetQuestions || startedFor.current === battle.id) return;
    startedFor.current = battle.id;
    start();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [battle.id, presetQuestions]);

  return (
    <div className="space-y-3 rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 p-4 sm:p-5">
      <p role="status" className="text-sm text-neutral-700 dark:text-neutral-200">
        {t(both ? "arena.noAnswer.both" : "arena.noAnswer.one")}
      </p>
      {limitResetsAt ? (
        <DailyLimitReached resetsAt={limitResetsAt} />
      ) : (
        startMutation.isError && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {startMutation.error.message}
          </p>
        )
      )}
      {startMutation.isPending ? (
        <p className="flex items-center gap-2 text-sm text-neutral-500 dark:text-neutral-400">
          <Loader2 aria-hidden className="w-4 h-4 animate-spin" />
          {t("arena.starting")}
        </p>
      ) : (
        (!presetQuestions || startMutation.isError) && (
          <button type="button" className={ui.primary} onClick={start}>
            {presetQuestions ? t("arena.nextQuestion") : t("arena.tryAgain")}
            <ArrowRight aria-hidden className="w-4 h-4" />
          </button>
        )
      )}
    </div>
  );
};

export default NoAnswerBattle;
