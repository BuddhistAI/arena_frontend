import { Lock } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { ArenaChallengeAccess } from "../types/arenaChallenge";

// Who may battle in an Arena Challenge, as a pill: "Evaluators only" stands
// out; "Open to everyone" is quiet, and hidden unless `showOpen`.
const ArenaAccessBadge = ({
  access,
  showOpen = false,
}: {
  access: ArenaChallengeAccess;
  showOpen?: boolean;
}) => {
  const { t } = useTranslation();
  if (access === "open" && !showOpen) return null;
  return access === "evaluators" ? (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300">
      <Lock aria-hidden className="w-3 h-3" />
      {t("arenaEvaluators.access.evaluators")}
    </span>
  ) : (
    <span className="px-2 py-0.5 rounded-full text-xs font-medium bg-neutral-100 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300">
      {t("arenaEvaluators.access.open")}
    </span>
  );
};

export default ArenaAccessBadge;
