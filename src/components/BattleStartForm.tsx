import { useState } from "react";
import { Swords } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../auth/use-auth-hook";
import { openBattleIdOf } from "../api/battles";
import { useStartBattle } from "../hooks/useBattles";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { BATTLE_INPUT_MAX_CHARACTERS } from "../types/battle";
import { getLanguageName } from "../utils/const";

const inputClass =
  "w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const labelClass =
  "block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2";
const buttonClass =
  "inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed";

const language = (code: string) => getLanguageName(code) ?? code;

interface BattleStartFormProps {
  // The Live Arena Challenges a Battle can be started in.
  challenges: ArenaChallenge[];
  // Called with the new Battle's id once it is queued, or with the user's
  // Open Battle's id when the start is refused for it, to show that one.
  onStarted: (battleId: string) => void;
}

// Pick a Live Arena Challenge, enter a text and press Battle. Signed-out
// visitors see the form with a "Sign in to battle" button instead.
const BattleStartForm = ({ challenges, onStarted }: BattleStartFormProps) => {
  const { t } = useTranslation();
  const { isAuthenticated, login } = useAuth();
  const startMutation = useStartBattle();
  const [challengeId, setChallengeId] = useState("");
  const [text, setText] = useState("");

  const selectedId = challengeId || challenges[0]?.id || "";
  const length = text.length;
  const tooLong = length > BATTLE_INPUT_MAX_CHARACTERS;
  const empty = text.trim() === "";
  const canStart =
    selectedId !== "" && !empty && !tooLong && !startMutation.isPending;

  const start = (event: React.FormEvent) => {
    event.preventDefault();
    if (!canStart) return;
    startMutation.mutate(
      { arena_challenge_id: selectedId, input_text: text },
      {
        onSuccess: (started) => onStarted(started.id),
        onError: (error) => {
          const openBattleId = openBattleIdOf(error);
          if (openBattleId) onStarted(openBattleId);
        },
      }
    );
  };

  return (
    <form onSubmit={start} className="space-y-4">
      <div>
        <label htmlFor="battle-arena-challenge" className={labelClass}>
          {t("zeroShotArena.arenaChallenge")}
        </label>
        <select
          id="battle-arena-challenge"
          className={inputClass}
          value={selectedId}
          onChange={(event) => setChallengeId(event.target.value)}
        >
          {challenges.map((challenge) => (
            <option key={challenge.id} value={challenge.id}>
              {challenge.name} ({language(challenge.source_language)} →{" "}
              {language(challenge.target_language)})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="battle-input-text" className={labelClass}>
          {t("zeroShotArena.inputText")}
        </label>
        <textarea
          id="battle-input-text"
          className={`${inputClass} min-h-32`}
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder={t("zeroShotArena.inputPlaceholder")}
          aria-describedby="battle-input-counter"
          aria-invalid={tooLong}
        />
        <p
          id="battle-input-counter"
          className={`mt-1 text-xs text-right ${
            tooLong
              ? "text-red-600 dark:text-red-400"
              : "text-neutral-500 dark:text-neutral-400"
          }`}
        >
          {t("zeroShotArena.counter", {
            count: length,
            max: BATTLE_INPUT_MAX_CHARACTERS,
          })}
        </p>
        {tooLong && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {t("zeroShotArena.tooLong", { max: BATTLE_INPUT_MAX_CHARACTERS })}
          </p>
        )}
      </div>

      {startMutation.isError && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {startMutation.error.message}
        </p>
      )}

      {isAuthenticated ? (
        <button type="submit" className={buttonClass} disabled={!canStart}>
          <Swords className="w-4 h-4" />
          {startMutation.isPending
            ? t("zeroShotArena.starting")
            : t("zeroShotArena.battle")}
        </button>
      ) : (
        <button type="button" className={buttonClass} onClick={() => login(false)}>
          {t("zeroShotArena.signInToBattle")}
        </button>
      )}
    </form>
  );
};

export default BattleStartForm;
