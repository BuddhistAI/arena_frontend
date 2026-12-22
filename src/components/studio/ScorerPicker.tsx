import { useTranslation } from "react-i18next";
import { scorerExplanations } from "../../content/docs/scorerExplanations";
import { useScorers } from "../../hooks/useChallenges";
import type { ScorerParameter } from "../../types/challenge";
import type { ScorerChoice } from "../../types/contributions";
import { QueryState } from "../platform/PlatformUI";
import { Field } from "./FormUI";
import { formStyles } from "./formUtils";

/** One scorer setting. A blank value means the scorer's own default. */
function ParameterInput({
  id,
  spec,
  value,
  onChange,
  disabled,
}: {
  id: string;
  spec: ScorerParameter;
  value: unknown;
  onChange: (value: unknown) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  const shown = String(value ?? spec.default ?? "");
  const options = spec.type === "boolean" ? [true, false] : spec.enum;
  if (options)
    return (
      <select
        id={id}
        value={shown}
        disabled={disabled}
        onChange={(event) =>
          onChange(options.find((option) => String(option) === event.target.value) ?? "")
        }
        className={formStyles.input}
      >
        {spec.type !== "boolean" && <option value="">{t("studioSetup.scorer.useDefault")}</option>}
        {options.map((option) => (
          <option key={String(option)} value={String(option)}>
            {option === true ? t("studioSetup.scorer.yes") : option === false ? t("studioSetup.scorer.no") : String(option)}
          </option>
        ))}
      </select>
    );
  const numeric = spec.type === "number" || spec.type === "integer";
  return (
    <input
      id={id}
      type={numeric ? "number" : "text"}
      value={shown}
      disabled={disabled}
      onChange={(event) =>
        onChange(
          numeric && event.target.value !== ""
            ? Number(event.target.value)
            : event.target.value,
        )
      }
      min={spec.minimum ?? spec.exclusiveMinimum}
      max={spec.maximum ?? spec.exclusiveMaximum}
      step={spec.type === "integer" ? "1" : "any"}
      className={formStyles.input}
    />
  );
}

/** The scoring method for script scoring, with that scorer's own settings. */
export default function ScorerPicker({
  value,
  onChange,
  disabled,
  only,
  hidden = [],
}: {
  value: ScorerChoice | null;
  onChange: (value: ScorerChoice | null) => void;
  disabled?: boolean;
  /** The one method an exam paper can use; its settings can still be changed. */
  only?: string;
  /** Settings that the exam paper already decides. */
  hidden?: string[];
}) {
  const scorers = useScorers();
  const { t } = useTranslation();
  const scorer = scorers.data?.find((item) => item.name === value?.name);
  return (
    <QueryState
      loading={scorers.isLoading}
      error={scorers.error}
      onRetry={() => void scorers.refetch()}
    >
      <div className="space-y-5">
        <Field
          label={t("studioSetup.scorer.label")}
          htmlFor="evaluation-scorer"
          hint={only ? undefined : disabled ? t("studioSetup.scorer.fixedHint") : t("studioSetup.scorer.hint")}
        >
          <select
            id="evaluation-scorer"
            value={value?.name ?? ""}
            disabled={disabled}
            onChange={(event) =>
              onChange(
                event.target.value
                  ? { name: event.target.value, params: {} }
                  : null,
              )
            }
            className={formStyles.input}
          >
            {!only && <option value="">{t("studioSetup.scorer.choose")}</option>}
            {scorers.data?.filter((item) => !only || item.name === only).map((item) => (
              <option key={item.name} value={item.name}>
                {item.label}
              </option>
            ))}
          </select>
        </Field>
        {value && scorer && (
          <>
            <p className="rounded-lg bg-neutral-50 p-3.5 text-sm leading-6 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-400">
              <span className="font-medium">
                {scorer.direction === "lower_is_better"
                  ? t("studioSetup.scorer.lowerIsBetter")
                  : t("studioSetup.scorer.higherIsBetter")}
              </span>{" "}
              {scorerExplanations[scorer.name]?.replace(/`/g, "")}
            </p>
            <div className="grid gap-4 empty:hidden sm:grid-cols-2">
              {Object.entries(scorer.parameter_schema.properties ?? {}).filter(([name]) => !hidden.includes(name)).map(
                ([name, spec]) => (
                  <Field
                    key={name}
                    label={name.replace(/_/g, " ")}
                    htmlFor={`scorer-param-${name}`}
                    hint={spec.description}
                  >
                    <ParameterInput
                      id={`scorer-param-${name}`}
                      spec={spec}
                      value={value.params[name]}
                      disabled={disabled}
                      onChange={(next) =>
                        onChange({
                          ...value,
                          params: { ...value.params, [name]: next },
                        })
                      }
                    />
                  </Field>
                ),
              )}
            </div>
          </>
        )}
      </div>
    </QueryState>
  );
}
