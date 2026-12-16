import { useRef, useState } from "react";
import { Plus, X } from "lucide-react";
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
        <Field label="Task" htmlFor="workflow-task">
          <input
            id="workflow-task"
            name="workflow-task"
            defaultValue={initial?.task}
            required
            maxLength={80}
            className={formStyles.input}
            placeholder="For example, translate a commentary"
          />
        </Field>
        <Field
          label="Models (optional)"
          htmlFor="workflow-models"
          hint="Separate model names or IDs with commas. Leave blank if it works with any model."
        >
          <input
            id="workflow-models"
            name="workflow-models"
            defaultValue={initial?.model_ids.join(", ")}
            maxLength={4000}
            className={formStyles.input}
            placeholder="Provider/model name and version"
          />
        </Field>
        <Field label="Input language" htmlFor="workflow-input-language">
          <input
            id="workflow-input-language"
            name="workflow-input-language"
            defaultValue={
              initial ? platformLanguageName(initial.input_language) : undefined
            }
            required
            maxLength={40}
            className={formStyles.input}
            placeholder="For example, Tibetan"
          />
        </Field>
        <Field
          label="Output language"
          htmlFor="workflow-output-language"
          hint="For a single-language task, use the same language in both fields."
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
            placeholder="For example, English"
          />
        </Field>
      </div>
      <fieldset className="space-y-4">
        <legend className="mb-1 text-base font-semibold">
          How to use this workflow
        </legend>
        <p className={formStyles.hint}>
          Describe what someone needs to do, in order. Include setup and how you
          check the result.
        </p>
        {steps.map((id, index) => (
          <div key={id} className="flex items-start gap-2">
            <div className="min-w-0 flex-1">
              <Field
                label={`Step ${index + 1}`}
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
                aria-label={`Remove step ${index + 1}`}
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
          Add a step
        </button>
      </fieldset>
      <details
        open={hasDetails}
        className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
        <summary className="cursor-pointer text-sm font-medium text-neutral-700 dark:text-neutral-200">
          Prompt, skills & evaluation evidence (optional)
        </summary>
        <div className="mt-4 space-y-4">
          <Field
            label="Reusable prompt"
            htmlFor="workflow-prompt"
            hint="Use placeholders for text or files someone needs to supply."
          >
            <textarea
              id="workflow-prompt"
              name="workflow-prompt"
              defaultValue={initial?.prompt || ""}
              maxLength={16000}
              rows={6}
              className={formStyles.input}
              placeholder="Paste the instructions that make this setup useful."
            />
          </Field>
          <Field
            label="Skill links"
            htmlFor="workflow-skills"
            hint="One public GitHub or other skill link per line, up to 10."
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
            label="Evaluation link"
            htmlFor="workflow-evaluation"
            hint="Optional public evaluation or leaderboard link. A link does not independently verify this setup."
          >
            <input
              id="workflow-evaluation"
              name="workflow-evaluation"
              defaultValue={initial?.evaluation_id || ""}
              maxLength={2000}
              className={formStyles.input}
              placeholder="Paste a BuddhistAI evaluation link or ID"
            />
          </Field>
          <Field label="Limitations and notes" htmlFor="workflow-notes">
            <textarea
              id="workflow-notes"
              name="workflow-notes"
              defaultValue={initial?.notes || ""}
              maxLength={3000}
              rows={3}
              className={formStyles.input}
              placeholder="Where does it work well? What still needs a human check?"
            />
          </Field>
        </div>
      </details>
      <p className={formStyles.hint}>
        {reviewed
          ? "This setup will be public after review."
          : "This setup is public once it is listed."}{" "}
        Share material you have
        permission to publish, and leave out API keys, passwords, and private
        data.
      </p>
    </div>
  );
}
