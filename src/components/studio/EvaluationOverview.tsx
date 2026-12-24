import { useTranslation } from "react-i18next";
import type { ManagedEvaluation } from "../../types/contributions";
import {
  caseCount,
  languageSummary,
  methodLabel,
  programOnly,
  taskLabel,
} from "../platform/platformUtils";
import { ReadMoreText } from "../platform/ReadMoreText";

/**
 * The Overview tab: the description, told only here, then the evaluation's
 * facts. Votes and progress are in the panel above the tabs, so not here.
 */
export function EvaluationOverview({ evaluation }: { evaluation: ManagedEvaluation }) {
  const { t } = useTranslation();
  const participants = evaluation.methods.includes("ai")
    ? evaluation.model_ids
    : evaluation.configurations ?? evaluation.model_ids;
  const questions = evaluation.dataset_case_count ?? evaluation.question_count ?? 0;
  const facts: [string, string][] = [
    [t("studio.nextStep.facts.task"), taskLabel(evaluation.task, evaluation.task_names)],
    [t("studio.nextStep.facts.languages"), languageSummary(evaluation)],
    [t("studio.nextStep.facts.method"), evaluation.methods.map(methodLabel).join(" · ")],
    ...(participants?.length
      ? [[t("studio.nextStep.facts.ais"), String(participants.length)] as [string, string]]
      : []),
    [t("studio.nextStep.facts.questions"), caseCount(evaluation.task, questions)],
    [
      t("studio.nextStep.facts.whoTakesPart"),
      evaluation.participant_access === "team"
        ? t(programOnly(evaluation) ? "studio.workspace.access.invited" : "studio.workspace.access.team")
        : evaluation.methods.includes("human") ? t("studio.workspace.access.openVoting") : t("studio.workspace.access.open"),
    ],
    [
      t("studio.nextStep.facts.whoSeesResults"),
      evaluation.result_visibility === "public"
        ? t("studio.workspace.visibility.public")
        : t("studio.workspace.visibility.private"),
    ],
  ];
  return (
    <div className="space-y-6">
      <section aria-labelledby="evaluation-about">
        <h2 id="evaluation-about" className="mb-1.5 text-base font-semibold">{t("studio.nextStep.about")}</h2>
        {evaluation.description ? (
          <ReadMoreText text={evaluation.description} lines={5} prose className="max-w-3xl" />
        ) : (
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{t("studio.nextStep.noDescription")}</p>
        )}
      </section>
      {/* Below the description, across the page: a narrow column beside it
          made the facts easy to miss and the description narrow. */}
      <section aria-labelledby="evaluation-details">
        <h2 id="evaluation-details" className="mb-2 text-base font-semibold">{t("studio.nextStep.details")}</h2>
        <dl className="grid gap-2 text-sm min-[420px]:grid-cols-2 md:grid-cols-3 xl:grid-cols-4">
          {facts.map(([label, value]) => (
            <div key={label} className="min-w-0 rounded-lg border border-neutral-200 bg-white px-3 py-2.5 dark:border-neutral-700 dark:bg-neutral-900">
              <dt className="text-xs text-neutral-500 dark:text-neutral-400">{label}</dt>
              <dd className="mt-0.5 break-words text-neutral-900 dark:text-neutral-100">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
