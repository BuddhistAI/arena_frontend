import i18n from "i18next";
import type { EvaluationMethod } from "../../types/platform";

/** What an error rate counts mistakes in, read from the scorer's label. */
export function errorUnit(metric: string): "characters" | "words" | "syllables" | null {
  if (/character error rate|\bcer\b/i.test(metric)) return "characters";
  if (/word error rate|\bwer\b/i.test(metric)) return "words";
  if (/syllable error rate|\bser\b/i.test(metric)) return "syllables";
  return null;
}

/**
 * In how many comparisons a voted AI was, won or lost: "votes" under a
 * winner's name reads as votes won. ``early`` when they are few. Only ever the
 * count the server reported; a missing count says so. A test graded by a
 * program has no votes.
 */
export function votesOf(method: EvaluationMethod, votes: number | null | undefined): { text: string; early: boolean } {
  if (method === "script") return { text: "", early: false };
  if (votes == null) return { text: i18n.t("platform.ranking.voteCountMissing"), early: false };
  return { text: i18n.t("platform.status.comparisons", { count: votes }), early: votes < 10 };
}
