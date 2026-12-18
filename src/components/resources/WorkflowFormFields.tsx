import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { SharedWorkflow } from "../../types/contributions";
import { platformLanguageName } from "../platform/platformUtils";
import { Field } from "../studio/FormUI";
import { formStyles } from "../studio/formUtils";

export default function WorkflowFormFields({
  initial,
  reviewed = true,
}: {
  initial?: SharedWorkflow | null;
  reviewed?: boolean;
}) {
  const { t } = useTranslation();
  const initialSteps = initial?.steps.length ? initial.steps : [""];
  const nextStep = useRef(initialSteps.length + 1);
  const [steps, setSteps] = useState(() =>
    initialSteps.map((_, index) => index + 1),
  );
  const hasDetails = Boolean(
    initial?.prompt ||
      initial?.skill_urls.length ||
      initial?.evaluation_id ||
      initial?.notes,
  );
  return (
    <div className="space-y-5 border-t border-neutral-200 pt-5 dark:border-neutral-700">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("resources.workflowForm.task")} htmlFor="workflow-task">
          <input
            id="workflow-task"
            name="workflow-task"
            defaultValue={initial?.task}
            required
            maxLength={80}
            className={formStyles.input}
            placeholder={t("resources.workflowForm.taskPlaceholder")}
          />
        </Field>
        <Field
          label={t("resources.workflowForm.models")}
          htmlFor="workflow-models"
          hint={t("resources.workflowForm.modelsHint")}
        >
          <input
            id="workflow-models"
            name="workflow-models"
            defaultValue={initial?.model_ids.join(", ")}
            maxLength={4000}
            className={formStyles.input}
            placeholder={t("resources.workflowForm.modelsPlaceholder")}
          />
        </Field>
        <Field
          label={t("resources.workflowForm.inputLanguage")}
          htmlFor="workflow-input-language"
        >
          <input
            id="workflow-input-language"
            name="workflow-input-language"
            defaultValue={
              initial ? platformLanguageName(initial.input_language) : undefined
            }
            required
            maxLength={40}
            className={formStyles.input}
            placeholder={t("resources.workflowForm.inputLanguagePlaceholder")}
          />
        </Field>
        <Field
          label={t("resources.workflowForm.outputLanguage")}
          htmlFor="workflow-output-language"
          hint={t("resources.workflowForm.outputLanguageHint")}
        >
          <input
            id="workflow-output-language"
            name="workflow-output-language"
            defaultValue={
              initial ? platformLanguageName(initial.output_language) : undefined
            }
            required
            maxLength={40}
            className={formStyles.input}
            placeholder={t("resources.workflowForm.outputLanguagePlaceholder")}
          />
        </Field>
      </div>
      <fieldset className="space-y-4">
        <legend className="mb-1 text-base font-semibold">
          {t("resources.workflowForm.howToUse")}
        </legend>
        <p className={formStyles.hint}>
          {t("resources.workflowForm.howToUseHint")}
        </p>
        {steps.map((id, index) => (
          <div key={id} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <Field
                label={t("resources.workflowForm.step", { number: index + 1 })}
                htmlFor={`workflow-step-${id}`}
              >
                <textarea
                  id={`workflow-step-${id}`}
                  name="workflow-step"
                  defaultValue={initialSteps[id - 1]}
                  required
                  maxLength={3000}
                  rows={3}
                  className={formStyles.input}
                />
              </Field>
            </div>
            {steps.length > 1 && (
              <button
                type="button"
                className={`${formStyles.quiet} mt-7 shrink-0 px-2`}
                aria-label={t("resources.workflowForm.removeStep", {
                  number: index + 1,
                })}
                onClick={() =>
                  setSteps((current) => current.filter((step) => step !== id))
                }
              >
                <X className="size-4" aria-hidden />
              </button>
            )}
          </div>
        ))}
        <button
          type="button"
          disabled={steps.length >= 20}
          className={formStyles.secondary}
          onClick={() => {
            const id = nextStep.current++;
            setSteps((current) => [...current, id]);
          }}
        >
          <Plus className="size-4" aria-hidden />
          {t("resources.workflowForm.addStep")}
        </button>
      </fieldset>
      <details
        open={hasDetails}
        className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
        <summary className="cursor-pointer text-sm font-medium text-neutral-700 dark:text-neutral-200">
          {t("resources.workflowForm.details")}
        </summary>
        <div className="mt-4 space-y-4">
          <Field
            label={t("resources.workflowForm.prompt")}
            htmlFor="workflow-prompt"
            hint={t("resources.workflowForm.promptHint")}
          >
            <textarea
              id="workflow-prompt"
              name="workflow-prompt"
              defaultValue={initial?.prompt || ""}
              maxLength={16000}
              rows={6}
              className={formStyles.input}
              placeholder={t("resources.workflowForm.promptPlaceholder")}
            />
          </Field>
          <Field
            label={t("resources.workflowForm.skills")}
            htmlFor="workflow-skills"
            hint={t("resources.workflowForm.skillsHint")}
          >
            <textarea
              id="workflow-skills"
              name="workflow-skills"
              defaultValue={initial?.skill_urls.join("\n")}
              maxLength={20010}
              rows={2}
              className={formStyles.input}
              placeholder="https://github.com/…"
            />
          </Field>
          <Field
            label={t("resources.workflowForm.evaluation")}
            htmlFor="workflow-evaluation"
            hint={t("resources.workflowForm.evaluationHint")}
          >
            <input
              id="workflow-evaluation"
              name="workflow-evaluation"
              defaultValue={initial?.evaluation_id || ""}
              maxLength={2000}
              className={formStyles.input}
              placeholder={t("resources.workflowForm.evaluationPlaceholder")}
            />
          </Field>
          <Field label={t("resources.workflowForm.notes")} htmlFor="workflow-notes">
            <textarea
              id="workflow-notes"
              name="workflow-notes"
              defaultValue={initial?.notes || ""}
              maxLength={3000}
              rows={3}
              className={formStyles.input}
              placeholder={t("resources.workflowForm.notesPlaceholder")}
            />
          </Field>
        </div>
      </details>
      <p className={formStyles.hint}>
        {reviewed
          ? t("resources.workflowForm.publicAfterReview")
          : t("resources.workflowForm.publicOnceListed")}
      </p>
    </div>
  );
}
