import { useCallback, useEffect, useState } from "react";
import { battleErrorMessage } from "../utils/battleErrors";
import { Check, Keyboard, NotebookPen, SkipForward } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSkipBattle, useStartBattle, useVoteOnBattle } from "../hooks/useBattles";
import type { VoteResult } from "../types/battle";
import type { ArenaWording } from "../types/arenaChallenge";
import BattleNoteDialog from "./BattleNoteDialog";

const RESULTS: VoteResult[] = ["a", "b", "draw", "both_worst"];

// What a good response does, by the kind of work, in the order it matters.
const GUIDE_POINTS: Record<ArenaWording, readonly string[]> = {
  translation: ["faithful", "terms", "readable"],
  question_answer: ["accurate", "answers", "clear"],
  segmentation: ["complete", "stanzas", "phrases", "separate"],
};

// The guide is open until the evaluator has seen it once for this kind of
// work; after that it stays folded, one click away.
const guideSeenKey = (wording: ArenaWording) => `arena.judgingGuideSeen.${wording}`;
const guideSeen = (wording: ArenaWording) => {
  try {
    return window.localStorage.getItem(guideSeenKey(wording)) === "1";
  } catch {
    return false;
  }
};

// "How to judge": what makes one response better than the other, for this
// kind of work. The same words for every evaluation of that kind.
const JudgingGuide = ({ wording }: { wording: ArenaWording }) => {
  const { t } = useTranslation();
  const [open] = useState(() => !guideSeen(wording));
  useEffect(() => {
    try {
      window.localStorage.setItem(guideSeenKey(wording), "1");
    } catch {
      // Private mode: the guide simply opens again next time.
    }
  }, [wording]);
  return (
    <details open={open} className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-4 py-2 text-sm text-neutral-700 dark:text-neutral-300">
      <summary className="cursor-pointer font-medium text-neutral-900 dark:text-neutral-100">
        {t("arena.judgingGuide.title")}
      </summary>
      <p className="mt-2">{t(`arena.judgingGuide.${wording}.intro`)}</p>
      <ul className="mt-1 ml-5 list-disc space-y-0.5">
        {GUIDE_POINTS[wording].map((point) => (
          <li key={point}>{t(`arena.judgingGuide.${wording}.${point}`)}</li>
        ))}
      </ul>
      <p className="mt-2 mb-1 text-neutral-600 dark:text-neutral-400">{t("arena.judgingGuide.unsure")}</p>
    </details>
  );
};

const voteButtonClass =
  "group flex items-center justify-between gap-3 px-4 py-3 rounded-xl border text-left font-medium disabled:opacity-50 disabled:cursor-not-allowed";
const unchosenClass =
  "border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100 hover:bg-blue-50 hover:border-blue-500 dark:hover:bg-neutral-700 disabled:hover:bg-white disabled:hover:border-neutral-300 dark:disabled:hover:bg-neutral-800";
const chosenClass =
  "border-blue-600 bg-blue-50 text-blue-900 ring-2 ring-blue-600 dark:bg-blue-950/40 dark:text-blue-100";

const linkButtonClass =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-100 dark:hover:bg-neutral-700 disabled:opacity-50";

// Typing in a field or a dialog must not vote.
const typingIn = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
    target.closest('[role="dialog"]') !== null);

interface BattleVotingProps {
  battleId: string;
  arenaChallengeId: string;
  wording: ArenaWording;
  // False while the Battle generates: the note and Skip work, voting waits.
  ready: boolean;
  // In an Arena Challenge with preset questions, a Skip starts the next one.
  presetQuestions: boolean;
  // While a note on a response is unsaved, voting and Skip wait for it: no
  // note can be added after them.
  unsavedNote: boolean;
  onStarted: (battleId: string) => void;
}

// "Which response is better?": four Votes, an optional note sent with the
// Vote or Skip, and Skip, which moves on without voting. No Rating moves on
// a Skip. A Vote is chosen first (a click, or keys 1–4 once ready) and
// sent only with "Submit vote" (or Enter), so a stray key or click while
// reading never casts one: a cast Vote reveals the models and cannot be
// taken back. Esc, or choosing it again, clears the choice.
const BattleVoting = ({
  battleId,
  arenaChallengeId,
  wording,
  ready,
  presetQuestions,
  unsavedNote,
  onStarted,
}: BattleVotingProps) => {
  const { t } = useTranslation();
  const voteMutation = useVoteOnBattle(battleId);
  const skipMutation = useSkipBattle(battleId);
  const startMutation = useStartBattle();
  const [note, setNote] = useState("");
  const [chosen, setChosen] = useState<VoteResult | null>(null);
  const [noting, setNoting] = useState(false);
  const closeNote = useCallback(() => setNoting(false), []);
  const busy = voteMutation.isPending || skipMutation.isPending || startMutation.isPending;

  const choose = (result: VoteResult) => setChosen((current) => (current === result ? null : result));
  const submit = () => {
    if (chosen !== null) voteMutation.mutate({ result: chosen, note: note || undefined });
  };
  const skip = () =>
    skipMutation.mutate(note || undefined, {
      onSuccess: () => {
        if (presetQuestions)
          startMutation.mutate(
            { arena_challenge_id: arenaChallengeId },
            { onSuccess: (started) => onStarted(started.id) }
          );
      },
    });

  useEffect(() => {
    if (!ready || noting || busy || unsavedNote) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.altKey || event.ctrlKey || event.metaKey || typingIn(event.target)) return;
      if (event.key === "Escape" && chosen !== null) {
        event.preventDefault();
        setChosen(null);
        return;
      }
      if (event.key === "Enter" && chosen !== null) {
        // Enter on another focused button (Skip, Add note, Submit vote)
        // clicks that button; on a Vote button, or anywhere else, it sends
        // the chosen Vote instead of choosing again.
        if (event.target instanceof HTMLButtonElement && !event.target.dataset.vote) return;
        event.preventDefault();
        voteMutation.mutate({ result: chosen, note: note || undefined });
        return;
      }
      const result = RESULTS[Number(event.key) - 1];
      if (result) {
        event.preventDefault();
        setChosen((current) => (current === result ? null : result));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, noting, busy, unsavedNote, note, chosen, voteMutation]);

  const error = voteMutation.error ?? skipMutation.error ?? startMutation.error;

  return (
    <section className="rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800/60 p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="font-serif text-lg text-neutral-900 dark:text-neutral-100">
          {t("arena.votePrompt", { context: wording })}
        </h3>
        <div className="flex items-center gap-1">
          <button
            type="button"
            className={linkButtonClass}
            disabled={busy}
            onClick={() => setNoting(true)}
          >
            <NotebookPen aria-hidden className="w-4 h-4" />
            {note ? t("arena.note.edit") : t("arena.note.add")}
            {note && <span aria-hidden className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
          </button>
          <button type="button" className={linkButtonClass} disabled={busy || unsavedNote} onClick={skip}>
            <SkipForward aria-hidden className="w-4 h-4" />
            {t("arena.skip")}
          </button>
        </div>
      </div>

      <JudgingGuide wording={wording} />

      {note && (
        <p className="text-sm text-neutral-600 dark:text-neutral-300 border-l-2 border-blue-500 pl-3 whitespace-pre-wrap line-clamp-3">
          {note}
        </p>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
        {RESULTS.map((result, index) => (
          <button
            key={result}
            type="button"
            data-vote={result}
            aria-pressed={chosen === result}
            className={`${voteButtonClass} ${chosen === result ? chosenClass : unchosenClass}`}
            disabled={!ready || busy || unsavedNote}
            onClick={() => choose(result)}
          >
            <span className="flex flex-col gap-0.5">
              <span className="flex items-center gap-1.5">
                {chosen === result && <Check aria-hidden className="w-4 h-4" />}
                {t(`arena.vote.${result}`)}
              </span>
              {(result === "draw" || result === "both_worst") && (
                <>
                  {" "}
                  <span className="text-xs font-normal text-neutral-500 dark:text-neutral-400">
                    {t(`arena.voteMeaning.${result}`)}
                  </span>
                </>
              )}
            </span>
            <kbd className="shrink-0 min-w-6 px-1.5 py-0.5 rounded-md border border-neutral-300 dark:border-neutral-600 text-xs font-mono text-neutral-500 dark:text-neutral-400 text-center">
              {index + 1}
            </kbd>
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-neutral-600 dark:text-neutral-300">
          {t("arena.voteFinal")}
          <span
            tabIndex={0}
            title={t("arena.voteKeys")}
            className="relative inline-flex items-center text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
          >
            <Keyboard aria-hidden className="w-4 h-4" />
            <span className="sr-only">{t("arena.voteKeys")}</span>
          </span>
        </p>
        <button
          type="button"
          className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-neutral-800"
          disabled={chosen === null || !ready || busy || unsavedNote}
          onClick={submit}
        >
          {t("arena.submitVote")}
        </button>
      </div>

      {unsavedNote && (
        <p role="status" className="text-sm text-amber-700 dark:text-amber-400">
          {t("arena.responseNote.finishFirst")}
        </p>
      )}
      {voteMutation.isPending && (
        <p role="status" className="text-sm text-neutral-500 dark:text-neutral-400">
          {t("arena.voting")}
        </p>
      )}
      {(skipMutation.isPending || startMutation.isPending) && (
        <p role="status" className="text-sm text-neutral-500 dark:text-neutral-400">
          {t("arena.skipping")}
        </p>
      )}
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {battleErrorMessage(error, t)}
        </p>
      )}

      {noting && (
        <BattleNoteDialog note={note} onSave={setNote} onClose={closeNote} />
      )}
    </section>
  );
};

export default BattleVoting;
