import { useTranslation } from "react-i18next";
import type { ArenaChallengeStatus } from "../types/arenaChallenge";
import type { BattleStatus } from "../types/battle";

const STATUS_CLASSES: Record<ArenaChallengeStatus | BattleStatus, string> = {
  live: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  closed: "bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300",
  generating: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  ready: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  voted: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  skipped: "bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300",
  failed: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
};

// An Arena Challenge's or a Battle's status as a coloured pill.
const ArenaStatusBadge = ({ status }: { status: ArenaChallengeStatus | BattleStatus }) => {
  const { t } = useTranslation();
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${STATUS_CLASSES[status]}`}>
      {t(`arena.status.${status}`)}
    </span>
  );
};

export default ArenaStatusBadge;
