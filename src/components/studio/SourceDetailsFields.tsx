import { useTranslation } from "react-i18next";
import type { SourceDetails } from "../../types/platform";
import { SOURCE_FIELDS } from "./questionSource";
import { Field } from "./FormUI";
import { formStyles } from "./formUtils";

// The "Source and curriculum" section of the Setup form.
export default function SourceDetailsFields({
  value,
  onChange,
  disabled = false,
}: {
  value: SourceDetails;
  onChange: (value: SourceDetails) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <div className="space-y-3">
      <p className={formStyles.hint}>{t("studioSetup.setup.source.hint")}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {SOURCE_FIELDS.map(({ key, max, long }) => {
          const id = `evaluation-source-${key}`;
          const props = {
            id,
            value: value[key] ?? "",
            maxLength: max,
            disabled,
            placeholder: t(`studioSetup.setup.source.${key}Placeholder`),
            className: formStyles.input,
            onChange: (event: { target: { value: string } }) =>
              onChange({ ...value, [key]: event.target.value }),
          };
          return (
            <div key={key} className={long ? "sm:col-span-2" : undefined}>
              <Field
                label={t(`platform.sourceDetails.fields.${key}`)}
                htmlFor={id}
                hint={key === "voter_notes" ? t("studioSetup.setup.source.voter_notesHint") : undefined}
              >
                {long ? <textarea rows={key === "voter_notes" ? 3 : 2} {...props} /> : <input type="text" {...props} />}
              </Field>
            </div>
          );
        })}
      </div>
    </div>
  );
}
