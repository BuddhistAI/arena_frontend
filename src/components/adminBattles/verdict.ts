import type { BattleAdminView } from "../../types/battle";

// What happened to a Battle, from the evaluator's point of view: one of the
// four Votes, or why there is none.
export type Verdict =
  | "a"
  | "b"
  | "draw"
  | "both_worst"
  | "skipped"
  | "awaiting"
  | "generating"
  | "failed";

export const verdictOf = (battle: BattleAdminView): Verdict => {
  if (battle.status === "voted" && battle.result) return battle.result;
  if (battle.status === "skipped") return "skipped";
  if (battle.status === "failed") return "failed";
  if (battle.status === "generating") return "generating";
  return "awaiting";
};

// Pill colours per Verdict: green for a winner, amber for a tie, red for
// both bad or a failure, neutral otherwise.
export const VERDICT_PILL: Record<Verdict, string> = {
  a: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  b: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-300",
  draw: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  both_worst: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
  skipped: "bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300",
  awaiting: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  generating: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-300",
  failed: "bg-red-100 text-red-800 dark:bg-red-900/40 dark:text-red-300",
};

// The side the evaluator chose, if they chose one.
export const winnerOf = (battle: BattleAdminView): "a" | "b" | null =>
  battle.status === "voted" && (battle.result === "a" || battle.result === "b")
    ? battle.result
    : null;

// Total cost of a Battle's recorded sides, in USD.
export const totalCost = (battle: BattleAdminView) =>
  [battle.usage_a, battle.usage_b].reduce(
    (sum, usage) => sum + (usage ? Number(usage.cost_usd) : 0),
    0
  );

// The question as the evaluator read it: as uploaded (Tibetan) where the
// models were given its English translation, else what the models got.
export const questionOf = (battle: BattleAdminView) => battle.source_text ?? battle.input_text;
