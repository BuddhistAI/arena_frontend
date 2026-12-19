import { useTranslation } from "react-i18next";
import type { ManagedEvaluation } from "../../types/contributions";
import {
  caseCount,
  languageSummary,
  methodLabel,
  taskLabel,
} from "../platform/platformUtils";
import { EvaluationResultStatus } from "../platform/EvaluationResultStatus";
import { scriptLang } from "../../lib/script";

/**
 * The Overview tab: what the evaluation is, in a few facts, and the full
 * description that the page's header only starts.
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
        ? t("studio.workspace.access.team")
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
    <div className="grid gap-5 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
      <div className="min-w-0 space-y-4">
        {evaluation.status !== "draft" && (
          <EvaluationResultStatus
            task={evaluation.task}
            summary={evaluation.result_summary}
            canViewResults={evaluation.can_view_results}
          />
        )}
        {evaluation.description ? (
          <div>
            <h2 className="mb-1.5 text-sm font-semibold">{t("studio.nextStep.about")}</h2>
            <p
              lang={scriptLang(evaluation.description)}
              className="whitespace-pre-line break-words text-sm leading-relaxed text-neutral-700 dark:text-neutral-300"
            >
              {evaluation.description}
            </p>
          </div>
        ) : (
          <p className="text-sm text-neutral-500 dark:text-neutral-400">{t("studio.nextStep.noDescription")}</p>
        )}
      </div>
      <dl className="h-fit space-y-3 rounded-xl border border-neutral-200 bg-white p-4 text-sm dark:border-neutral-700 dark:bg-neutral-900">
        {facts.map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs text-neutral-500 dark:text-neutral-400">{label}</dt>
            <dd className="break-words text-neutral-900 dark:text-neutral-100">{value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
