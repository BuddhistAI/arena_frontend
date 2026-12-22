import type { ReferenceMode } from "../types/contributions";
import type { Evaluation } from "../types/platform";
import { rankingMethod } from "../components/platform/rankings";
import { combine, type Board } from "../components/platform/taskRanking";
import { usePlatformLeaderboards } from "./usePlatform";

export interface TaskRanking {
  /** The tests in the ranking, the main one first. */
  tests: Evaluation[];
  /** Null until the results of all the tests are here. */
  board: Board | null;
  /** See ``combine``. */
  recounted: boolean;
  /** The costs of every test are known to be complete. */
  costsConfirmed: boolean;
  /** What the AI that graded had, in the results that are shown; undefined when they do not say it. */
  reference?: ReferenceMode | null;
  error: Error | null;
  retry: () => void;
}

/** The run a card's results are from: only an AI's grades have runs. */
export const runOf = (test: Evaluation) =>
  rankingMethod(test) === "ai" && test.ranking_preview?.method === "ai" ? test.ranking_preview.run_id : null;

/** One ranking for each group of tests, its main test first. */
export function useTaskRankings(groups: Evaluation[][], asVisitor = false): TaskRanking[] {
  const answers = usePlatformLeaderboards(groups.flat().map((test) => ({ id: test.id, method: rankingMethod(test), runId: runOf(test) })), asVisitor);
  let next = 0;
  return groups.map((group) => {
    const own = answers.slice(next, (next += group.length));
    const error = own.find((answer) => answer.error)?.error ?? null;
    const retry = () => own.filter((answer) => answer.error).forEach((answer) => void answer.refetch());
    const loaded = own.flatMap(({ data }, index) => (data ? [{ test: group[index], leaderboard: data }] : []));
    // Without one of its tests, an average would be another number.
    if (loaded.length < group.length) return { tests: group, board: null, recounted: false, costsConfirmed: false, error, retry };
    const { tests, board, recounted } = combine(loaded);
    const costsConfirmed = loaded.every(({ test, leaderboard }) =>
      !tests.includes(test) || (!test.cost_note && !leaderboard.cost_note && leaderboard.candidate_cost_complete !== false));
    return { tests, board, recounted, costsConfirmed, reference: loaded[0].leaderboard.reference_mode, error: null, retry };
  });
}
