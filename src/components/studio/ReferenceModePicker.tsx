import { useTranslation } from "react-i18next";
import type { ReferenceMode } from "../../types/contributions";

export default function ReferenceModePicker({
  value,
  onChange,
  disabled = false,
}: {
  value: ReferenceMode;
  onChange: (mode: ReferenceMode) => void;
  disabled?: boolean;
}) {
  const { t } = useTranslation();
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-medium text-neutral-800 dark:text-neutral-200">
        {t("studioSetup.referenceMode.legend")}
      </legend>
      <div
        className="grid gap-3 sm:grid-cols-2"
        role="group"
        aria-label={t("studioSetup.referenceMode.groupLabel")}
      >
        {(
          [
            { id: "blind" },
            { id: "reference" },
          ] as const
        ).map((option) => (
          <button
            key={option.id}
            type="button"
            disabled={disabled}
            aria-pressed={value === option.id}
            onClick={() => onChange(option.id)}
            className={`rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 disabled:cursor-default ${value === option.id ? "border-primary-500 bg-primary-50 dark:border-primary-400 dark:bg-primary-950/50" : "border-neutral-200 hover:border-primary-300 dark:border-neutral-700"}`}
          >
            <span className="block text-sm font-semibold">{t(`studioSetup.referenceMode.${option.id}.title`)}</span>
            <span className="mt-1 block text-sm leading-6 text-neutral-500 dark:text-neutral-400">
              {t(`studioSetup.referenceMode.${option.id}.description`)}
            </span>
          </button>
        ))}
      </div>
      {value === "reference" && (
        <p className="mt-2 text-sm leading-6 text-neutral-500 dark:text-neutral-400">
          {t("studioSetup.referenceMode.referenceHint")}
        </p>
      )}
    </fieldset>
  );
}
