import { useState } from "react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  Cpu,
  FileText,
  FileUp,
  Lock,
  Pencil,
  Plus,
  Swords,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import ArenaAdminLayout from "../components/ArenaAdminLayout";
import ArenaModelPool from "../components/ArenaModelPool";
import ArenaAccessBadge from "../components/ArenaAccessBadge";
import {
  useArenaChallenges,
  useCloseArenaChallenge,
  useDeleteArenaChallenge,
  useUpdateArenaChallenge,
} from "../hooks/useArenaChallenges";
import { DESCRIPTION_MAX_CHARACTERS, type ArenaChallenge } from "../types/arenaChallenge";
import { arenaChallengeSummary, formatUtc } from "../utils/arena";
import ArenaStatusBadge from "../components/ArenaStatusBadge";

const inputClass =
  "w-full px-3 py-1.5 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const smallButtonClass =
  "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors disabled:opacity-50 disabled:cursor-not-allowed";
const quietButtonClass = `${smallButtonClass} border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700`;

// The two jobs an admin comes for most, as big buttons that open their own
// pages: the preset questions and the Arena Evaluators.
const pageButtonClass =
  "group inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-medium border border-blue-600 text-blue-700 bg-white hover:bg-blue-50 dark:bg-neutral-800 dark:text-blue-300 dark:border-blue-400 dark:hover:bg-neutral-700 transition-colors";
// Smaller things to look at in place: the Arena Model Pool and the prompt.
const toggleClass =
  "inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors";
const toggleOpenClass = "bg-neutral-200 text-neutral-900 dark:bg-neutral-700 dark:text-neutral-100";
const toggleClosedClass =
  "text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700";
const countClass =
  "min-w-[1.5rem] px-1.5 py-0.5 rounded-full text-xs font-semibold text-center bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200";

const Stat = ({ icon: Icon, children }: { icon: typeof Swords; children: React.ReactNode }) => (
  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-neutral-100 dark:bg-neutral-700/60 text-xs text-neutral-700 dark:text-neutral-300">
    <Icon className="w-3.5 h-3.5" aria-hidden />
    {children}
  </span>
);

const ArenaChallengeCard = ({ arenaChallenge }: { arenaChallenge: ArenaChallenge }) => {
  const { t } = useTranslation();
  const renameMutation = useUpdateArenaChallenge();
  const closeMutation = useCloseArenaChallenge();
  const deleteMutation = useDeleteArenaChallenge();
  const [newName, setNewName] = useState<string | null>(null);
  const [newDescription, setNewDescription] = useState<string | null>(null);
  const [showPrompt, setShowPrompt] = useState(false);
  const [showPool, setShowPool] = useState(false);

  const live = arenaChallenge.status === "live";
  const pages = `/admin/arena-challenges/${arenaChallenge.id}`;
  const busy = renameMutation.isPending || closeMutation.isPending || deleteMutation.isPending;
  const error = renameMutation.error ?? closeMutation.error ?? deleteMutation.error;

  const saveName = () => {
    const name = newName?.trim();
    if (!name || name === arenaChallenge.name) {
      setNewName(null);
      return;
    }
    renameMutation.mutate({ id: arenaChallenge.id, name }, { onSuccess: () => setNewName(null) });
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
    <li className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 shadow-sm">
      <div className="p-5 space-y-3">
        {newName === null ? (
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold text-neutral-800 dark:text-neutral-100">
              {arenaChallenge.name}
            </h3>
            <ArenaStatusBadge status={arenaChallenge.status} />
            <ArenaAccessBadge access={arenaChallenge.access} />
            <button
              type="button"
              onClick={() => setNewName(arenaChallenge.name)}
              disabled={busy}
              className="p-1 rounded-md text-neutral-500 hover:text-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-700 dark:hover:text-neutral-100"
              aria-label={t("arenaAdmin.rename")}
              title={t("arenaAdmin.rename")}
            >
              <Pencil className="w-3.5 h-3.5" />
            </button>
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
              className={`${smallButtonClass} border-blue-600 text-blue-700 dark:text-blue-300`}
              aria-label={t("arenaAdmin.saveName")}
            >
              <Check className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setNewName(null)}
              className={quietButtonClass}
              aria-label={t("common.cancel")}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>
        )}

        <p className="text-sm text-neutral-600 dark:text-neutral-400">
          {arenaChallengeSummary(arenaChallenge, t)}
        </p>

        {newDescription === null ? (
          <p className="text-sm text-neutral-700 dark:text-neutral-300">
            {arenaChallenge.description}
            <button
              type="button"
              onClick={() => setNewDescription(arenaChallenge.description ?? "")}
              className={`${arenaChallenge.description ? "ml-2" : ""} text-xs text-blue-600 dark:text-blue-400 hover:underline`}
            >
              {arenaChallenge.description
                ? t("arenaAdmin.editDescription")
                : t("arenaAdmin.addDescription")}
            </button>
          </p>
        ) : (
          <form
            className="flex flex-col gap-2"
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
                className={`${smallButtonClass} border-blue-600 text-blue-700 dark:text-blue-300`}
              >
                <Check className="w-3.5 h-3.5" />
                {t("arenaAdmin.saveDescription")}
              </button>
              <button type="button" onClick={() => setNewDescription(null)} className={quietButtonClass}>
                {t("common.cancel")}
              </button>
            </div>
          </form>
        )}

        <div className="flex flex-wrap gap-2">
          <Stat icon={Swords}>{t("arenaAdmin.card.battles", { count: arenaChallenge.battle_count })}</Stat>
          <Stat icon={FileUp}>
            {arenaChallenge.question_count > 0
              ? t("arenaAdmin.card.questions", { count: arenaChallenge.question_count })
              : t("arenaAdmin.card.typedInput")}
          </Stat>
          <span className="inline-flex items-center px-1 text-xs text-neutral-500 dark:text-neutral-400">
            {t("arenaAdmin.createdAt", { time: formatUtc(arenaChallenge.created_at) })}
            {arenaChallenge.closed_at &&
              ` · ${t("arenaAdmin.closedAt", { time: formatUtc(arenaChallenge.closed_at) })}`}
          </span>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-neutral-200 dark:border-neutral-700 bg-neutral-50/60 dark:bg-neutral-900/30 rounded-b-xl">
        <div className="flex flex-wrap items-center gap-2">
          <Link to={`${pages}/questions`} className={pageButtonClass}>
            <FileUp className="w-4 h-4" aria-hidden />
            {live ? t("arenaAdmin.uploadQuestions") : t("arenaAdmin.viewQuestions")}
            <span className={countClass}>{arenaChallenge.question_count}</span>
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <Link to={`${pages}/evaluators`} className={pageButtonClass}>
            <Users className="w-4 h-4" aria-hidden />
            {live ? t("arenaEvaluators.assign") : t("arenaEvaluators.view")}
            <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
          </Link>
          <button
            type="button"
            onClick={() => setShowPool((shown) => !shown)}
            aria-expanded={showPool}
            className={`${toggleClass} ${showPool ? toggleOpenClass : toggleClosedClass}`}
          >
            <Cpu className="w-4 h-4" aria-hidden />
            {t("arenaAdmin.showPool")}
            {showPool ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
          <button
            type="button"
            onClick={() => setShowPrompt((shown) => !shown)}
            aria-expanded={showPrompt}
            className={`${toggleClass} ${showPrompt ? toggleOpenClass : toggleClosedClass}`}
          >
            <FileText className="w-4 h-4" aria-hidden />
            {t("arenaAdmin.promptToggle")}
            {showPrompt ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>
        <div className="flex items-center gap-2">
          {live && (
            <button
              type="button"
              onClick={close}
              disabled={busy}
              className={`${smallButtonClass} border-amber-400 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-900/20`}
            >
              <Lock className="w-3.5 h-3.5" />
              {t("arenaAdmin.close")}
            </button>
          )}
          <button
            type="button"
            onClick={remove}
            disabled={busy}
            className={`${smallButtonClass} border-transparent text-red-600 dark:text-red-400 hover:border-red-300 hover:bg-red-50 dark:hover:bg-red-900/20`}
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t("arenaAdmin.delete")}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="px-5 pb-3 text-sm text-red-600 dark:text-red-400">
          {error.message}
        </p>
      )}
      {showPool && (
        <section
          aria-label={t("arenaModelPool.title")}
          className="px-5 py-4 border-t border-neutral-200 dark:border-neutral-700"
        >
          <ArenaModelPool arenaChallenge={arenaChallenge} />
        </section>
      )}
      {showPrompt && (
        <section
          aria-label={t("arenaAdmin.prompt")}
          className="px-5 py-4 border-t border-neutral-200 dark:border-neutral-700 space-y-2"
        >
          {arenaChallenge.skill && (
            <p className="text-xs text-neutral-600 dark:text-neutral-400">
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
          <pre className="max-h-80 overflow-auto p-3 rounded-lg bg-neutral-50 dark:bg-neutral-900 text-xs text-neutral-700 dark:text-neutral-200 whitespace-pre-wrap font-mono">
            {arenaChallenge.prompt}
          </pre>
        </section>
      )}
    </li>
  );
};

// Admin page that only lists the Zero-shot Arena's Arena Challenges, each
// as a card: its numbers at a glance, buttons to its Questions and Arena
// Evaluators pages, its Arena Model Pool and prompt in place, and rename,
// Close and Delete. Creating one and trying a prompt have pages of their own.
const AdminArenaChallenges = () => {
  const { t } = useTranslation();
  const { data: arenaChallenges = [], isLoading, error } = useArenaChallenges();

  return (
    <ArenaAdminLayout title={t("arenaAdmin.listTitle")} subtitle={t("arenaAdmin.subtitle")}>
      {isLoading ? (
        <p className="text-sm text-neutral-500">{t("arena.loadingArenaChallenges")}</p>
      ) : error ? (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {t("arenaAdmin.loadFailed")}
        </p>
      ) : arenaChallenges.length === 0 ? (
        <div className="rounded-xl border border-dashed border-neutral-300 dark:border-neutral-600 py-10 text-center">
          <p className="text-sm text-neutral-500 mb-4">{t("arena.noArenaChallenges")}</p>
          <Link
            to="/admin/arena-challenges/new"
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700"
          >
            <Plus className="w-4 h-4" aria-hidden />
            {t("arenaAdmin.pages.new")}
          </Link>
        </div>
      ) : (
        <ul className="space-y-4">
          {arenaChallenges.map((arenaChallenge) => (
            <ArenaChallengeCard key={arenaChallenge.id} arenaChallenge={arenaChallenge} />
          ))}
        </ul>
      )}
    </ArenaAdminLayout>
  );
};

export default AdminArenaChallenges;
