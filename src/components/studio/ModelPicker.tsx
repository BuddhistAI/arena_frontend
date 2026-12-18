import ModelSelection from "./ModelSelection";
import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import ModelCombobox from "../ModelCombobox";
import type { OpenRouterModel } from "../../types/arenaModel";
import { formStyles } from "./formUtils";

interface ModelPickerProps {
  id: string;
  label: string;
  value: string[];
  onChange: (value: string[]) => void;
  models?: OpenRouterModel[];
  loading?: boolean;
  error?: unknown;
  disabled?: boolean;
  max?: number;
  hint?: string;
}

export default function ModelPicker({
  id,
  label,
  value,
  onChange,
  models = [],
  loading,
  error,
  disabled,
  max = 20,
  hint,
}: ModelPickerProps) {
  const { t } = useTranslation();
  const add = (modelId: string) => {
    const clean = modelId.trim();
    if (
      clean &&
      clean.length <= 180 &&
      value.length < max &&
      !value.includes(clean)
    )
      onChange([...value, clean]);
  };
  return (
    <div>
      <label htmlFor={id} className={formStyles.label}>
        {label}
      </label>
      {value.length > 0 && (
        <ul
          className="mb-3 flex flex-wrap gap-2"
          aria-label={t("studioSetup.models.selected", { label: label.toLowerCase() })}
        >
          {value.map((modelId) => (
            <li
              key={modelId}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-primary-200 bg-primary-50 py-1.5 pl-3 pr-1.5 text-sm text-primary-800 dark:border-primary-800 dark:bg-primary-950 dark:text-primary-200"
            >
              <span className="break-all">
                {models.find((model) => model.id === modelId)?.name || modelId}
              </span>
              {!disabled && (
                <button
                  type="button"
                  className="shrink-0 rounded-full p-1 hover:bg-primary-100 dark:hover:bg-primary-900"
                  onClick={() =>
                    onChange(value.filter((item) => item !== modelId))
                  }
                  aria-label={t("studioSetup.models.remove", { model: modelId })}
                >
                  <X className="size-3.5" />
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {!disabled && value.length < max && (
        <>
          {models.length > 0 && id === "evaluation-models" ? (
            <ModelSelection id={id} models={models.filter(model => !value.includes(model.id))}
              selected={value} limit={max} add={batch => onChange([...value, ...batch.map(m => m.id)])} />
          ) : models.length > 0 ? (
            <ModelCombobox
              id={id}
              models={models.filter((model) => !value.includes(model.id))}
              value=""
              onChange={add}
            />
          ) : (
            <p role="status" className={formStyles.hint}>
              {loading ? t("studioSetup.models.loading") : error ? t("studioSetup.models.loadFailed") : t("studioSetup.models.noneEligible")}
            </p>
          )}
        </>
      )}
      {hint && <p className={formStyles.hint}>{hint}</p>}
      {value.length >= max && !disabled && (
        <p className={formStyles.hint}>{t("studioSetup.models.max", { count: max })}</p>
      )}
    </div>
  );
}
