import { useSearchParams } from "react-router-dom";
import type { Evaluation, EvaluationMethod } from "../../types/platform";

type CardTab = "leaderboard" | "questions" | "methodology";

export function useEvaluationCardState(evaluation: Evaluation, method: EvaluationMethod) {
  const [params, setParams] = useSearchParams();
  const focused = params.get("card") === evaluation.id && params.get("card_method") === method;
  const legacy = !params.has("card") && params.get("evaluation") === evaluation.id &&
    (!params.has("method") || params.get("method") === method) && !params.has("run_id");
  const requested = focused ? params.get("card_tab") : legacy ? params.get("tab") : null;
  const tab: CardTab = requested === "questions" || requested === "methodology" ? requested : "leaderboard";
  const expanded = tab !== "leaderboard" || (focused && params.get("card_expanded") === "1");

  function select(choice: CardTab, expand = false) {
    setParams(current => {
      const next = new URLSearchParams(current);
      if (next.get("tab") === "questions" || next.get("tab") === "methodology") {
        next.delete("evaluation");
        next.delete("tab");
        next.delete("run_id");
      }
      if (choice === "leaderboard" && !expand) {
        if (focused || legacy) {
          for (const key of ["card", "card_method", "card_tab", "card_expanded"]) next.delete(key);
        }
      } else {
        next.set("card", evaluation.id);
        next.set("card_method", method);
        next.set("card_tab", choice);
        if (expand) next.set("card_expanded", "1");
        else next.delete("card_expanded");
      }
      return next;
    }, { replace: true });
  }
  return { tab, expanded, select };
}
