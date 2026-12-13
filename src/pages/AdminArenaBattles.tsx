import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ArrowLeft, RefreshCw, Search } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCurrentUser, useUsers } from "../hooks/useUsers";
import { useArenaChallenges } from "../hooks/useArenaChallenges";
import { useArenaChallengeBattles } from "../hooks/useBattleOversight";
import ArenaAccessDenied from "../components/ArenaAccessDenied";
import ArenaChallengeGrid from "../components/ArenaChallengeGrid";
import ArenaStatusBadge from "../components/ArenaStatusBadge";
import BattleDetail from "../components/adminBattles/BattleDetail";
import BattleListItem from "../components/adminBattles/BattleListItem";
import { questionOf, totalCost, verdictOf } from "../components/adminBattles/verdict";
import type { ArenaChallenge } from "../types/arenaChallenge";
import type { BattleAdminView } from "../types/battle";

const outlineButton =
  "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm border border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 disabled:opacity-50";

// The list's status filter: every Battle, or those in one state.
type Filter = "all" | "voted" | "awaiting" | "skipped" | "failed";
const FILTERS: Filter[] = ["all", "voted", "awaiting", "skipped", "failed"];

const matchesFilter = (battle: BattleAdminView, filter: Filter) => {
  switch (filter) {
    case "all":
      return true;
    case "awaiting":
      return battle.status === "ready" || battle.status === "generating";
    default:
      return battle.status === filter;
  }
};

// What the backend's user list gives for each user (GET /users).
interface ListedUser {
  id: string;
  username?: string;
  first_name?: string;
  last_name?: string;
  email?: string;
}

const displayName = (user: ListedUser | undefined, id: string) => {
  if (!user) return id;
  const full = [user.first_name, user.last_name].filter(Boolean).join(" ").trim();
  return full || user.username || user.email || id;
};

// Admin page at /admin/arena-battles, to review what evaluators decided. It
// opens on a card per Arena Challenge (as on Human Eval); choosing one shows
// its Battles. The chosen Arena Challenge is the `?challenge=` search param.
const AdminArenaBattles = () => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: currentUserData, isLoading: userLoading } = useCurrentUser();
  const isAdmin = currentUserData?.data?.role === "admin";
  const { data: arenaChallenges = [], isLoading: arenaChallengesLoading } = useArenaChallenges();
  const chosenId = searchParams.get("challenge");
  const arenaChallenge = arenaChallenges.find((c) => c.id === chosenId) ?? null;

  if (userLoading) {
    return null;
  }

  if (!isAdmin) {
    return <ArenaAccessDenied description={t("arenaBattles.accessDeniedDesc")} />;
  }

  if (arenaChallenge) {
    return (
      <ChallengeBattles
        key={arenaChallenge.id}
        arenaChallenge={arenaChallenge}
        onBack={() => setSearchParams({})}
      />
    );
  }

  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-700 dark:text-neutral-100 mb-1">
          {t("arenaBattles.title")}
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400">{t("arenaBattles.chooseArena")}</p>
      </div>
      {arenaChallengesLoading ? (
        <p className="text-sm text-neutral-500">{t("arena.loadingArenaChallenges")}</p>
      ) : arenaChallenges.length === 0 ? (
        <p className="text-sm text-neutral-500">{t("arena.noArenaChallenges")}</p>
      ) : (
        <ArenaChallengeGrid
          arenaChallenges={arenaChallenges}
          renderAction={(challenge) => (
            <button
              type="button"
              onClick={() => setSearchParams({ challenge: challenge.id })}
              className="px-5 py-2.5 rounded-lg bg-blue-600 text-white text-sm font-semibold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:focus:ring-offset-neutral-800"
            >
              {t("arenaBattles.viewBattles")}
            </button>
          )}
        />
      )}
    </div>
  );
};

// One Arena Challenge's Battles. Summary counts double as filters; a search
// narrows the list by question, model, evaluator or note. The list (left)
// shows each Battle's question, models and Verdict; the selected one (right,
// or full width on narrow screens) shows the Verdict, the note, the question
// and both responses in Tibetan and/or English. The selected Battle is the
// `?battle=` search param; J / K step through the list.
const ChallengeBattles = ({
  arenaChallenge,
  onBack,
}: {
  arenaChallenge: ArenaChallenge;
  onBack: () => void;
}) => {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const { data: usersData } = useUsers();
  const selectedId = searchParams.get("battle");
  const {
    data: battles = [],
    isLoading,
    isFetching,
    error,
    refetch,
  } = useArenaChallengeBattles(arenaChallenge.id, true);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const detailRef = useRef<HTMLDivElement>(null);

  const names = useMemo(() => {
    const users = (usersData?.data ?? []) as unknown as ListedUser[];
    return new Map(users.map((user) => [user.id, user]));
  }, [usersData]);
  const evaluatorOf = (battle: BattleAdminView) => displayName(names.get(battle.user_id), battle.user_id);

  const counts = useMemo(() => {
    const byFilter = Object.fromEntries(
      FILTERS.map((f) => [f, battles.filter((b) => matchesFilter(b, f)).length])
    ) as Record<Filter, number>;
    const votes = { a: 0, b: 0, draw: 0, both_worst: 0 };
    for (const battle of battles) {
      const verdict = verdictOf(battle);
      if (verdict in votes) votes[verdict as keyof typeof votes] += 1;
    }
    return { byFilter, votes, cost: battles.reduce((sum, b) => sum + totalCost(b), 0) };
  }, [battles]);

  const shown = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return battles.filter((battle) => {
      if (!matchesFilter(battle, filter)) return false;
      if (!needle) return true;
      const haystack = [
        questionOf(battle),
        battle.input_text,
        battle.model_a?.display_name,
        battle.model_b?.display_name,
        battle.model_a?.id,
        battle.model_b?.id,
        battle.note,
        displayName(names.get(battle.user_id), battle.user_id),
        names.get(battle.user_id)?.email,
        battle.question_number !== null ? `q${battle.question_number}` : null,
      ]
        .filter(Boolean)
        .join("\n")
        .toLowerCase();
      return haystack.includes(needle);
    });
  }, [battles, filter, query, names]);

  // The selected Battle, if it is in the list as filtered; on wide screens
  // the first one is shown when none is selected.
  const selectedIndex = shown.findIndex((battle) => battle.id === selectedId);
  const isWide = useIsWide();
  const detailIndex = selectedIndex >= 0 ? selectedIndex : isWide && shown.length > 0 ? 0 : -1;
  const detail = detailIndex >= 0 ? shown[detailIndex] : null;

  const select = (battleId: string | null) => {
    const next = new URLSearchParams(searchParams);
    if (battleId) next.set("battle", battleId);
    else next.delete("battle");
    setSearchParams(next, { replace: true });
  };

  // Each newly shown Battle starts at its top.
  useEffect(() => {
    if (!detail || !detailRef.current) return;
    const top = detailRef.current.getBoundingClientRect().top;
    if (top < 0) detailRef.current.scrollIntoView({ block: "start" });
  }, [detail?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  // J / K: next / previous Battle, unless typing in a field.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (target && (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))) return;
      if (shown.length === 0) return;
      const key = event.key.toLowerCase();
      if (key !== "j" && key !== "k") return;
      const from = detailIndex < 0 ? (key === "j" ? -1 : shown.length) : detailIndex;
      const to = key === "j" ? Math.min(from + 1, shown.length - 1) : Math.max(from - 1, 0);
      event.preventDefault();
      select(shown[to].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const onNarrowDetail = !isWide && detail !== null;

  return (
    <div className="max-w-[96rem] mx-auto p-4 sm:p-6 space-y-5">
      <div className="space-y-3">
        <button type="button" onClick={onBack} className={outlineButton}>
          <ArrowLeft className="w-4 h-4" />
          {t("arenaBattles.allArenas")}
        </button>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
              {t("arenaBattles.title")}
            </p>
            <h1 className="flex flex-wrap items-center gap-2 text-2xl font-bold text-neutral-800 dark:text-neutral-100">
              {arenaChallenge.name}
              <ArenaStatusBadge status={arenaChallenge.status} />
            </h1>
            <p className="mt-1 text-neutral-600 dark:text-neutral-400 max-w-2xl">{t("arenaBattles.subtitle")}</p>
          </div>
          <button type="button" onClick={() => refetch()} disabled={isFetching} className={outlineButton}>
            <RefreshCw className={`w-4 h-4 ${isFetching ? "animate-spin" : ""}`} />
            {t("arenaBattles.refresh")}
          </button>
        </div>
      </div>

      {isLoading ? (
        <p className="text-sm text-neutral-500">{t("arenaBattles.loading")}</p>
      ) : error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {t("arenaBattles.loadFailed", { error: error.message })}
        </p>
      ) : battles.length === 0 ? (
        <p className="text-sm text-neutral-500 bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 p-6">
          {t("arenaBattles.empty")}
        </p>
      ) : (
        <>
          {!onNarrowDetail && (
            <div className="space-y-2">
              <div
                role="group"
                aria-label={t("arenaBattles.filterBy")}
                className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2"
              >
                {FILTERS.map((f) => (
                  <button
                    key={f}
                    type="button"
                    aria-pressed={filter === f}
                    onClick={() => setFilter(f)}
                    className={`text-left rounded-xl border px-3 py-2 transition-colors ${
                      filter === f
                        ? "border-blue-600 bg-blue-50 dark:bg-blue-900/30 dark:border-blue-500"
                        : "border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:border-neutral-300 dark:hover:border-neutral-600"
                    }`}
                  >
                    <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                      {t(`arenaBattles.filter.${f}`)}
                    </span>
                    <span className="block text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                      {counts.byFilter[f]}
                    </span>
                  </button>
                ))}
                <div className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 px-3 py-2">
                  <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                    {t("arenaBattles.cost")}
                  </span>
                  <span className="block text-xl font-semibold tabular-nums text-neutral-900 dark:text-neutral-100">
                    ${counts.cost.toFixed(2)}
                  </span>
                </div>
              </div>
              {counts.byFilter.voted > 0 && (
                <p className="text-sm text-neutral-600 dark:text-neutral-400">
                  {t("arenaBattles.voteSummary", counts.votes)}
                </p>
              )}
            </div>
          )}

          <div className="lg:grid lg:grid-cols-[22rem_minmax(0,1fr)] lg:gap-6 lg:items-start">
            {!onNarrowDetail && (
              <aside className="bg-white dark:bg-neutral-800 rounded-xl border border-neutral-200 dark:border-neutral-700 overflow-hidden lg:sticky lg:top-4">
                <div className="p-3 border-b border-neutral-200 dark:border-neutral-700">
                  <label className="relative block">
                    <span className="sr-only">{t("arenaBattles.search")}</span>
                    <Search
                      aria-hidden
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-400"
                    />
                    <input
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={t("arenaBattles.searchPlaceholder")}
                      className="w-full pl-8 pr-3 py-2 text-sm rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-700 text-neutral-800 dark:text-neutral-100 placeholder:text-neutral-400 focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </label>
                  <p className="mt-2 text-xs text-neutral-500 dark:text-neutral-400">
                    {t("arenaBattles.showing", { count: shown.length, total: battles.length })}
                  </p>
                </div>
                {shown.length === 0 ? (
                  <p className="p-4 text-sm text-neutral-500">{t("arenaBattles.noMatches")}</p>
                ) : (
                  <ul className="divide-y divide-neutral-100 dark:divide-neutral-700/60 lg:max-h-[calc(100dvh-12rem)] lg:overflow-y-auto">
                    {shown.map((battle) => (
                      <li key={battle.id}>
                        <BattleListItem
                          battle={battle}
                          evaluator={evaluatorOf(battle)}
                          selected={detail?.id === battle.id}
                          onSelect={() => select(battle.id)}
                        />
                      </li>
                    ))}
                  </ul>
                )}
              </aside>
            )}

            <div ref={detailRef} className="min-w-0 scroll-mt-4">
              {detail ? (
                <BattleDetail
                  battle={detail}
                  evaluator={evaluatorOf(detail)}
                  position={detailIndex + 1}
                  count={shown.length}
                  onPrevious={detailIndex > 0 ? () => select(shown[detailIndex - 1].id) : null}
                  onNext={
                    detailIndex < shown.length - 1 ? () => select(shown[detailIndex + 1].id) : null
                  }
                  onBack={() => select(null)}
                />
              ) : (
                isWide && (
                  <p className="text-sm text-neutral-500 p-6">{t("arenaBattles.selectPrompt")}</p>
                )
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

// Whether the screen is wide enough (Tailwind's lg) for the list and the
// selected Battle side by side.
const WIDE = "(min-width: 1024px)";
const useIsWide = () => {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const media = window.matchMedia(WIDE);
    const onChange = () => setWide(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return wide;
};

export default AdminArenaBattles;
