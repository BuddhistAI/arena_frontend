import { useState } from "react";
import { Check, ChevronDown, ChevronUp, FileUp, Lock, Pencil, Trash2, Users, X } from "lucide-react";
import { useTranslation } from "react-i18next";
import ArenaChallengeCreateForm from "../components/ArenaChallengeCreateForm";
import ArenaModelPool from "../components/ArenaModelPool";
import ArenaEvaluators from "../components/ArenaEvaluators";
import ArenaAccessBadge from "../components/ArenaAccessBadge";
import ArenaQuestions from "../components/ArenaQuestions";
import { useCurrentUser } from "../hooks/useUsers";
import {
  useArenaChallenges,
  useCloseArenaChallenge,
  useDeleteArenaChallenge,
  useUpdateArenaChallenge,
} from "../hooks/useArenaChallenges";
import { DESCRIPTION_MAX_CHARACTERS, type ArenaChallenge } from "../types/arenaChallenge";
import { arenaChallengeSummary, formatUtc } from "../utils/arena";
import ArenaAccessDenied from "../components/ArenaAccessDenied";
import ArenaStatusBadge from "../components/ArenaStatusBadge";
import { cardClass } from "../components/arenaClasses";

const inputClass =
  "w-full px-3 py-1.5 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const actionClass =
  "inline-flex items-center px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors disabled:opacity-50 disabled:cursor-not-allowed";

// The two things an admin does most on a Live Arena Challenge, as real
// buttons rather than links: upload its preset questions and assign its
// Arena Evaluators. Each opens its panel below the row.
const panelButtonClass =
  "inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium border transition-colors";
const panelButtonClosedClass =
  "border-blue-600 text-blue-700 bg-white hover:bg-blue-50 dark:bg-neutral-800 dark:text-blue-300 dark:border-blue-400 dark:hover:bg-neutral-700";
const panelButtonOpenClass = "border-blue-600 bg-blue-600 text-white hover:bg-blue-700";
const countClass =
  "min-w-[1.5rem] px-1.5 py-0.5 rounded-full text-xs font-semibold text-center bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200";

const ArenaChallengeRow = ({ arenaChallenge }: { arenaChallenge: ArenaChallenge }) => {
  const { t } = useTranslation();
  const renameMutation = useUpdateArenaChallenge();
  const closeMutation = useCloseArenaChallenge();
  const deleteMutation = useDeleteArenaChallenge();
  const [newName, setNewName] = useState<string | null>(null);
  const [newDescription, setNewDescription] = useState<string | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [showPool, setShowPool] = useState(false);
  const [showEvaluators, setShowEvaluators] = useState(false);
  const [showQuestions, setShowQuestions] = useState(false);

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

  const saveDescription = () => {
    const description = newDescription?.trim() ?? "";
    if (description === (arenaChallenge.description ?? "")) {
      setNewDescription(null);
      return;
    }
    renameMutation.mutate(
      { id: arenaChallenge.id, description },
      { onSuccess: () => setNewDescription(null) }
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
              <ArenaStatusBadge status={arenaChallenge.status} />
              <ArenaAccessBadge access={arenaChallenge.access} />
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
                aria-label={t("common.cancel")}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </form>
          )}
          <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">
            {arenaChallengeSummary(arenaChallenge, t)} ·{" "}
            {t("arenaAdmin.createdAt", { time: formatUtc(arenaChallenge.created_at) })}
            {arenaChallenge.closed_at &&
              ` · ${t("arenaAdmin.closedAt", { time: formatUtc(arenaChallenge.closed_at) })}`}
          </p>
          {newDescription === null ? (
            arenaChallenge.description && (
              <p className="text-sm text-neutral-700 dark:text-neutral-300 mt-1">
                {arenaChallenge.description}
              </p>
            )
          ) : (
            <form
              className="mt-2 flex flex-col gap-2"
              onSubmit={(e) => {
                e.preventDefault();
                saveDescription();
              }}
            >
              <label htmlFor={`description-${arenaChallenge.id}`} className="sr-only">
                {t("arenaAdmin.description")}
              </label>
              <textarea
                id={`description-${arenaChallenge.id}`}
                autoFocus
                rows={2}
                maxLength={DESCRIPTION_MAX_CHARACTERS}
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder={t("arenaAdmin.descriptionPlaceholder")}
                className={inputClass}
              />
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={busy}
                  className={`${actionClass} border-blue-600 text-blue-700 dark:text-blue-300`}
                >
                  <Check className="w-3.5 h-3.5 mr-1" />
                  {t("arenaAdmin.saveDescription")}
                </button>
                <button
                  type="button"
                  onClick={() => setNewDescription(null)}
                  className={`${actionClass} border-neutral-300 text-neutral-600 dark:text-neutral-300`}
                >
                  {t("common.cancel")}
                </button>
              </div>
            </form>
          )}
          <div className="flex gap-4 mt-1">
            <button
              type="button"
              onClick={() => setShowPrompt((shown) => !shown)}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              {showPrompt ? t("arenaAdmin.hidePrompt") : t("arenaAdmin.showPrompt")}
            </button>
            <button
              type="button"
              onClick={() => setShowPool((shown) => !shown)}
              aria-expanded={showPool}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline"
            >
              {showPool ? t("arenaAdmin.hidePool") : t("arenaAdmin.showPool")}
            </button>
            <button
              type="button"
              onClick={() => setNewDescription(arenaChallenge.description ?? "")}
              disabled={newDescription !== null}
              className="text-xs text-blue-600 dark:text-blue-400 hover:underline disabled:opacity-50"
            >
              {arenaChallenge.description
                ? t("arenaAdmin.editDescription")
                : t("arenaAdmin.addDescription")}
            </button>
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            <button
              type="button"
              onClick={() => setShowQuestions((shown) => !shown)}
              aria-expanded={showQuestions}
              className={`${panelButtonClass} ${showQuestions ? panelButtonOpenClass : panelButtonClosedClass}`}
            >
              <FileUp className="w-4 h-4" />
              {arenaChallenge.status === "live"
                ? t("arenaAdmin.uploadQuestions")
                : t("arenaAdmin.viewQuestions")}
              <span className={countClass}>{arenaChallenge.question_count}</span>
              {showQuestions ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setShowEvaluators((shown) => !shown)}
              aria-expanded={showEvaluators}
              className={`${panelButtonClass} ${showEvaluators ? panelButtonOpenClass : panelButtonClosedClass}`}
            >
              <Users className="w-4 h-4" />
              {arenaChallenge.status === "live"
                ? t("arenaEvaluators.assign")
                : t("arenaEvaluators.view")}
              {showEvaluators ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          </div>
          {showPrompt && arenaChallenge.skill && (
            <p className="mt-2 text-xs text-neutral-600 dark:text-neutral-400">
              {t("arenaAdmin.skill.importedFrom")}{" "}
              <a
                href={arenaChallenge.skill.url}
                target="_blank"
                rel="noreferrer"
                className="text-blue-700 dark:text-blue-300 hover:underline"
              >
                {[arenaChallenge.skill.owner, arenaChallenge.skill.repo, arenaChallenge.skill.path]
                  .filter(Boolean)
                  .join("/")}
                @{arenaChallenge.skill.commit_sha.slice(0, 7)}
              </a>
            </p>
          )}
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
      {showPool && (
        <section
          aria-label={t("arenaModelPool.title")}
          className="mt-3 rounded-lg border border-neutral-200 dark:border-neutral-700 p-4"
        >
          <h4 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100 mb-2">
            {t("arenaModelPool.title")}
          </h4>
          <ArenaModelPool arenaChallenge={arenaChallenge} />
        </section>
      )}
      {showQuestions && (
        <section
          aria-label={t("arenaQuestions.title")}
          className="mt-3 rounded-lg border border-neutral-200 dark:border-neutral-700 p-4"
        >
          <h4 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100 mb-2">
            {t("arenaQuestions.title")}
          </h4>
          <ArenaQuestions arenaChallenge={arenaChallenge} />
        </section>
      )}
      {showEvaluators && (
        <section
          aria-label={t("arenaEvaluators.title")}
          className="mt-3 rounded-lg border border-neutral-200 dark:border-neutral-700 p-4"
        >
          <h4 className="text-sm font-semibold text-neutral-800 dark:text-neutral-100 mb-2">
            {t("arenaEvaluators.title")}
          </h4>
          <ArenaEvaluators arenaChallenge={arenaChallenge} />
        </section>
      )}
    </li>
  );
};

// Admin page for the Zero-shot Arena's Arena Challenges: create (with its
// starting Arena Models), rename, Close and Delete, and each one's Arena
// Model Pool and Arena Evaluators (who may battle in it).
const AdminArenaChallenges = () => {
  const { t } = useTranslation();
  const { data: currentUserData, isLoading: userLoading } = useCurrentUser();
  const { data: arenaChallenges = [], isLoading, error } = useArenaChallenges();
  const isAdmin = currentUserData?.data?.role === "admin";

  if (userLoading) {
    return null;
  }

  if (!isAdmin) {
    return <ArenaAccessDenied description={t("arenaAdmin.accessDeniedDesc")} />;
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
          <p className="text-sm text-neutral-500 mt-4">{t("arena.loadingArenaChallenges")}</p>
        ) : error ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400 mt-4">
            {t("arenaAdmin.loadFailed")}
          </p>
        ) : arenaChallenges.length === 0 ? (
          <p className="text-sm text-neutral-500 mt-4">{t("arena.noArenaChallenges")}</p>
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
