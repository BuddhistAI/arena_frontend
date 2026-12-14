import { useState } from "react";
import { Plus, X } from "lucide-react";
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
  const [manualId, setManualId] = useState("");
  const add = (modelId: string) => {
    const clean = modelId.trim();
    if (
      clean &&
      clean.length <= 180 &&
      value.length < max &&
      !value.includes(clean)
    )
      onChange([...value, clean]);
    setManualId("");
  };
  return (
    <div>
      <label htmlFor={id} className={formStyles.label}>
        {label}
      </label>
      {value.length > 0 && (
        <ul
          className="mb-3 flex flex-wrap gap-2"
          aria-label={`Selected ${label.toLowerCase()}`}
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
                  aria-label={`Remove ${modelId}`}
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
          {models.length > 0 ? (
            <ModelCombobox
              id={id}
              models={models.filter((model) => !value.includes(model.id))}
              value=""
              onChange={add}
            />
          ) : (
            <div className="flex items-start gap-2">
              <input
                id={id}
                value={manualId}
                onChange={(event) => setManualId(event.target.value)}
                maxLength={180}
                placeholder={loading ? "Loading models…" : "provider/model-id"}
                aria-label={`Add ${label.toLowerCase()}`}
                className={`${formStyles.input} min-w-0 flex-1`}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    add(manualId);
                  }
                }}
              />
              <button
                type="button"
                onClick={() => add(manualId)}
                disabled={!manualId.trim()}
                className={formStyles.secondary}
              >
                <Plus className="size-4" aria-hidden />
                Add
              </button>
            </div>
          )}
          {Boolean(error) && (
            <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
              The model list could not be loaded. You can enter a provider’s
              model ID; availability is checked when you publish.
            </p>
          )}
        </>
      )}
      {hint && <p className={formStyles.hint}>{hint}</p>}
      {value.length >= max && !disabled && (
        <p className={formStyles.hint}>Up to {max} models can be selected.</p>
      )}
    </div>
  );
}
