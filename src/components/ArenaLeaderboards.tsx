import { useTranslation } from "react-i18next";
import { useArenaLeaderboard } from "../hooks/useArenaLeaderboard";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { arenaChallengeSummary, languageName } from "../utils/arena";
import ArenaStatusBadge from "./ArenaStatusBadge";
import { WithModelLogo } from "./platform/ModelName";
import { cardClass } from "./arenaClasses";

const cellClass = "py-2 pr-4";

const ArenaLeaderboard = ({ arenaChallenge }: { arenaChallenge: ArenaChallenge }) => {
  const { t } = useTranslation();
  const leaderboard = useArenaLeaderboard(arenaChallenge.id);
  const entries = leaderboard.data ?? [];
  const closed = arenaChallenge.status === "closed";

  return (
    <section className={cardClass} aria-labelledby={`leaderboard-${arenaChallenge.id}`}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-1">
        <h3
          id={`leaderboard-${arenaChallenge.id}`}
          className="text-lg font-semibold text-neutral-900 dark:text-neutral-100"
        >
          {arenaChallenge.name}
        </h3>
        <ArenaStatusBadge status={arenaChallenge.status} />
      </div>
      <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-4">
        {arenaChallenge.type === "question_answer"
          ? arenaChallengeSummary(arenaChallenge, t)
          : t("arenaLeaderboard.languages", {
              source: languageName(arenaChallenge.source_language),
              target: languageName(arenaChallenge.target_language),
            })}
        {closed && ` · ${t("arenaLeaderboard.closedNote")}`}
      </p>

      {leaderboard.isLoading ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {t("arenaLeaderboard.loading")}
        </p>
      ) : leaderboard.isError ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {leaderboard.error.message}
        </p>
      ) : entries.length === 0 ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {t("arenaLeaderboard.empty")}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-xs uppercase tracking-wide text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-700">
              <tr>
                <th scope="col" className={cellClass}>{t("arenaLeaderboard.rank")}</th>
                <th scope="col" className={cellClass}>{t("arenaLeaderboard.model")}</th>
                <th scope="col" className={`${cellClass} text-right`}>{t("arenaLeaderboard.rating")}</th>
                <th scope="col" className={`${cellClass} text-right`}>{t("arenaLeaderboard.votes")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-700">
              {entries.map((entry, index) => (
                <tr key={entry.arena_model_id} className="text-neutral-800 dark:text-neutral-200">
                  <td className={`${cellClass} text-neutral-500`}>{index + 1}</td>
                  <td className={cellClass}><WithModelLogo name={entry.display_name} modelId={entry.configuration?.model_id ?? ""} method="human">{entry.display_name}
                    {entry.configuration && <div className="text-xs">
                      {entry.configuration.model_id} · {entry.configuration.skill_name ?? t("ui.configuration.baseline")} {entry.configuration.package_hash?.slice(0,12)} · {entry.configuration.harness}
                      <br />{entry.configuration.avg_cost_usd != null && `$${entry.configuration.avg_cost_usd.toFixed(5)} · `}
                      {t("ui.configuration.averages", { latency: entry.configuration.avg_latency_ms?.toFixed() ?? "", tokens: entry.configuration.avg_tokens?.toFixed() ?? "" })}
                    </div>}
                  </WithModelLogo></td>
                  <td className={`${cellClass} text-right font-mono`}>
                    {Math.round(entry.rating)}
                  </td>
                  <td className={`${cellClass} text-right font-mono`}>{entry.vote_count}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};

// The Arena Leaderboard of every Arena Challenge, Live ones first. A Closed
// Arena Challenge takes no Battles, so its Arena Leaderboard is all the
// Arena page shows of it.
const ArenaLeaderboards = ({ arenaChallenges }: { arenaChallenges: ArenaChallenge[] }) => {
  const { t } = useTranslation();
  if (arenaChallenges.length === 0) return null;

  const ordered = [
    ...arenaChallenges.filter((c) => c.status === "live"),
    ...arenaChallenges.filter((c) => c.status === "closed"),
  ];

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-neutral-900 dark:text-neutral-100">
        {t("arenaLeaderboard.title")}
      </h2>
      {ordered.map((arenaChallenge) => (
        <ArenaLeaderboard key={arenaChallenge.id} arenaChallenge={arenaChallenge} />
      ))}
    </div>
  );
};

export default ArenaLeaderboards;
