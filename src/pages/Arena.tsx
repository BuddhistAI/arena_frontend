import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Swords, X } from "lucide-react";
import ArenaAccessBadge from "../components/ArenaAccessBadge";
import ArenaChallengeGrid from "../components/ArenaChallengeGrid";
import BattleComposer, { type ComposerLock } from "../components/BattleComposer";
import BattleView from "../components/BattleView";
import { useArenaChallenges } from "../hooks/useArenaChallenges";
import { useBattle, useResumeOpenBattle } from "../hooks/useBattles";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { arenaChallengeSummary } from "../utils/arena";

// Human Eval at /arena. It opens on "My evaluations": a card for every Arena
// Challenge the user may battle in. "Start evaluation" opens that Arena
// Challenge (?arena=) as a chat: type a text at the bottom, or press Next
// question where it has preset questions, and each Battle joins the thread
// in between. The current Battle's id is kept in the URL (?battle=), so a
// refresh comes back to it; without one, the page opens the user's Open
// Battle, if any. The Arena Leaderboards are on the Leaderboards page.
const Arena = () => {
  const { t } = useTranslation();
  const arenaChallenges = useArenaChallenges();
  const [searchParams, setSearchParams] = useSearchParams();
  const battleId = searchParams.get("battle");
  const arenaId = searchParams.get("arena");
  // The Battles shown in this visit, oldest first; the last is the current.
  const [thread, setThread] = useState<string[]>(() => (battleId ? [battleId] : []));
  const endRef = useRef<HTMLDivElement>(null);

  // A Battle id in the URL (a refresh, the back button, a resumed Open
  // Battle) joins the thread.
  useEffect(() => {
    if (battleId)
      setThread((ids) => (ids.includes(battleId) ? ids : [...ids, battleId]));
  }, [battleId]);

  // A Battle's id joins the URL next to its Arena Challenge's.
  const withBattle = useCallback(
    (id: string, replace: boolean) =>
      setSearchParams(
        (params) => {
          const next = new URLSearchParams(params);
          next.set("battle", id);
          return next;
        },
        { replace }
      ),
    [setSearchParams]
  );
  const show = useCallback((id: string) => withBattle(id, false), [withBattle]);
  const resume = useCallback((id: string) => withBattle(id, true), [withBattle]);
  // The Arena Challenge whose "Start evaluation" was just pressed: its
  // first Battle starts at once (where it has preset questions).
  const [startingId, setStartingId] = useState<string | null>(null);
  const open = (id: string) => {
    setThread([]);
    setStartingId(id);
    setSearchParams({ arena: id });
  };
  const backToAll = () => {
    setThread([]);
    setStartingId(null);
    setSearchParams({});
  };
  useResumeOpenBattle(battleId !== null, resume);

  const currentId = thread.length > 0 ? thread[thread.length - 1] : null;
  const current = useBattle(currentId);
  const currentStatus = current.data?.status;
  const lock: ComposerLock =
    currentId !== null && (currentStatus === undefined || currentStatus === "generating")
      ? "generating"
      : currentStatus === "ready"
      ? "ready"
      : null;

  const all = arenaChallenges.data ?? [];
  // The ones the user may battle in: an Arena Challenge restricted to its
  // Arena Evaluators is shown only to them (and admins). Live before
  // Closed, and assigned ones first, so an evaluator lands on their work.
  const mine = all
    .filter((arenaChallenge) => arenaChallenge.can_battle)
    .sort(
      (a, b) =>
        Number(b.status === "live") - Number(a.status === "live") ||
        Number(b.access === "evaluators") - Number(a.access === "evaluators")
    );
  const live = mine.filter((arenaChallenge) => arenaChallenge.status === "live");
  // The open Arena Challenge: the one in the URL, else the current Battle's
  // while it is Live.
  const selected =
    live.find((arenaChallenge) => arenaChallenge.id === arenaId) ??
    (battleId
      ? live.find((arenaChallenge) => arenaChallenge.id === current.data?.arena_challenge_id)
      : undefined) ??
    null;
  const inArena = selected !== null || battleId !== null;

  const arenaChallengeOf = (arenaChallengeId: string | undefined) =>
    all.find((candidate) => candidate.id === arenaChallengeId);
  // The wording follows the selected Arena Challenge's type.
  const context = selected?.type;

  // Keep the newest message in view as Battles start, generate and are voted.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread.length, currentStatus]);

  if (!inArena) {
    return (
      <div className="max-w-5xl mx-auto px-4 lg:px-6 py-8 lg:py-10">
        <h1 className="font-serif text-3xl sm:text-4xl text-neutral-900 dark:text-neutral-100">
          {t("arena.cards.title")}
        </h1>
        <p className="mt-2 mb-8 text-neutral-600 dark:text-neutral-400">
          {t("arena.cards.subtitle")}
        </p>
        {arenaChallenges.isLoading ? (
          <p className="text-neutral-500 dark:text-neutral-400">
            {t("arena.loadingArenaChallenges")}
          </p>
        ) : arenaChallenges.isError ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {arenaChallenges.error.message}
          </p>
        ) : mine.length === 0 ? (
          <p className="text-neutral-600 dark:text-neutral-400">{t("arena.noLiveArenaChallenges")}</p>
        ) : (
          <ArenaChallengeGrid arenaChallenges={mine} onStart={open} />
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-col h-[calc(100dvh-4rem)] lg:h-dvh">
      <header className="shrink-0 border-b border-neutral-200 dark:border-neutral-700 px-4 lg:px-6 py-3">
        <div className="max-w-5xl mx-auto flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h1 className="font-serif text-xl text-neutral-900 dark:text-neutral-100 truncate">
                {selected?.name ?? t("arena.cards.title")}
              </h1>
              {selected && <ArenaAccessBadge access={selected.access} />}
            </div>
            {selected && (
              <p className="text-xs text-neutral-500 dark:text-neutral-400">
                {selected.question_count > 0
                  ? t("arena.cards.questions", { count: selected.question_count })
                  : arenaChallengeSummary(selected, t)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={backToAll}
            aria-label={t("arena.battlePage.closeArena")}
            title={t("arena.battlePage.closeArena")}
            className="shrink-0 p-2 rounded-full text-neutral-500 hover:bg-neutral-100 hover:text-neutral-900 dark:hover:bg-neutral-800 dark:hover:text-neutral-100"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-5xl mx-auto px-4 lg:px-6 py-6 space-y-12">
          {arenaChallenges.isLoading ? (
            <p className="text-neutral-500 dark:text-neutral-400">
              {t("arena.loadingArenaChallenges")}
            </p>
          ) : arenaChallenges.isError ? (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {arenaChallenges.error.message}
            </p>
          ) : thread.length === 0 ? (
            <div className="flex flex-col items-center text-center gap-3 pt-16 lg:pt-24">
              <div className="w-12 h-12 rounded-full bg-blue-50 dark:bg-neutral-800 flex items-center justify-center">
                <Swords className="w-6 h-6 text-blue-600 dark:text-blue-400" />
              </div>
              <h2 className="text-xl font-semibold text-neutral-900 dark:text-neutral-100">
                {t("arena.emptyTitle", { context })}
              </h2>
              <p className="max-w-md text-neutral-600 dark:text-neutral-400">
                {selected?.description || t("arena.subtitle", { context })}
              </p>
            </div>
          ) : (
            thread.map((id) => (
              <ThreadBattle
                key={id}
                battleId={id}
                arenaChallengeOf={arenaChallengeOf}
                onStarted={show}
              />
            ))
          )}
          <div ref={endRef} />
        </div>
      </div>

      <div className="shrink-0 border-t border-neutral-200 dark:border-neutral-700 px-4 lg:px-6 py-3">
        <div className="max-w-5xl mx-auto">
          <BattleComposer
            arenaChallengeId={selected?.id ?? null}
            arenaChallengeType={selected?.type ?? "translation"}
            presetQuestions={(selected?.question_count ?? 0) > 0}
            lock={lock}
            autoStart={
              startingId !== null && startingId === selected?.id && thread.length === 0 && !battleId
            }
            onStarted={show}
          />
        </div>
      </div>
    </div>
  );
};

// One Battle of the thread, labelled with its Arena Challenge and worded by
// that Arena Challenge's type.
const ThreadBattle = ({
  battleId,
  arenaChallengeOf,
  onStarted,
}: {
  battleId: string;
  arenaChallengeOf: (arenaChallengeId: string | undefined) => ArenaChallenge | undefined;
  onStarted: (battleId: string) => void;
}) => {
  const { t } = useTranslation();
  const battle = useBattle(battleId);
  const arenaChallenge = arenaChallengeOf(battle.data?.arena_challenge_id);
  return (
    <BattleView
      battleId={battleId}
      arenaChallengeLabel={
        arenaChallenge
          ? `${arenaChallenge.name} · ${arenaChallengeSummary(arenaChallenge, t)}`
          : null
      }
      arenaChallengeType={arenaChallenge?.type ?? "translation"}
      presetQuestions={(arenaChallenge?.question_count ?? 0) > 0}
      onStarted={onStarted}
    />
  );
};

export default Arena;
