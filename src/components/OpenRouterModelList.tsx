import { useMemo, useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Loader2, Search } from "lucide-react";
import type { OpenRouterModel } from "../types/arenaModel";
import { formatUtc } from "../utils/arena";

const inputClass =
  "w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const errorClass =
  "p-3 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300";

const formatDate = (utc: string) =>
  formatUtc(utc, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });

const matchesSearch = (model: OpenRouterModel, search: string) => {
  const needle = search.trim().toLowerCase();
  return (
    !needle ||
    model.name.toLowerCase().includes(needle) ||
    model.id.toLowerCase().includes(needle)
  );
};

interface OpenRouterModelListProps<M extends OpenRouterModel> {
  // OpenRouter's live list, newest first, as the backend sends it.
  models: M[] | undefined;
  isLoading: boolean;
  error: Error | null;
  // What the admin can do with a model (Add, Select, Choose...).
  renderAction: (model: M) => ReactNode;
  // Greyed out, e.g. already in the pool.
  isDimmed?: (model: M) => boolean;
}

// OpenRouter's text models with a search box: name, id, release date and
// price per model, and an action per model. Shared by a pool's Add model,
// a new Arena Challenge's starting models and Try prompt.
export default function OpenRouterModelList<M extends OpenRouterModel>({
  models,
  isLoading,
  error,
  renderAction,
  isDimmed = () => false,
}: OpenRouterModelListProps<M>) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const shown = useMemo(
    () => (models ?? []).filter((model) => matchesSearch(model, search)),
    [models, search]
  );

  const price = (model: OpenRouterModel) =>
    model.prompt_price_per_million === null || model.completion_price_per_million === null
      ? t("arenaModelPool.priceVaries")
      : t("arenaModelPool.price", {
          prompt: model.prompt_price_per_million,
          completion: model.completion_price_per_million,
        });

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400" />
        <input
          type="search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder={t("arenaModelPool.searchPlaceholder")}
          className={`${inputClass} pl-9`}
          aria-label={t("arenaModelPool.searchPlaceholder")}
        />
      </div>
      {isLoading && (
        <div className="flex items-center gap-2 text-sm text-neutral-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t("arenaModelPool.loadingOpenRouter")}
        </div>
      )}
      {error && <div className={errorClass}>{error.message}</div>}
      {models && shown.length === 0 && (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {t("arenaModelPool.noMatches")}
        </p>
      )}
      {shown.length > 0 && (
        <ul className="max-h-80 overflow-y-auto divide-y divide-neutral-200 dark:divide-neutral-700 border border-neutral-200 dark:border-neutral-700 rounded-lg bg-white dark:bg-neutral-800">
          {shown.map((model) => (
            <li
              key={model.id}
              className={`flex items-center justify-between gap-4 px-4 py-2.5 ${
                isDimmed(model) ? "opacity-50" : ""
              }`}
            >
              <div className="min-w-0">
                <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">
                  {model.name}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono truncate">
                  {model.id}
                </div>
                <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
                  {t("arenaModelPool.released", { date: formatDate(model.released_at) })}
                  {" · "}
                  {price(model)}
                </div>
              </div>
              <div className="shrink-0">{renderAction(model)}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
