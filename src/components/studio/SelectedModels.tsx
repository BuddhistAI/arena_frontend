import { X } from "lucide-react";
import { useTranslation } from "react-i18next";
import type { OpenRouterModel } from "../../types/arenaModel";

/** Where a model in the list came from: the model assistant, or the person. */
export function OriginTag({ suggested }: { suggested: boolean }) {
  const { t } = useTranslation();
  return (
    <span className={`inline-block rounded-full px-2 py-0.5 text-[11px] font-medium ${suggested
      ? "bg-indigo-50 text-indigo-800 dark:bg-indigo-500/20 dark:text-indigo-200"
      : "bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200"}`}>
      {t(suggested ? "studio.configurations.suggested" : "studio.configurations.yours")}
    </span>
  );
}

// The list of what will be compared, with AI grading: one row per model.
// Every model gets the same instructions, so there is no skill to choose here.
export default function SelectedModels({ value, onChange, models = [], locked, suggested }: {
  value: string[];
  onChange: (value: string[]) => void;
  models?: OpenRouterModel[];
  locked: boolean;
  suggested?: ReadonlySet<string>;
}) {
  const { t } = useTranslation();
  const catalogue = new Map(models.map(model => [model.id, model]));
  const tagged = !!suggested?.size && !locked;
  return (
    <ul className="space-y-2" aria-label={t("studio.configurations.title")}>
      {value.map(id => {
        const model = catalogue.get(id);
        const name = model?.name || id;
        return (
          <li key={id} className="flex items-start gap-2 rounded-xl border border-neutral-200 bg-white p-3 dark:border-neutral-700 dark:bg-neutral-900">
            <div className="min-w-0 flex-1">
              <p className="font-semibold leading-snug [overflow-wrap:anywhere]">{name}</p>
              <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-neutral-600 [overflow-wrap:anywhere] dark:text-neutral-300">
                <span>{[model?.provider, id !== name ? id : null].filter(Boolean).join(" · ")}</span>
                {tagged && <OriginTag suggested={!!suggested?.has(id)} />}
              </p>
            </div>
            {!locked && (
              <button type="button" aria-label={t("studioSetup.models.remove", { model: id })}
                className="shrink-0 rounded-lg p-2 text-neutral-500 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                onClick={() => onChange(value.filter(item => item !== id))}>
                <X size={18} aria-hidden />
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}
