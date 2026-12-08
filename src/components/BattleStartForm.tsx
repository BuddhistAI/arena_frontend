import { useState } from "react";
import { Swords } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../auth/use-auth-hook";
import { dailyLimitResetOf, openBattleIdOf } from "../api/battles";
import { useBattleQuota, useStartBattle } from "../hooks/useBattles";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { BATTLE_INPUT_MAX_CHARACTERS } from "../types/battle";
import { getLanguageName } from "../utils/const";
import { BattlesLeft } from "./DailyBattleLimit";

const inputClass =
  "w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const labelClass =
  "block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2";
const buttonClass =
  "inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed";

const language = (code: string) => getLanguageName(code) ?? code;

interface BattleStartFormProps {
  // The Live Arena Challenges a Battle can be started in.
  arenaChallenges: ArenaChallenge[];
  // Called with the new Battle's id once it is queued, or with the user's
  // Open Battle's id when the start is refused for it, to show that one.
  onStarted: (battleId: string) => void;
}

// Pick a Live Arena Challenge, enter a text and press Battle. Signed-out
// visitors see the form with a "Sign in to battle" button instead. Signed-in
// users (not admins) see how many Battles they have left today; at the
// Daily Battle Limit the button is disabled until the reset.
const BattleStartForm = ({ arenaChallenges, onStarted }: BattleStartFormProps) => {
  const { t } = useTranslation();
  const { isAuthenticated, login } = useAuth();
  const startMutation = useStartBattle();
  const quota = useBattleQuota(isAuthenticated);
  const [arenaChallengeId, setArenaChallengeId] = useState("");
  const [text, setText] = useState("");
  // Set once the user has typed or pressed Battle, so an empty text is
  // flagged then and not on a fresh form.
  const [touched, setTouched] = useState(false);

  const selectedId = arenaChallengeId || arenaChallenges[0]?.id || "";
  const length = text.length;
  const tooLong = length > BATTLE_INPUT_MAX_CHARACTERS;
  const empty = text.trim() === "";
  const showEmpty = empty && touched;
  const limitReached =
    quota.data !== undefined && !quota.data.exempt && quota.data.remaining === 0;
  // An empty text does not disable the button: pressing it says why.
  const canPress =
    selectedId !== "" && !tooLong && !limitReached && !startMutation.isPending;

  const start = (event: React.FormEvent) => {
    event.preventDefault();
    setTouched(true);
    if (!canPress || empty) return;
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
          onChange={(event) => setArenaChallengeId(event.target.value)}
        >
          {arenaChallenges.map((arenaChallenge) => (
            <option key={arenaChallenge.id} value={arenaChallenge.id}>
              {arenaChallenge.name} ({language(arenaChallenge.source_language)} →{" "}
              {language(arenaChallenge.target_language)})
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
          onChange={(event) => {
            setText(event.target.value);
            setTouched(true);
          }}
          placeholder={t("zeroShotArena.inputPlaceholder")}
          aria-describedby="battle-input-counter"
          aria-invalid={tooLong || showEmpty}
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
        {showEmpty && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {t("zeroShotArena.emptyText")}
          </p>
        )}
        {tooLong && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {t("zeroShotArena.tooLong", { max: BATTLE_INPUT_MAX_CHARACTERS })}
          </p>
        )}
      </div>

      {startMutation.isError &&
        // A 429 is shown by the counter below, once the quota is refreshed.
        dailyLimitResetOf(startMutation.error) === null && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {startMutation.error.message}
        </p>
      )}

      {isAuthenticated ? (
        <div className="space-y-2">
          <button type="submit" className={buttonClass} disabled={!canPress}>
            <Swords className="w-4 h-4" />
            {startMutation.isPending
              ? t("zeroShotArena.starting")
              : t("zeroShotArena.battle")}
          </button>
          {quota.data && <BattlesLeft quota={quota.data} />}
        </div>
      ) : (
        <button type="button" className={buttonClass} onClick={() => login(false)}>
          {t("zeroShotArena.signInToBattle")}
        </button>
      )}
    </form>
  );
};

export default BattleStartForm;
