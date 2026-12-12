import { useTranslation } from "react-i18next";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { arenaChallengeSummary } from "../utils/arena";
import ArenaAccessBadge from "./ArenaAccessBadge";

interface ArenaChallengeCardsProps {
  // The Live Arena Challenges the user may start a Battle in, assigned ones
  // first.
  arenaChallenges: ArenaChallenge[];
  selectedId: string;
  onSelect: (arenaChallengeId: string) => void;
}

// The Arena's empty state: one card per Arena Challenge the user may battle
// in, so an Arena Evaluator sees the ones assigned to them at a glance.
// Picking one is the same as picking it in the dropdown above.
const ArenaChallengeCards = ({ arenaChallenges, selectedId, onSelect }: ArenaChallengeCardsProps) => {
  const { t } = useTranslation();

  return (
    <ul className="w-full grid grid-cols-1 sm:grid-cols-2 gap-3 mt-4 text-left" aria-label={t("arena.arenaChallenge")}>
      {arenaChallenges.map((arenaChallenge) => {
        const selected = arenaChallenge.id === selectedId;
        return (
          <li key={arenaChallenge.id}>
            <button
              type="button"
              onClick={() => onSelect(arenaChallenge.id)}
              aria-pressed={selected}
              className={`w-full h-full text-left rounded-lg p-4 bg-white dark:bg-neutral-800 border-2 transition-colors focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                selected
                  ? "border-blue-600"
                  : "border-transparent shadow-sm hover:border-neutral-300 dark:hover:border-neutral-600"
              }`}
            >
              <span className="flex flex-wrap items-center gap-2">
                <span className="font-semibold text-neutral-900 dark:text-neutral-100">
                  {arenaChallenge.name}
                </span>
                <ArenaAccessBadge access={arenaChallenge.access} />
              </span>
              <span className="block text-sm text-neutral-600 dark:text-neutral-400 mt-1">
                {arenaChallengeSummary(arenaChallenge, t)}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
};

export default ArenaChallengeCards;
