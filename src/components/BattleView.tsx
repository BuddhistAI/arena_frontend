import { Loader2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useBattle } from "../hooks/useBattles";
import BattleReveal from "./BattleReveal";
import BattleVoting from "./BattleVoting";
import FailedBattle from "./FailedBattle";

const cardClass =
  "bg-white dark:bg-neutral-800 rounded-lg shadow-md p-4 space-y-2";

const Output = ({ label, output }: { label: string; output: string | null }) => (
  <section className={cardClass}>
    <h3 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
      {label}
    </h3>
    <p className="whitespace-pre-wrap text-neutral-700 dark:text-neutral-200">
      {output}
    </p>
  </section>
);

// One Battle as its starter sees it: a waiting state while it generates
// (polled every 2 seconds), then the two anonymous outputs as Model A and
// Model B, with the four Votes below them; once voted, which model was A
// and which was B, and onNext to start the next Battle. A Failed Battle
// offers to start another; onStarted gets the new Battle's id.
const BattleView = ({
  battleId,
  onStarted,
  onNext,
}: {
  battleId: string;
  onStarted: (battleId: string) => void;
  onNext: () => void;
}) => {
  const { t } = useTranslation();
  const battle = useBattle(battleId);

  if (battle.isError) {
    return (
      <p role="alert" className="text-sm text-red-600 dark:text-red-400">
        {battle.error.message}
      </p>
    );
  }
  if (battle.data === undefined || battle.data.status === "generating") {
    return (
      <div
        role="status"
        className="flex items-center gap-2 text-neutral-600 dark:text-neutral-300"
      >
        <Loader2 className="w-4 h-4 animate-spin" />
        {t("zeroShotArena.generating")}
      </div>
    );
  }
  if (battle.data.status === "failed") {
    return <FailedBattle battle={battle.data} onStarted={onStarted} />;
  }
  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        <Output label={t("zeroShotArena.modelA")} output={battle.data.output_a} />
        <Output label={t("zeroShotArena.modelB")} output={battle.data.output_b} />
      </div>
      {battle.data.status === "voted" ? (
        <BattleReveal battle={battle.data} onNext={onNext} />
      ) : (
        <BattleVoting battleId={battleId} />
      )}
    </div>
  );
};

export default BattleView;
