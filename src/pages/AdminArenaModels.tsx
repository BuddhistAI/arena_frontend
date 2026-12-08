import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  ArrowLeft,
  Check,
  Loader2,
  Pencil,
  Plus,
  Power,
  PowerOff,
  Search,
  X,
} from "lucide-react";
import { useCurrentUser } from "../hooks/useUsers";
import {
  useAddArenaModel,
  useArenaModelPool,
  useOpenRouterModels,
  useUpdateArenaModel,
} from "../hooks/useArenaModels";
import type { ArenaModel, OpenRouterModel } from "../types/arenaModel";

const inputClass =
  "w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const buttonClass =
  "inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
const primaryButtonClass = `${buttonClass} bg-blue-600 text-white hover:bg-blue-700`;
const secondaryButtonClass = `${buttonClass} border border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700`;
const actionClass =
  "inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
const neutralActionClass = `${actionClass} border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700`;
const errorClass =
  "p-4 rounded-lg bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 text-sm text-red-700 dark:text-red-300";

// The backend sends UTC times without a zone suffix.
const formatDate = (utc: string) =>
  new Date(/[zZ]|[+-]\d\d:\d\d$/.test(utc) ? utc : `${utc}Z`).toLocaleDateString(
    undefined,
    { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }
  );

const matchesSearch = (model: OpenRouterModel, search: string) => {
  const needle = search.trim().toLowerCase();
  return (
    !needle ||
    model.name.toLowerCase().includes(needle) ||
    model.id.toLowerCase().includes(needle)
  );
};

function AddModelView({ onBack }: { onBack: () => void }) {
  const { t } = useTranslation();
  const [search, setSearch] = useState("");
  const openRouter = useOpenRouterModels(true);
  const addModel = useAddArenaModel();

  const models = useMemo(
    () =>
      (openRouter.data?.models ?? []).filter((model) =>
        matchesSearch(model, search)
      ),
    [openRouter.data, search]
  );

  const price = (model: OpenRouterModel) =>
    model.prompt_price_per_million === null ||
    model.completion_price_per_million === null
      ? t("arenaModelPool.priceVaries")
      : t("arenaModelPool.price", {
          prompt: model.prompt_price_per_million,
          completion: model.completion_price_per_million,
        });

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <button type="button" onClick={onBack} className={secondaryButtonClass}>
          <ArrowLeft className="w-4 h-4" />
          {t("arenaModelPool.backToPool")}
        </button>
      </div>
      <div>
        <h2 className="text-xl font-semibold text-neutral-900 dark:text-white">
          {t("arenaModelPool.addModelTitle")}
        </h2>
        <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
          {t("arenaModelPool.addModelHint")}
        </p>
      </div>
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
      {addModel.isError && (
        <div className={errorClass}>{addModel.error.message}</div>
      )}
      {openRouter.isLoading && (
        <div className="flex items-center gap-2 text-sm text-neutral-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t("arenaModelPool.loadingOpenRouter")}
        </div>
      )}
      {openRouter.isError && (
        <div className={errorClass}>{openRouter.error.message}</div>
      )}
      {openRouter.isSuccess && models.length === 0 && (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {t("arenaModelPool.noMatches")}
        </p>
      )}
      {models.length > 0 && (
        <ul className="divide-y divide-neutral-200 dark:divide-neutral-700 border border-neutral-200 dark:border-neutral-700 rounded-lg bg-white dark:bg-neutral-800">
          {models.map((model) => {
            const adding = addModel.isPending && addModel.variables === model.id;
            return (
              <li
                key={model.id}
                className={`flex items-center justify-between gap-4 px-4 py-3 ${
                  model.in_pool ? "opacity-50" : ""
                }`}
              >
                <div className="min-w-0">
                  <div className="font-medium text-neutral-900 dark:text-white truncate">
                    {model.name}
                  </div>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 font-mono truncate">
                    {model.id}
                  </div>
                  <div className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                    {t("arenaModelPool.released", {
                      date: formatDate(model.released_at),
                    })}
                    {" · "}
                    {price(model)}
                  </div>
                </div>
                {model.in_pool ? (
                  <span className="text-sm text-neutral-500 dark:text-neutral-400 shrink-0">
                    {t("arenaModelPool.inPool")}
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => addModel.mutate(model.id)}
                    disabled={addModel.isPending}
                    className={`${primaryButtonClass} shrink-0`}
                  >
                    {adding ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    {t("arenaModelPool.add")}
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

// One pool entry: inline display-name edit and Disable / Enable. There is no
// delete, so every Rating keeps a name.
function ArenaModelRow({
  model,
  removedByOpenRouter,
}: {
  model: ArenaModel;
  removedByOpenRouter: boolean;
}) {
  const { t } = useTranslation();
  const update = useUpdateArenaModel();
  const [newName, setNewName] = useState<string | null>(null);

  const saveName = () => {
    const name = newName?.trim();
    if (!name || name === model.display_name) {
      setNewName(null);
      return;
    }
    update.mutate(
      { id: model.id, changes: { display_name: name } },
      { onSuccess: () => setNewName(null) }
    );
  };

  const toggleEnabled = () =>
    update.mutate({ id: model.id, changes: { enabled: !model.enabled } });

  return (
    <tr className="align-top">
      <td className="px-4 py-2 text-neutral-900 dark:text-white">
        {newName === null ? (
          model.display_name
        ) : (
          <form
            className="flex items-center gap-2"
            onSubmit={(event) => {
              event.preventDefault();
              saveName();
            }}
          >
            <input
              autoFocus
              aria-label={t("arenaModelPool.displayName")}
              value={newName}
              onChange={(event) => setNewName(event.target.value)}
              className={`${inputClass} py-1`}
            />
            <button
              type="submit"
              disabled={update.isPending || newName.trim() === ""}
              className={`${actionClass} border-blue-600 text-blue-700 dark:text-blue-300`}
              aria-label={t("arenaModelPool.saveName")}
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setNewName(null)}
              className={neutralActionClass}
              aria-label={t("arenaModelPool.cancel")}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
        {update.isError && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400 mt-1">
            {update.error.message}
          </p>
        )}
      </td>
      <td className="px-4 py-2 font-mono text-xs text-neutral-600 dark:text-neutral-300">
        {model.id}
      </td>
      <td className="px-4 py-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`px-2 py-0.5 rounded-full text-xs font-medium ${
              model.enabled
                ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
                : "bg-neutral-100 text-neutral-600 dark:bg-neutral-700 dark:text-neutral-300"
            }`}
          >
            {model.enabled
              ? t("arenaModelPool.enabled")
              : t("arenaModelPool.disabled")}
          </span>
          {removedByOpenRouter && (
            <span
              className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
              title={t("arenaModelPool.removedByOpenRouterHint")}
            >
              {t("arenaModelPool.removedByOpenRouter")}
            </span>
          )}
        </div>
      </td>
      <td className="px-4 py-2 text-neutral-600 dark:text-neutral-300">
        {formatDate(model.created_at)}
      </td>
      <td className="px-4 py-2">
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setNewName(model.display_name)}
            disabled={update.isPending || newName !== null}
            className={neutralActionClass}
          >
            <Pencil className="w-3.5 h-3.5 mr-1" />
            {t("arenaModelPool.rename")}
          </button>
          <button
            type="button"
            onClick={toggleEnabled}
            disabled={update.isPending}
            className={
              model.enabled && removedByOpenRouter
                ? `${actionClass} border-red-500 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20`
                : neutralActionClass
            }
          >
            {model.enabled ? (
              <PowerOff className="w-3.5 h-3.5 mr-1" />
            ) : (
              <Power className="w-3.5 h-3.5 mr-1" />
            )}
            {model.enabled
              ? t("arenaModelPool.disable")
              : t("arenaModelPool.enable")}
          </button>
        </div>
      </td>
    </tr>
  );
}

function PoolView({ onAdd }: { onAdd: () => void }) {
  const { t } = useTranslation();
  const pool = useArenaModelPool();
  // Fetched live when the pool opens, to mark entries OpenRouter dropped.
  const openRouter = useOpenRouterModels(true);
  const removedIds = useMemo(
    () =>
      new Set(
        (openRouter.data?.removed_by_openrouter ?? []).map((model) => model.id)
      ),
    [openRouter.data]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-neutral-900 dark:text-white">
            {t("arenaModelPool.title")}
          </h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-1">
            {t("arenaModelPool.subtitle")}
          </p>
        </div>
        <button type="button" onClick={onAdd} className={primaryButtonClass}>
          <Plus className="w-4 h-4" />
          {t("arenaModelPool.addModel")}
        </button>
      </div>
      {pool.isLoading && (
        <div className="flex items-center gap-2 text-sm text-neutral-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t("arenaModelPool.loadingPool")}
        </div>
      )}
      {pool.isError && <div className={errorClass}>{pool.error.message}</div>}
      {openRouter.isError && (
        <p className="text-sm text-amber-700 dark:text-amber-300">
          {t("arenaModelPool.openRouterCheckFailed", {
            error: openRouter.error.message,
          })}
        </p>
      )}
      {pool.isSuccess && pool.data.length === 0 && (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {t("arenaModelPool.empty")}
        </p>
      )}
      {pool.isSuccess && pool.data.length > 0 && (
        <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-700 rounded-lg bg-white dark:bg-neutral-800">
          <table className="w-full text-sm">
            <thead className="text-left text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-700">
              <tr>
                <th className="px-4 py-2 font-medium">
                  {t("arenaModelPool.displayName")}
                </th>
                <th className="px-4 py-2 font-medium">
                  {t("arenaModelPool.openRouterId")}
                </th>
                <th className="px-4 py-2 font-medium">
                  {t("arenaModelPool.status")}
                </th>
                <th className="px-4 py-2 font-medium">
                  {t("arenaModelPool.added")}
                </th>
                <th className="px-4 py-2 font-medium sr-only">
                  {t("arenaModelPool.actions")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-700">
              {pool.data.map((model) => (
                <ArenaModelRow
                  key={model.id}
                  model={model}
                  removedByOpenRouter={removedIds.has(model.id)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

// Admin page for the Arena Model Pool: the pool (rename, disable, enable;
// entries OpenRouter no longer lists are marked), and an Add model view
// listing OpenRouter's models live.
export default function AdminArenaModels() {
  const { t } = useTranslation();
  const { data: currentUser, isLoading } = useCurrentUser();
  const [adding, setAdding] = useState(false);
  const isAdmin = currentUser?.data?.role === "admin";

  if (isLoading) {
    return (
      <div className="flex items-center gap-2 text-sm text-neutral-500">
        <Loader2 className="w-4 h-4 animate-spin" />
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className={`${errorClass} text-center`}>
          <h1 className="text-2xl font-bold text-red-900 dark:text-red-100 mb-2">
            {t("arenaModelPool.accessDenied")}
          </h1>
          <p>{t("arenaModelPool.adminOnly")}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto">
      {adding ? (
        <AddModelView onBack={() => setAdding(false)} />
      ) : (
        <PoolView onAdd={() => setAdding(true)} />
      )}
    </div>
  );
}
