import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Swords } from "lucide-react";
import ArenaPicker from "../components/ArenaPicker";
import ArenaChallengeCards from "../components/ArenaChallengeCards";
import BattleComposer, { type ComposerLock } from "../components/BattleComposer";
import BattleView from "../components/BattleView";
import { useArenaChallenges } from "../hooks/useArenaChallenges";
import { useBattle, useResumeOpenBattle } from "../hooks/useBattles";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { arenaChallengeSummary } from "../utils/arena";

// The Zero-shot Arena at /arena, laid out like a chat: pick a Live Arena
// Challenge in the dropdown at the top, type a text in the message box at
// the bottom (a text to translate, or a question, by the Arena Challenge's
// type), and each Battle joins the thread in between. The current
// Battle's id is kept in the URL (?battle=), so a refresh comes back to it;
// without one, the page opens the user's Open Battle, if any. The Arena
// Leaderboards are on the Leaderboards page, not here.
const Arena = () => {
  const { t } = useTranslation();
  const arenaChallenges = useArenaChallenges();
  const [searchParams, setSearchParams] = useSearchParams();
  const battleId = searchParams.get("battle");
  // The Battles shown in this visit, oldest first; the last is the current.
  const [thread, setThread] = useState<string[]>(() => (battleId ? [battleId] : []));
  const [chosenId, setChosenId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // A Battle id in the URL (a refresh, the back button, a resumed Open
  // Battle) joins the thread.
  useEffect(() => {
    if (battleId)
      setThread((ids) => (ids.includes(battleId) ? ids : [...ids, battleId]));
  }, [battleId]);

  const show = useCallback(
    (id: string) => setSearchParams({ battle: id }),
    [setSearchParams]
  );
  const resume = useCallback(
    (id: string) => setSearchParams({ battle: id }, { replace: true }),
    [setSearchParams]
  );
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
  // Live ones the user may battle in: an Arena Challenge restricted to its
  // Arena Evaluators is offered only to them (and admins).
  const live = all.filter(
    (arenaChallenge) => arenaChallenge.status === "live" && arenaChallenge.can_battle
  );
  // Assigned ones first, so an evaluator lands on their work.
  live.sort(
    (a, b) => Number(b.access === "evaluators") - Number(a.access === "evaluators")
  );
  // The dropdown: the user's choice, else the current Battle's Arena
  // Challenge while it is Live, else the first Live one.
  const selected =
    live.find((arenaChallenge) => arenaChallenge.id === chosenId) ??
    live.find((arenaChallenge) => arenaChallenge.id === current.data?.arena_challenge_id) ??
    live[0] ??
    null;

  const arenaChallengeOf = (arenaChallengeId: string | undefined) =>
    all.find((candidate) => candidate.id === arenaChallengeId);
  // The wording follows the selected Arena Challenge's type.
  const context = selected?.type;

  // Keep the newest message in view as Battles start, generate and are voted.
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [thread.length, currentStatus]);

  return (
    <div className="flex flex-col h-[calc(100dvh-4rem)] lg:h-dvh">
      <header className="shrink-0 border-b border-neutral-200 dark:border-neutral-700 px-4 lg:px-6 py-3">
        <div className="max-w-4xl mx-auto flex items-center gap-3">
          <h1 className="text-lg font-semibold text-neutral-900 dark:text-neutral-100">
            {t("arena.title")}
          </h1>
          {arenaChallenges.isSuccess && (
            <ArenaPicker
              arenaChallenges={live}
              selectedId={selected?.id ?? ""}
              onSelect={setChosenId}
            />
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        <div className="max-w-4xl mx-auto px-4 lg:px-6 py-6 space-y-10">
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
                {live.length === 0
                  ? t("arena.noLiveArenaChallenges")
                  : t("arena.subtitle", { context })}
              </p>
              {live.length > 1 && (
                <ArenaChallengeCards
                  arenaChallenges={live}
                  selectedId={selected?.id ?? ""}
                  onSelect={setChosenId}
                />
              )}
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
        <div className="max-w-4xl mx-auto">
          <BattleComposer
            arenaChallengeId={selected?.id ?? null}
            arenaChallengeType={selected?.type ?? "translation"}
            presetQuestions={(selected?.question_count ?? 0) > 0}
            lock={lock}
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
      onStarted={onStarted}
    />
  );
};

export default Arena;
