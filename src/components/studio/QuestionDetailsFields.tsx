import { useTranslation } from "react-i18next";
import { DIFFICULTIES, QUESTION_TYPES, type QuestionDetails } from "../../types/platform";
import { compactQuestionDetails, type QuestionDetailsInput } from "./questionSource";
import { Field } from "./FormUI";
import { formStyles } from "./formUtils";

/** Optional details for one question added in Studio. */
export default function QuestionDetailsFields({
  value,
  onChange,
}: {
  value: QuestionDetailsInput;
  onChange: (value: QuestionDetailsInput) => void;
}) {
  const { t } = useTranslation();
  const set = (changes: QuestionDetailsInput) => onChange({ ...value, ...changes });
  return (
    <details className="group" open={compactQuestionDetails(value) ? true : undefined}>
      <summary className="cursor-pointer py-1 text-sm font-medium text-primary-700 dark:text-primary-300">
        {t("studioSetup.testCases.details.title")}
      </summary>
      <p className={formStyles.hint}>{t("studioSetup.testCases.details.hint")}</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <Field label={t("platform.questionDetails.fields.text_reference")} htmlFor="case-text-reference">
          <input
            id="case-text-reference"
            type="text"
            maxLength={200}
            value={value.text_reference ?? ""}
            onChange={(event) => set({ text_reference: event.target.value })}
            placeholder={t("studioSetup.testCases.details.textReferencePlaceholder")}
            className={formStyles.input}
          />
        </Field>
        <Field label={t("platform.questionDetails.fields.topic")} htmlFor="case-topic">
          <input
            id="case-topic"
            type="text"
            maxLength={200}
            value={value.topic ?? ""}
            onChange={(event) => set({ topic: event.target.value })}
            placeholder={t("studioSetup.testCases.details.topicPlaceholder")}
            className={formStyles.input}
          />
        </Field>
        <Field label={t("platform.questionDetails.fields.question_type")} htmlFor="case-question-type">
          <select
            id="case-question-type"
            value={value.question_type ?? ""}
            onChange={(event) =>
              set({ question_type: (event.target.value || undefined) as QuestionDetails["question_type"] })
            }
            className={formStyles.input}
          >
            <option value="">{t("studioSetup.testCases.details.notSet")}</option>
            {QUESTION_TYPES.map((type) => (
              <option key={type} value={type}>
                {t(`platform.questionDetails.types.${type}`)}
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("platform.questionDetails.fields.difficulty")} htmlFor="case-difficulty">
            <select
              id="case-difficulty"
              value={value.difficulty ?? ""}
              onChange={(event) =>
                set({ difficulty: (event.target.value || undefined) as QuestionDetails["difficulty"] })
              }
              className={formStyles.input}
            >
              <option value="">{t("studioSetup.testCases.details.notSet")}</option>
              {DIFFICULTIES.map((difficulty) => (
                <option key={difficulty} value={difficulty}>
                  {t(`platform.questionDetails.difficulties.${difficulty}`)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t("platform.questionDetails.fields.marks")} htmlFor="case-marks">
            <input
              id="case-marks"
              type="number"
              min={0}
              max={1000}
              step="any"
              value={value.marks ?? ""}
              onChange={(event) => set({ marks: event.target.value })}
              className={formStyles.input}
            />
          </Field>
        </div>
      </div>
    </details>
  );
}
