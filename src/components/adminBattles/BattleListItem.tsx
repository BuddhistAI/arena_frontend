import { MessageSquareText, Trophy } from "lucide-react";
import { useTranslation } from "react-i18next";
import { formatUtc } from "../../utils/arena";
import type { BattleAdminView } from "../../types/battle";
import { TIBETAN } from "../ExpandedResponse";
import VerdictPill from "./VerdictPill";
import { questionOf, verdictOf, winnerOf } from "./verdict";

// One Battle in the admin list: its question, the two models (the chosen
// one marked), the Verdict, who evaluated it and when. Selecting it shows
// it in the detail pane.
const BattleListItem = ({
  battle,
  evaluator,
  selected,
  onSelect,
}: {
  battle: BattleAdminView;
  evaluator: string;
  selected: boolean;
  onSelect: () => void;
}) => {
  const { t } = useTranslation();
  const question = questionOf(battle);
  const winner = winnerOf(battle);
  const modelName = (side: "a" | "b") => {
    const model = side === "a" ? battle.model_a : battle.model_b;
    return (
      <span
        className={`inline-flex items-center gap-1 min-w-0 ${
          winner === side
            ? "font-semibold text-green-700 dark:text-green-400"
            : winner
              ? "text-neutral-500 dark:text-neutral-400"
              : "text-neutral-700 dark:text-neutral-300"
        }`}
      >
        {winner === side && <Trophy aria-hidden className="w-3.5 h-3.5 shrink-0" />}
        <span className="truncate">{model?.display_name ?? "?"}</span>
      </span>
    );
  };

  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={selected ? "true" : undefined}
      className={`w-full text-left px-4 py-3 space-y-1.5 border-l-4 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-blue-500 ${
        selected
          ? "border-blue-600 bg-blue-50 dark:bg-blue-900/20"
          : "border-transparent hover:bg-neutral-50 dark:hover:bg-neutral-700/40"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-neutral-500 dark:text-neutral-400">
          {battle.question_number !== null
            ? t("arenaBattles.questionNumber", { number: battle.question_number })
            : t("arenaBattles.typedInput")}
        </span>
        <VerdictPill verdict={verdictOf(battle)} />
      </div>
      <p
        lang={TIBETAN.test(question) ? "bo" : undefined}
        className={`line-clamp-2 text-neutral-900 dark:text-neutral-100 ${
          TIBETAN.test(question) ? "font-bo leading-relaxed" : "text-sm"
        }`}
      >
        {question}
      </p>
      <p className="flex items-center gap-1.5 text-xs min-w-0">
        {modelName("a")}
        <span className="shrink-0 text-neutral-400">{t("arenaBattles.vs")}</span>
        {modelName("b")}
      </p>
      <p className="flex items-center gap-1.5 text-xs text-neutral-500 dark:text-neutral-400 min-w-0">
        <span className="truncate">{evaluator}</span>
        <span aria-hidden>·</span>
        <span className="shrink-0">
          {formatUtc(battle.voted_at ?? battle.created_at, { dateStyle: "medium", timeStyle: "short" })}
        </span>
        {battle.note && (
          <MessageSquareText
            aria-label={t("arenaBattles.hasNote")}
            className="w-3.5 h-3.5 shrink-0 ml-auto text-blue-600 dark:text-blue-400"
          />
        )}
      </p>
    </button>
  );
};

export default BattleListItem;
