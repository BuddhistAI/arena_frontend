import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import {
  useAddArenaModel,
  useArenaModelPool,
  usePoolOpenRouterModels,
  useRemoveArenaModel,
  useRenameArenaModel,
} from "../hooks/useArenaModels";
import type { ArenaChallenge } from "../types/arenaChallenge";
import type { PoolMember } from "../types/arenaModel";
import { formatUtc } from "../utils/arena";
import OpenRouterModelList from "./OpenRouterModelList";

const inputClass =
  "w-full px-3 py-1 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const buttonClass =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
const primaryButtonClass = `${buttonClass} bg-blue-600 text-white hover:bg-blue-700`;
const secondaryButtonClass = `${buttonClass} border border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700`;
const actionClass =
  "inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
const neutralActionClass = `${actionClass} border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700`;
const errorClass = "text-sm text-red-600 dark:text-red-400";

const formatDate = (utc: string) =>
  formatUtc(utc, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });

// OpenRouter's live list with this pool's members greyed out; Add puts a
// model in this pool only.
function AddModelView({ arenaChallengeId, onBack }: { arenaChallengeId: string; onBack: () => void }) {
  const { t } = useTranslation();
  const openRouter = usePoolOpenRouterModels(arenaChallengeId, true);
  const addModel = useAddArenaModel(arenaChallengeId);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h4 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100">
            {t("arenaModelPool.addModelTitle")}
          </h4>
          <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-0.5">
            {t("arenaModelPool.addModelHint")}
          </p>
        </div>
        <button type="button" onClick={onBack} className={secondaryButtonClass}>
          <ArrowLeft className="w-3.5 h-3.5" />
          {t("arenaModelPool.backToPool")}
        </button>
      </div>
      {addModel.isError && (
        <p role="alert" className={errorClass}>
          {addModel.error.message}
        </p>
      )}
      <OpenRouterModelList
        models={openRouter.data?.models}
        isLoading={openRouter.isLoading}
        error={openRouter.error}
        isDimmed={(model) => model.in_pool}
        renderAction={(model) =>
          model.in_pool ? (
            <span className="text-xs text-neutral-500 dark:text-neutral-400">
              {t("arenaModelPool.inPool")}
            </span>
          ) : (
            <button
              type="button"
              onClick={() => addModel.mutate(model.id)}
              disabled={addModel.isPending}
              className={primaryButtonClass}
            >
              {addModel.isPending && addModel.variables === model.id ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Plus className="w-3.5 h-3.5" />
              )}
              {t("arenaModelPool.add")}
            </button>
          )
        }
      />
    </div>
  );
}

// One pool member: inline display-name edit (shared by every pool) and
// Remove (from this pool only; its Rating stays).
function PoolMemberRow({
  arenaChallengeId,
  member,
  canChange,
  removedByOpenRouter,
}: {
  arenaChallengeId: string;
  member: PoolMember;
  canChange: boolean;
  removedByOpenRouter: boolean;
}) {
  const { t } = useTranslation();
  const rename = useRenameArenaModel();
  const removeModel = useRemoveArenaModel(arenaChallengeId);
  const [newName, setNewName] = useState<string | null>(null);
  const error = rename.error ?? removeModel.error;
  const busy = rename.isPending || removeModel.isPending;

  const saveName = () => {
    const name = newName?.trim();
    if (!name || name === member.display_name) {
      setNewName(null);
      return;
    }
    rename.mutate({ id: member.id, displayName: name }, { onSuccess: () => setNewName(null) });
  };

  const remove = () => {
    if (window.confirm(t("arenaModelPool.removeConfirm", { name: member.display_name }))) {
      removeModel.mutate(member.id);
    }
  };

  return (
    <tr className="align-top">
      <td className="px-3 py-2 text-neutral-900 dark:text-white">
        {newName === null ? (
          <div className="flex flex-wrap items-center gap-1.5">
            {member.display_name}
            {removedByOpenRouter && (
              <span
                className="px-2 py-0.5 rounded-full text-xs font-medium bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300"
                title={t("arenaModelPool.removedByOpenRouterHint")}
              >
                {t("arenaModelPool.removedByOpenRouter")}
              </span>
            )}
          </div>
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
              className={inputClass}
            />
            <button
              type="submit"
              disabled={busy || newName.trim() === ""}
              className={`${actionClass} border-blue-600 text-blue-700 dark:text-blue-300`}
              aria-label={t("arenaModelPool.saveName")}
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setNewName(null)}
              className={neutralActionClass}
              aria-label={t("common.cancel")}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        )}
        {error && (
          <p role="alert" className="text-xs text-red-600 dark:text-red-400 mt-1">
            {error.message}
          </p>
        )}
      </td>
      <td className="px-3 py-2 font-mono text-xs text-neutral-600 dark:text-neutral-300">
        {member.id}
      </td>
      <td className="px-3 py-2 text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
        {formatDate(member.added_at)}
      </td>
      <td className="px-3 py-2">
        <div className="flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={() => setNewName(member.display_name)}
            disabled={busy || newName !== null}
            className={neutralActionClass}
            title={t("arenaModelPool.renameHint")}
          >
            <Pencil className="w-3.5 h-3.5 mr-1" />
            {t("arenaModelPool.rename")}
          </button>
          {canChange && (
            <button
              type="button"
              onClick={remove}
              disabled={busy}
              className={
                removedByOpenRouter
                  ? `${actionClass} border-red-500 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20`
                  : neutralActionClass
              }
            >
              <Trash2 className="w-3.5 h-3.5 mr-1" />
              {t("arenaModelPool.remove")}
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

// An Arena Challenge's Arena Model Pool: the models its new Battles draw
// from. Members OpenRouter no longer lists are marked. A Closed Arena
// Challenge's pool is shown but cannot change.
export default function ArenaModelPool({ arenaChallenge }: { arenaChallenge: ArenaChallenge }) {
  const { t } = useTranslation();
  const [adding, setAdding] = useState(false);
  const canChange = arenaChallenge.status === "live";
  const pool = useArenaModelPool(arenaChallenge.id);
  // Fetched live when the pool opens, to mark members OpenRouter dropped.
  const openRouter = usePoolOpenRouterModels(arenaChallenge.id, !adding);
  const removedIds = useMemo(
    () => new Set((openRouter.data?.removed_by_openrouter ?? []).map((member) => member.id)),
    [openRouter.data]
  );

  if (adding) {
    return <AddModelView arenaChallengeId={arenaChallenge.id} onBack={() => setAdding(false)} />;
  }

  return (
    <div className="space-y-3">
      <div className="flex items-start justify-between gap-4">
        <p className="text-xs text-neutral-500 dark:text-neutral-400">
          {canChange ? t("arenaModelPool.subtitle") : t("arenaModelPool.closedHint")}
        </p>
        {canChange && (
          <button type="button" onClick={() => setAdding(true)} className={primaryButtonClass}>
            <Plus className="w-3.5 h-3.5" />
            {t("arenaModelPool.addModel")}
          </button>
        )}
      </div>
      {pool.isLoading && (
        <div className="flex items-center gap-2 text-sm text-neutral-500">
          <Loader2 className="w-4 h-4 animate-spin" />
          {t("arenaModelPool.loadingPool")}
        </div>
      )}
      {pool.isError && (
        <p role="alert" className={errorClass}>
          {pool.error.message}
        </p>
      )}
      {openRouter.isError && (
        <p className="text-xs text-amber-700 dark:text-amber-300">
          {t("arenaModelPool.openRouterCheckFailed", { error: openRouter.error.message })}
        </p>
      )}
      {pool.isSuccess && pool.data.length < 2 && canChange && (
        <p className="text-xs text-amber-700 dark:text-amber-300">
          {t("arenaModelPool.tooFew")}
        </p>
      )}
      {pool.isSuccess && pool.data.length > 0 && (
        <div className="overflow-x-auto border border-neutral-200 dark:border-neutral-700 rounded-lg">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-700">
              <tr>
                <th className="px-3 py-2 font-medium">{t("arenaModelPool.displayName")}</th>
                <th className="px-3 py-2 font-medium">{t("arenaModelPool.openRouterId")}</th>
                <th className="px-3 py-2 font-medium">{t("arenaModelPool.added")}</th>
                <th className="px-3 py-2 font-medium sr-only">{t("arenaModelPool.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200 dark:divide-neutral-700">
              {pool.data.map((member) => (
                <PoolMemberRow
                  key={member.id}
                  arenaChallengeId={arenaChallenge.id}
                  member={member}
                  canChange={canChange}
                  removedByOpenRouter={removedIds.has(member.id)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
