import { ArrowRight, SkipForward } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSkipBattle } from "../hooks/useBattles";

interface OpenBattleElsewhereProps {
  battleId: string;
  // The name of the Arena Challenge the Battle belongs to, or null when the
  // user can no longer see it.
  arenaChallengeName: string | null;
  // Opens the Battle in its own Arena Challenge.
  onGo: () => void;
}

// Takes the message box's place in an Arena Challenge while the user's Open
// Battle is in another one: a user has one Open Battle at a time, and it is
// only ever shown in its own Arena Challenge.
const OpenBattleElsewhere = ({ battleId, arenaChallengeName, onGo }: OpenBattleElsewhereProps) => {
  const { t } = useTranslation();
  const skipMutation = useSkipBattle(battleId);
  return (
    <section
      aria-label={t("arena.elsewhere.title")}
      className="space-y-3 rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-900/20 px-5 py-4"
    >
      <div>
        <p className="font-medium text-neutral-900 dark:text-neutral-100">{t("arena.elsewhere.title")}</p>
        <p className="mt-1 text-sm text-neutral-700 dark:text-neutral-300">
          {arenaChallengeName
            ? t("arena.elsewhere.body", { name: arenaChallengeName, interpolation: { escapeValue: false } })
            : t("arena.elsewhere.bodyUnnamed")}
        </p>
      </div>
      {skipMutation.isError && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {skipMutation.error.message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={onGo}
          disabled={skipMutation.isPending}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-full bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          {t("arena.elsewhere.go")}
          <ArrowRight aria-hidden className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => skipMutation.mutate(undefined)}
          disabled={skipMutation.isPending}
          className="inline-flex items-center gap-2 h-10 px-4 rounded-full border border-neutral-300 dark:border-neutral-600 text-sm font-medium text-neutral-800 dark:text-neutral-100 hover:bg-white dark:hover:bg-neutral-700 disabled:opacity-50"
        >
          <SkipForward aria-hidden className="w-4 h-4" />
          {skipMutation.isPending ? t("arena.skipping") : t("arena.elsewhere.skip")}
        </button>
      </div>
    </section>
  );
};

export default OpenBattleElsewhere;
