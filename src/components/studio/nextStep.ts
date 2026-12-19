import i18n from "i18next";
import type { ManagedEvaluation } from "../../types/contributions";

/**
 * The one thing an evaluation needs from its manager now, worked out from
 * its stage. The evaluation page puts this first, and Studio's list of
 * evaluations names it on each row, so nobody has to read the setup to
 * know what to do next.
 */
export type NextStep =
  | { kind: "setup"; needs: string[] }
  | { kind: "publish" }
  | { kind: "votes"; votes: number; least?: number; target?: number }
  | { kind: "aiRun" }
  | { kind: "submissions" }
  | { kind: "results" }
  | { kind: "closed" };

/** What a draft still lacks before it may be published, in words. */
export function publicationNeeds(evaluation: ManagedEvaluation): string[] {
  if (evaluation.status !== "draft") return [];
  const { methods } = evaluation;
  const participants = methods.includes("ai")
    ? evaluation.model_ids
    : evaluation.configurations ?? evaluation.model_ids;
  return [
    ...(methods.length !== 1 ? [i18n.t("studio.workspace.needs.oneMethod")] : []),
    ...((methods.includes("human") || methods.includes("ai")) &&
    ((participants?.length || 0) < 2 || (!evaluation.prompt && !evaluation.skill_url))
      ? [i18n.t("studio.workspace.needs.participants")]
      : []),
    ...(methods.includes("ai") && (!evaluation.judge_model_ids?.length || !evaluation.rubric)
      ? [i18n.t("studio.workspace.needs.judges")]
      : []),
    ...(methods.includes("script") && !evaluation.benchmark_id
      ? [evaluation.scorer ? i18n.t("studio.workspace.needs.scoringFiles") : i18n.t("studio.workspace.needs.scorer")]
      : []),
  ];
}

export function nextStep(evaluation: ManagedEvaluation): NextStep {
  if (evaluation.status === "archived") return { kind: "closed" };
  if (evaluation.status === "draft") {
    const needs = publicationNeeds(evaluation);
    return needs.length ? { kind: "setup", needs } : { kind: "publish" };
  }
  const summary = evaluation.result_summary;
  if (summary?.status === "completed" && summary.has_results) return { kind: "results" };
  const method = summary?.method ?? evaluation.methods[0];
  if (method === "human") {
    return {
      kind: "votes",
      votes: summary?.comparison_count ?? 0,
      least: summary?.least_votes,
      target: summary?.minimum_votes_per_model,
    };
  }
  return method === "ai" ? { kind: "aiRun" } : { kind: "submissions" };
}

/** The step in a few words, for a row in a list. */
export function nextStepSummary(step: NextStep): string {
  switch (step.kind) {
    case "setup": return i18n.t("studio.nextStep.summary.setup");
    case "publish": return i18n.t("studio.nextStep.summary.publish");
    case "votes":
      return step.target != null && step.least != null
        ? i18n.t("studio.nextStep.summary.votesTarget", { least: step.least, count: step.target })
        : i18n.t("studio.nextStep.summary.votes", { count: step.votes });
    case "aiRun": return i18n.t("studio.nextStep.summary.aiRun");
    case "submissions": return i18n.t("studio.nextStep.summary.submissions");
    case "results": return i18n.t("studio.nextStep.summary.results");
    case "closed": return i18n.t("studio.nextStep.summary.closed");
  }
}

/** The link that takes the next step from a list: a Studio tab or the results. */
export function nextStepLink(evaluation: ManagedEvaluation, step: NextStep): { to: string; label: string } {
  const id = encodeURIComponent(evaluation.id);
  const studio = (action?: string) => `/studio?evaluation=${id}${action ? `&action=${action}` : ""}`;
  const results = `/leaderboards?evaluation=${id}&method=${evaluation.result_summary?.method ?? evaluation.methods[0]}`;
  switch (step.kind) {
    case "setup": return { to: studio("manage"), label: i18n.t("studio.overview.continueSetup") };
    case "publish": return { to: studio(), label: i18n.t("studio.nextStep.reviewAndPublish") };
    case "aiRun": return { to: studio("run"), label: i18n.t("studio.nextStep.openAiRuns") };
    case "results":
    case "closed":
      return evaluation.can_view_results
        ? { to: results, label: i18n.t("studio.nextStep.viewResults") }
        : { to: studio(), label: i18n.t("studio.manageEvaluation") };
    default: return { to: studio(), label: i18n.t("studio.manageEvaluation") };
  }
}
