import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import BattleStartForm from "../components/BattleStartForm";
import BattleView from "../components/BattleView";
import { useArenaChallenges } from "../hooks/useArenaChallenges";
import { useResumeOpenBattle } from "../hooks/useBattles";
import ArenaLeaderboards from "../components/ArenaLeaderboards";

const cardClass = "bg-white dark:bg-neutral-800 rounded-lg shadow-md p-6";

// The Zero-shot Arena: start a Battle in a Live Arena Challenge and compare
// two anonymous translations. Served at /arena-next, which nothing links to
// until launch (ticket 12 moves it to /arena). The current Battle's id is
// kept in the URL (?battle=), so a refresh comes back to it; without one,
// the page opens the user's Open Battle, if any.
const ZeroShotArena = () => {
  const { t } = useTranslation();
  const challenges = useArenaChallenges();
  const [searchParams, setSearchParams] = useSearchParams();
  const battleId = searchParams.get("battle");
  useResumeOpenBattle(battleId !== null, (id) =>
    setSearchParams({ battle: id }, { replace: true })
  );

  const live = (challenges.data ?? []).filter((c) => c.status === "live");

  return (
    <div className="p-4 lg:p-6 max-w-5xl mx-auto space-y-6">
      <header>
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-neutral-100">
          {t("zeroShotArena.title")}
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400 mt-1">
          {t("zeroShotArena.subtitle")}
        </p>
      </header>

      <div className={cardClass}>
        {challenges.isLoading ? (
          <p className="text-neutral-500 dark:text-neutral-400">
            {t("zeroShotArena.loadingChallenges")}
          </p>
        ) : challenges.isError ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {challenges.error.message}
          </p>
        ) : live.length === 0 ? (
          <p className="text-neutral-500 dark:text-neutral-400">
            {t("zeroShotArena.noLiveChallenges")}
          </p>
        ) : (
          <BattleStartForm
            challenges={live}
            onStarted={(id) => setSearchParams({ battle: id })}
          />
        )}
      </div>

      {battleId && (
        <BattleView
          key={battleId}
          battleId={battleId}
          onStarted={(id) => setSearchParams({ battle: id })}
          onNext={() => {
            setSearchParams({});
            window.scrollTo({ top: 0, behavior: "smooth" });
          }}
        />
      )}

      <ArenaLeaderboards challenges={challenges.data ?? []} />
    </div>
  );
};

export default ZeroShotArena;
