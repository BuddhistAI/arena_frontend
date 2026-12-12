import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Loader2, Plus, Trash2 } from "lucide-react";
import {
  useAddArenaEvaluator,
  useArenaEvaluators,
  useRemoveArenaEvaluator,
} from "../hooks/useArenaEvaluators";
import { useSetArenaChallengeAccess } from "../hooks/useArenaChallenges";
import type { ArenaChallenge, ArenaChallengeAccess } from "../types/arenaChallenge";
import { formatUtc } from "../utils/arena";

const inputClass =
  "flex-1 min-w-0 px-3 py-1.5 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-sm text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const primaryButtonClass =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
const neutralActionClass =
  "inline-flex items-center px-2.5 py-1 rounded-md border text-xs font-medium transition-colors disabled:opacity-50 disabled:cursor-not-allowed border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700";
const errorClass = "text-sm text-red-600 dark:text-red-400";

const ACCESSES: ArenaChallengeAccess[] = ["open", "evaluators"];

const formatDate = (utc: string) =>
  formatUtc(utc, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" });

// Who may battle in one Arena Challenge: its access (anyone signed in, or
// its Arena Evaluators only) and the list of Arena Evaluators, which admins
// add by username or email. The list is kept whichever the access is.
const ArenaEvaluators = ({ arenaChallenge }: { arenaChallenge: ArenaChallenge }) => {
  const { t } = useTranslation();
  const evaluators = useArenaEvaluators(arenaChallenge.id);
  const setAccess = useSetArenaChallengeAccess();
  const addEvaluator = useAddArenaEvaluator(arenaChallenge.id);
  const removeEvaluator = useRemoveArenaEvaluator(arenaChallenge.id);
  const [draft, setDraft] = useState("");
  const closed = arenaChallenge.status === "closed";
  const restricted = arenaChallenge.access === "evaluators";

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const user = draft.trim();
    if (!user) return;
    addEvaluator.mutate(user, { onSuccess: () => setDraft("") });
  };

  const remove = (userId: string, username: string) => {
    if (window.confirm(t("arenaEvaluators.removeConfirm", { name: username }))) {
      removeEvaluator.mutate(userId);
    }
  };

  const error = setAccess.error ?? addEvaluator.error ?? removeEvaluator.error;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <p className="flex-1 min-w-[16rem] text-xs text-neutral-500 dark:text-neutral-400">
          {closed
            ? t("arenaEvaluators.closedHint")
            : restricted
            ? t("arenaEvaluators.restrictedHint")
            : t("arenaEvaluators.openHint")}
        </p>
        <div
          role="radiogroup"
          aria-label={t("arenaEvaluators.whoCanBattle")}
          className="inline-flex gap-0.5 p-0.5 rounded-lg bg-neutral-100 dark:bg-neutral-900"
        >
          {ACCESSES.map((access) => {
            const selected = arenaChallenge.access === access;
            return (
              <button
                key={access}
                type="button"
                role="radio"
                aria-checked={selected}
                disabled={closed || setAccess.isPending}
                onClick={() =>
                  !selected && setAccess.mutate({ id: arenaChallenge.id, access })
                }
                className={`px-3 py-1 rounded-md text-xs font-medium transition-colors disabled:cursor-not-allowed ${
                  selected
                    ? "bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-sm"
                    : "text-neutral-600 dark:text-neutral-300 hover:text-neutral-900 dark:hover:text-white disabled:opacity-60"
                }`}
              >
                {t(`arenaEvaluators.choice.${access}`)}
              </button>
            );
          })}
        </div>
      </div>

      {!closed && (
        <form onSubmit={add} className="flex flex-wrap gap-2">
          <label htmlFor={`add-evaluator-${arenaChallenge.id}`} className="sr-only">
            {t("arenaEvaluators.addLabel")}
          </label>
          <input
            id={`add-evaluator-${arenaChallenge.id}`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={t("arenaEvaluators.addPlaceholder")}
            className={inputClass}
          />
          <button
            type="submit"
            disabled={draft.trim() === "" || addEvaluator.isPending}
            className={primaryButtonClass}
          >
            {addEvaluator.isPending ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Plus className="w-3.5 h-3.5" />
            )}
            {t("arenaEvaluators.add")}
          </button>
        </form>
      )}

      {error && (
        <p role="alert" className={errorClass}>
          {error.message}
        </p>
      )}

      {evaluators.isLoading ? (
        <p className="text-sm text-neutral-500">{t("arenaEvaluators.loading")}</p>
      ) : evaluators.isError ? (
        <p role="alert" className={errorClass}>
          {evaluators.error.message}
        </p>
      ) : (evaluators.data ?? []).length === 0 ? (
        <p className="text-sm text-neutral-500 dark:text-neutral-400">
          {t("arenaEvaluators.none")}
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs text-neutral-500 dark:text-neutral-400 border-b border-neutral-200 dark:border-neutral-700">
                <th scope="col" className="px-3 py-2 font-medium">{t("arenaEvaluators.evaluator")}</th>
                <th scope="col" className="px-3 py-2 font-medium">{t("arenaEvaluators.votes")}</th>
                <th scope="col" className="px-3 py-2 font-medium">{t("arenaEvaluators.added")}</th>
                <th scope="col" className="px-3 py-2 font-medium text-right">{t("arenaEvaluators.actions")}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-100 dark:divide-neutral-700">
              {(evaluators.data ?? []).map((evaluator) => (
                <tr key={evaluator.user_id} className="align-top">
                  <td className="px-3 py-2">
                    <div className="text-neutral-900 dark:text-white">{evaluator.username}</div>
                    <div className="text-xs text-neutral-500 dark:text-neutral-400">{evaluator.email}</div>
                  </td>
                  <td className="px-3 py-2 text-neutral-600 dark:text-neutral-300">{evaluator.votes}</td>
                  <td className="px-3 py-2 text-neutral-600 dark:text-neutral-300 whitespace-nowrap">
                    {formatDate(evaluator.added_at)}
                  </td>
                  <td className="px-3 py-2">
                    <div className="flex justify-end">
                      {!closed && (
                        <button
                          type="button"
                          onClick={() => remove(evaluator.user_id, evaluator.username)}
                          disabled={removeEvaluator.isPending}
                          className={neutralActionClass}
                        >
                          <Trash2 className="w-3.5 h-3.5 mr-1" />
                          {t("arenaEvaluators.remove")}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default ArenaEvaluators;
