import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Lock, Pencil, Trash2, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import ArenaChallengeCreateForm from "../components/ArenaChallengeCreateForm";
import { useCurrentUser } from "../hooks/useUsers";
import {
  useArenaChallenges,
  useCloseArenaChallenge,
  useDeleteArenaChallenge,
  useRenameArenaChallenge,
} from "../hooks/useArenaChallenges";
import type { ArenaChallenge } from "../types/arenaChallenge";
import { getLanguageName } from "../utils/const";

const cardClass = "bg-white dark:bg-neutral-800 rounded-lg shadow-md p-6";
const inputClass =
  "w-full px-3 py-1.5 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const actionClass =
  "inline-flex items-center px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

const language = (code: string) => getLanguageName(code) ?? code;

const formatTime = (iso: string) =>
  // Naive UTC from the backend.
  new Date(`${iso}Z`).toLocaleString();

const StatusBadge = ({ status }: { status: ArenaChallenge["status"] }) => {
  const { t } = useTranslation();
  const classes =
    status === "live"
      ? "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300"
      : "bg-neutral-200 text-neutral-700 dark:bg-neutral-700 dark:text-neutral-300";
  return (
    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${classes}`}>
      {t(`arenaAdmin.status.${status}`)}
    </span>
  );
};

const ArenaChallengeRow = ({ arenaChallenge }: { arenaChallenge: ArenaChallenge }) => {
  const { t } = useTranslation();
  const renameMutation = useRenameArenaChallenge();
  const closeMutation = useCloseArenaChallenge();
  const deleteMutation = useDeleteArenaChallenge();
  const [newName, setNewName] = useState<string | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);

  const busy =
    renameMutation.isPending ||
    closeMutation.isPending ||
    deleteMutation.isPending;
  const error =
    renameMutation.error ?? closeMutation.error ?? deleteMutation.error;

  const saveName = () => {
    const name = newName?.trim();
    if (!name || name === arenaChallenge.name) {
      setNewName(null);
      return;
    }
    renameMutation.mutate(
      { id: arenaChallenge.id, name },
      { onSuccess: () => setNewName(null) }
    );
  };

  const close = () => {
    if (window.confirm(t("arenaAdmin.closeConfirm", { name: arenaChallenge.name }))) {
      closeMutation.mutate(arenaChallenge.id);
    }
  };

  const remove = () => {
    if (window.confirm(t("arenaAdmin.deleteConfirm", { name: arenaChallenge.name }))) {
      deleteMutation.mutate(arenaChallenge.id);
    }
  };

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          {newName === null ? (
            <div className="flex items-center gap-2">
              <h3 className="font-semibold text-neutral-800 dark:text-neutral-100">
                {arenaChallenge.name}
              </h3>
              <StatusBadge status={arenaChallenge.status} />
            </div>
          ) : (
            <form
              className="flex items-center gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                saveName();
              }}
            >
              <input
                autoFocus
                aria-label={t("arenaAdmin.name")}
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className={inputClass}
              />
              <button
                type="submit"
                disabled={busy || newName.trim() === ""}
                className={`${actionClass} border-blue-600 text-blue-700 dark:text-blue-300`}
                aria-label={t("arenaAdmin.saveName")}
              >
                <Check className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setNewName(null)}
                className={`${actionClass} border-neutral-300 text-neutral-600 dark:text-neutral-300`}
                aria-label={t("arenaAdmin.cancel")}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
            {language(arenaChallenge.source_language)} →{" "}
            {language(arenaChallenge.target_language)} ·{" "}
            {t("arenaAdmin.createdAt", { time: formatTime(arenaChallenge.created_at) })}
            {arenaChallenge.closed_at &&
              ` · ${t("arenaAdmin.closedAt", { time: formatTime(arenaChallenge.closed_at) })}`}
          </p>
          <button
            type="button"
            onClick={() => setShowPrompt((shown) => !shown)}
            className="text-xs text-blue-600 dark:text-blue-400 hover:underline mt-1"
          >
            {showPrompt ? t("arenaAdmin.hidePrompt") : t("arenaAdmin.showPrompt")}
          </button>
          {showPrompt && (
            <pre className="mt-2 p-3 rounded-lg bg-neutral-50 dark:bg-neutral-900 text-xs text-neutral-700 dark:text-neutral-200 whitespace-pre-wrap font-mono">
              {arenaChallenge.prompt}
            </pre>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNewName(arenaChallenge.name)}
            disabled={busy || newName !== null}
            className={`${actionClass} border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700`}
          >
            <Pencil className="w-3.5 h-3.5 mr-1" />
            {t("arenaAdmin.rename")}
          </button>
          {arenaChallenge.status === "live" && (
            <button
              type="button"
              onClick={close}
              disabled={busy}
              className={`${actionClass} border-amber-500 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/20`}
            >
              <Lock className="w-3.5 h-3.5 mr-1" />
              {t("arenaAdmin.close")}
            </button>
          )}
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className={`${actionClass} border-red-500 text-red-700 dark:text-red-300 hover:bg-red-50 dark:hover:bg-red-900/20`}
          >
            <Trash2 className="w-3.5 h-3.5 mr-1" />
            {t("arenaAdmin.delete")}
          </button>
        </div>
      </div>
      {error && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400 mt-2">
          {error.message}
        </p>
      )}
    </li>
  );
};

// Admin page for the Zero-shot Arena's Arena Challenges: create, rename,
// Close and Delete.
const AdminArenaChallenges = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { data: currentUserData, isLoading: userLoading } = useCurrentUser();
  const { data: arenaChallenges = [], isLoading, error } = useArenaChallenges();
  const isAdmin = currentUserData?.data?.role === "admin";

  if (userLoading) {
    return null;
  }

  if (!isAdmin) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-6 text-center">
          <h1 className="text-2xl font-bold text-red-900 dark:text-red-100 mb-2">
            {t("arenaAdmin.accessDenied")}
          </h1>
          <p className="text-red-700 dark:text-red-300">
            {t("arenaAdmin.accessDeniedDesc")}
          </p>
          <button
            onClick={() => navigate("/")}
            className="mt-4 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
          >
            {t("arenaAdmin.goHome")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-neutral-700 dark:text-neutral-100 mb-2">
          {t("arenaAdmin.title")}
        </h1>
        <p className="text-neutral-600 dark:text-neutral-400">
          {t("arenaAdmin.subtitle")}
        </p>
      </div>

      <section className={cardClass}>
        <h2 className="text-lg font-semibold text-neutral-700 dark:text-neutral-100 mb-4">
          {t("arenaAdmin.createTitle")}
        </h2>
        <ArenaChallengeCreateForm />
      </section>

      <section className={cardClass}>
        <h2 className="text-lg font-semibold text-neutral-700 dark:text-neutral-100">
          {t("arenaAdmin.listTitle")}
        </h2>
        {isLoading ? (
          <p className="text-sm text-neutral-500 mt-4">{t("arenaAdmin.loading")}</p>
        ) : error ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400 mt-4">
            {t("arenaAdmin.loadFailed")}
          </p>
        ) : arenaChallenges.length === 0 ? (
          <p className="text-sm text-neutral-500 mt-4">{t("arenaAdmin.empty")}</p>
        ) : (
          <ul className="divide-y divide-neutral-200 dark:divide-neutral-700">
            {arenaChallenges.map((arenaChallenge) => (
              <ArenaChallengeRow key={arenaChallenge.id} arenaChallenge={arenaChallenge} />
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default AdminArenaChallenges;
