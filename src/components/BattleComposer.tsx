import { useEffect, useRef, useState } from "react";
import { ArrowRight, ArrowUp } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useAuth } from "../auth/use-auth-hook";
import { dailyLimitResetOf, openBattleIdOf } from "../api/battles";
import { useBattleQuota, useStartBattle } from "../hooks/useBattles";
import { BATTLE_INPUT_MAX_CHARACTERS } from "../types/battle";
import type { ArenaWording } from "../types/arenaChallenge";
import { BattlesLeft } from "./DailyBattleLimit";
import { battleErrorMessage } from "../utils/battleErrors";

// The textarea grows with its text up to this height, then scrolls.
const MAX_TEXTAREA_HEIGHT_PX = 240;

// Why the composer is locked: the user's Open Battle is still generating, or
// is waiting for their Vote.
export type ComposerLock = "generating" | "ready" | null;

interface BattleComposerProps {
  // The Live Arena Challenge the next Battle is started in, or null when
  // there is none.
  arenaChallengeId: string | null;
  // Words the box: a text to translate, a question, or a text to segment.
  wording: ArenaWording;
  // True when it has Arena Questions: the server picks each Battle's
  // question, so the box becomes a "Next question" button.
  presetQuestions: boolean;
  lock: ComposerLock;
  // True right after the user pressed "Start evaluation" on an Arena
  // Challenge with Arena Questions: the first Battle starts at once, so
  // they land on a question instead of an empty page.
  autoStart?: boolean;
  // Called with the new Battle's id once it is queued. A start refused for
  // the user's Open Battle is left to the Arena page, which shows that Battle
  // only in its own Arena Challenge.
  onStarted: (battleId: string) => void;
}

// The message box at the bottom of the Arena: type a text and press Enter
// (or the send button) to start a Battle. Shift+Enter adds a new line.
// Signed-out visitors get a "Sign in to battle" button instead of send.
// Signed-in users (not admins) see how many Battles they have left today;
// at the Daily Battle Limit sending is disabled until the reset. In an
// Arena Challenge with Arena Questions there is nothing to type: a "Next
// question" button starts a Battle on the question the server picks.
const BattleComposer = ({
  arenaChallengeId,
  wording,
  presetQuestions,
  lock,
  autoStart = false,
  onStarted,
}: BattleComposerProps) => {
  const { t } = useTranslation();
  const context = wording;
  const { isAuthenticated, login } = useAuth();
  const startMutation = useStartBattle();
  const quota = useBattleQuota(isAuthenticated);
  const [text, setText] = useState("");
  // Set once the user has tried to send, so an empty text is flagged then
  // and not on a fresh page.
  const [triedEmpty, setTriedEmpty] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const length = text.length;
  const tooLong = length > BATTLE_INPUT_MAX_CHARACTERS;
  const empty = text.trim() === "";
  const limitReached =
    quota.data !== undefined && !quota.data.exempt && quota.data.remaining === 0;
  const locked = lock !== null || arenaChallengeId === null;
  const canSend =
    !locked && (presetQuestions || !tooLong) && !limitReached && !startMutation.isPending;

  // Grow the textarea with its text.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${Math.min(textarea.scrollHeight, MAX_TEXTAREA_HEIGHT_PX)}px`;
  }, [text]);

  // Once the Open Battle is voted on, the box is ready for the next text,
  // or Next question for the next preset one: focus moves there, so the
  // keyboard (Enter) goes on from the vote.
  useEffect(() => {
    if (lock === null && isAuthenticated) (textareaRef.current ?? nextRef.current)?.focus();
  }, [lock, isAuthenticated]);

  const send = () => {
    if (!isAuthenticated || !canSend || arenaChallengeId === null) return;
    if (!presetQuestions && empty) {
      setTriedEmpty(true);
      return;
    }
    startMutation.mutate(
      presetQuestions
        ? { arena_challenge_id: arenaChallengeId }
        : { arena_challenge_id: arenaChallengeId, input_text: text },
      {
        onSuccess: (started) => {
          setText("");
          setTriedEmpty(false);
          onStarted(started.id);
        },
      }
    );
  };

  // "Start evaluation" starts the first Battle once per Arena Challenge,
  // as if Next question had been pressed.
  const autoStartedFor = useRef<string | null>(null);
  useEffect(() => {
    if (
      autoStart &&
      presetQuestions &&
      isAuthenticated &&
      canSend &&
      arenaChallengeId !== null &&
      autoStartedFor.current !== arenaChallengeId
    ) {
      autoStartedFor.current = arenaChallengeId;
      send();
    }
  });

  const lockHint =
    lock === "generating"
      ? t("arena.waitForTranslations", { context })
      : lock === "ready"
      ? presetQuestions
        ? t("arena.voteToContinuePreset")
        : t("arena.voteToContinue", { context })
      : null;

  // With preset questions the lock hint takes the place of the bar's own
  // line, so a phone keeps one line here instead of two.
  const errors = (
    <>
      {lockHint && !presetQuestions && (
        <p role="status" className="text-sm text-neutral-500 dark:text-neutral-400">
          {lockHint}
        </p>
      )}
      {startMutation.isError &&
        // A 429 is shown by the counter below, once the quota is refreshed,
        // and an Open Battle by the Arena page.
        dailyLimitResetOf(startMutation.error) === null &&
        openBattleIdOf(startMutation.error) === null && (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {battleErrorMessage(startMutation.error, t)}
          </p>
        )}
    </>
  );

  if (presetQuestions) {
    return (
      <form
        className="space-y-2"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        {errors}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-5 pr-2 py-2 shadow-sm">
          <p role="status" className="text-sm text-neutral-600 dark:text-neutral-300">
            {lockHint ?? t("arena.presetHint")}
          </p>
          {isAuthenticated ? (
            <button
              ref={nextRef}
              type="submit"
              className="shrink-0 inline-flex items-center gap-2 h-10 px-5 rounded-full bg-blue-600 text-white text-sm font-medium shadow-sm transition-colors duration-150 hover:bg-blue-700 disabled:bg-neutral-300 disabled:shadow-none dark:disabled:bg-neutral-600 disabled:cursor-not-allowed"
              disabled={!canSend}
            >
              {startMutation.isPending ? t("arena.starting") : t("arena.nextQuestion")}
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              type="button"
              className="shrink-0 h-10 px-4 rounded-full bg-blue-600 text-white text-sm font-medium shadow-sm transition-colors duration-150 hover:bg-blue-700"
              onClick={() => login(false)}
            >
              {t("arena.signInToBattle")}
            </button>
          )}
        </div>
        <div className="px-3 text-xs text-neutral-500 dark:text-neutral-400">
          {quota.data && <BattlesLeft quota={quota.data} />}
        </div>
      </form>
    );
  }

  return (
    <form
      className="space-y-2"
      onSubmit={(event) => {
        event.preventDefault();
        send();
      }}
    >
      {errors}

      {/* The field, not the textarea, shows focus: a soft glow around the whole box. */}
      <div className="flex items-end gap-2 rounded-3xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 pl-5 pr-2 py-2 shadow-sm transition-[border-color,box-shadow] duration-200 hover:border-neutral-300 dark:hover:border-neutral-600 focus-within:border-blue-400 dark:focus-within:border-blue-500 focus-within:shadow-[0_0_0_4px_rgba(59,130,246,0.12)]">
        <label htmlFor="battle-input-text" className="sr-only">
          {t("arena.inputText", { context })}
        </label>
        <textarea
          id="battle-input-text"
          ref={textareaRef}
          rows={1}
          className="flex-1 resize-none border-0 bg-transparent py-2 leading-6 text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 outline-none! shadow-none ring-0 disabled:cursor-not-allowed"
          value={text}
          disabled={locked && isAuthenticated}
          onChange={(event) => {
            setText(event.target.value);
            setTriedEmpty(false);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              send();
            }
          }}
          placeholder={t("arena.inputPlaceholder", { context })}
          aria-describedby="battle-input-counter"
          aria-invalid={tooLong || (empty && triedEmpty)}
        />
        {isAuthenticated ? (
          <button
            type="submit"
            className="shrink-0 inline-flex items-center justify-center w-10 h-10 rounded-full bg-blue-600 text-white shadow-sm transition-colors duration-150 hover:bg-blue-700 disabled:bg-neutral-300 disabled:text-white disabled:shadow-none dark:disabled:bg-neutral-600 disabled:cursor-not-allowed"
            disabled={!canSend}
            aria-label={startMutation.isPending ? t("arena.starting") : t("arena.battle")}
            title={t("arena.battle")}
          >
            <ArrowUp className="w-5 h-5" />
          </button>
        ) : (
          <button
            type="button"
            className="shrink-0 h-10 px-4 rounded-full bg-blue-600 text-white text-sm font-medium shadow-sm transition-colors duration-150 hover:bg-blue-700"
            onClick={() => login(false)}
          >
            {t("arena.signInToBattle")}
          </button>
        )}
      </div>

      {empty && triedEmpty && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {t("arena.emptyText", { context })}
        </p>
      )}
      {tooLong && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {t("arena.tooLong", { max: BATTLE_INPUT_MAX_CHARACTERS })}
        </p>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 px-3 text-xs text-neutral-500 dark:text-neutral-400">
        <div>{quota.data && <BattlesLeft quota={quota.data} />}</div>
        <span
          id="battle-input-counter"
          className={tooLong ? "text-red-600 dark:text-red-400" : undefined}
        >
          {t("arena.counter", { count: length, max: BATTLE_INPUT_MAX_CHARACTERS })}
          {" · "}
          {t("arena.enterHint")}
        </span>
      </div>
    </form>
  );
};

export default BattleComposer;
