import { useCallback, useEffect, useState } from "react";
import { NotebookPen, SkipForward } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSkipBattle, useStartBattle, useVoteOnBattle } from "../hooks/useBattles";
import type { VoteResult } from "../types/battle";
import type { ArenaWording } from "../types/arenaChallenge";
import BattleNoteDialog from "./BattleNoteDialog";

const RESULTS: VoteResult[] = ["a", "b", "draw", "both_worst"];

const voteButtonClass =
  "group flex items-center justify-between gap-3 px-4 py-3 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-left text-neutral-800 dark:text-neutral-100 font-medium hover:bg-blue-50 hover:border-blue-500 dark:hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-white disabled:hover:border-neutral-300 dark:disabled:hover:bg-neutral-800";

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

// "Which response is better?": four Votes (keys 1–4 once ready), an
// optional note sent with the Vote or Skip, and Skip, which moves on
// without voting. No Rating moves on a Skip.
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
  const [noting, setNoting] = useState(false);
  const closeNote = useCallback(() => setNoting(false), []);
  const busy = voteMutation.isPending || skipMutation.isPending || startMutation.isPending;

  const vote = (result: VoteResult) => voteMutation.mutate({ result, note: note || undefined });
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
      const result = RESULTS[Number(event.key) - 1];
      if (result) {
        event.preventDefault();
        voteMutation.mutate({ result, note: note || undefined });
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [ready, noting, busy, unsavedNote, note, voteMutation]);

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

      {wording === "segmentation" && (
        <div className="text-sm text-neutral-700 dark:text-neutral-300">
          <p>{t("arena.segmentationGuide.intro")}</p>
          <ul className="mt-1 ml-5 list-disc space-y-0.5">
            {(["complete", "stanzas", "phrases", "separate"] as const).map((point) => (
              <li key={point}>{t(`arena.segmentationGuide.${point}`)}</li>
            ))}
          </ul>
        </div>
      )}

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
            className={voteButtonClass}
            disabled={!ready || busy || unsavedNote}
            onClick={() => vote(result)}
          >
            <span>{t(`arena.vote.${result}`)}</span>
            <kbd className="shrink-0 min-w-6 px-1.5 py-0.5 rounded-md border border-neutral-300 dark:border-neutral-600 text-xs font-mono text-neutral-500 dark:text-neutral-400 text-center">
              {index + 1}
            </kbd>
          </button>
        ))}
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
          {error.message}
        </p>
      )}

      {noting && (
        <BattleNoteDialog note={note} onSave={setNote} onClose={closeNote} />
      )}
    </section>
  );
};

export default BattleVoting;
