import i18n from "i18next";
import type { EvaluationMethod } from "../../types/platform";
import { formatScore } from "./platformUtils";

/** What an error rate counts mistakes in, read from the scorer's label. */
export function errorUnit(metric: string): "characters" | "words" | "syllables" | null {
  if (/character error rate|\bcer\b/i.test(metric)) return "characters";
  if (/word error rate|\bwer\b/i.test(metric)) return "words";
  if (/syllable error rate|\bser\b/i.test(metric)) return "syllables";
  return null;
}

/** The words for a number of votes: an AI's votes are not those of people. */
export const voteCount = (method: EvaluationMethod) => (method === "ai" ? "site.find.card.aiVotes" : "platform.status.votes");

/**
 * The best AI's result in words a reader without a statistics background
 * can use: mistakes per 100 characters for error rates, the vote count for
 * voted rankings, and the scorer's own name and number otherwise.
 *
 * Votes are only ever the count the server reported; a missing count says so
 * rather than borrowing another number.
 */
export function plainScore({
  method,
  metric,
  score,
  votes,
}: {
  method: EvaluationMethod;
  metric: string;
  score: number;
  votes: number | null | undefined;
}): { text: string; early: boolean } {
  if (method !== "script") {
    if (votes == null) return { text: i18n.t("platform.ranking.voteCountMissing"), early: false };
    return { text: i18n.t(voteCount(method), { count: votes }), early: votes < 10 };
  }
  const unit = errorUnit(metric);
  if (unit && Number.isFinite(score)) {
    const per100 = score * 100;
    const value = new Intl.NumberFormat(i18n.language, {
      maximumFractionDigits: per100 < 10 ? 1 : 0,
    }).format(per100);
    return { text: i18n.t(`platform.find.mistakesPer100.${unit}`, { count: per100, value }), early: false };
  }
  return { text: i18n.t("platform.find.scoreWithMetric", { metric, score: formatScore(score, metric) }), early: false };
}
