import { ChevronDown } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { arenaChallengeSummary } from "../utils/arena";

interface ArenaPickerProps {
  // The Live Arena Challenges the user may start a Battle in.
  arenaChallenges: ArenaChallenge[];
  selectedId: string;
  onSelect: (arenaChallengeId: string) => void;
}

// The dropdown at the top of the Arena: which Live Arena Challenge the next
// Battle is started in. The ones an admin assigned the user to (access
// "evaluators") come first, under their own heading, when there are both.
const ArenaPicker = ({ arenaChallenges, selectedId, onSelect }: ArenaPickerProps) => {
  const { t } = useTranslation();
  const assigned = arenaChallenges.filter((arenaChallenge) => arenaChallenge.access === "evaluators");
  const open = arenaChallenges.filter((arenaChallenge) => arenaChallenge.access !== "evaluators");
  const groups = [
    { label: t("arena.assignedToYou"), members: assigned },
    { label: t("arena.openToEveryone"), members: open },
  ].filter((group) => group.members.length > 0);
  const option = (arenaChallenge: ArenaChallenge) => (
    <option key={arenaChallenge.id} value={arenaChallenge.id}>
      {arenaChallenge.name} ({arenaChallengeSummary(arenaChallenge, t)})
    </option>
  );

  return (
    <div className="relative inline-flex max-w-full">
      <label htmlFor="arena-picker" className="sr-only">
        {t("arena.arenaChallenge")}
      </label>
      <select
        id="arena-picker"
        className="appearance-none max-w-full truncate pl-3 pr-9 py-2 rounded-lg border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-100 font-medium hover:bg-neutral-50 dark:hover:bg-neutral-700 focus:ring-2 focus:ring-blue-500 focus:border-transparent disabled:opacity-60 disabled:cursor-not-allowed"
        value={selectedId}
        disabled={arenaChallenges.length === 0}
        onChange={(event) => onSelect(event.target.value)}
      >
        {arenaChallenges.length === 0 && (
          <option value="">{t("arena.noLiveArenaChallenges")}</option>
        )}
        {groups.length > 1
          ? groups.map(({ label, members }) => (
              <optgroup key={label} label={label}>
                {members.map(option)}
              </optgroup>
            ))
          : arenaChallenges.map(option)}
      </select>
      <ChevronDown
        aria-hidden
        className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500 dark:text-neutral-400"
      />
    </div>
  );
};

export default ArenaPicker;
