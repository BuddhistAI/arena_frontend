import type { EvaluationMethod } from "../../types/platform";

/** What an error rate counts mistakes in, read from the scorer's label. */
export function errorUnit(metric: string): "characters" | "words" | "syllables" | null {
  if (/character error rate|\bcer\b/i.test(metric)) return "characters";
  if (/word error rate|\bwer\b/i.test(metric)) return "words";
  if (/syllable error rate|\bser\b/i.test(metric)) return "syllables";
  return null;
}

/** Whether an AI was in only a few comparisons, so that its place can still
 *  change. Only ever from the count the server reported. A test graded by a
 *  program has no votes. */
export const votesOf = (method: EvaluationMethod, votes: number | null | undefined) => ({ early: method !== "script" && votes != null && votes < 10 });
