import { useState } from "react";
import { Download, ExternalLink } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useSkillPreview } from "../hooks/useArenaChallenges";
import type { SkillFileRole, SkillPreview } from "../types/arenaChallenge";

const inputClass =
  "w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const labelClass =
  "block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2";
const hintClass = "text-xs text-neutral-500 dark:text-neutral-400";

const ROLE_CLASS: Record<SkillFileRole, string> = {
  instructions: "bg-blue-100 text-blue-800 dark:bg-blue-900/40 dark:text-blue-200",
  reference: "bg-green-100 text-green-800 dark:bg-green-900/40 dark:text-green-200",
  script: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-200",
  skipped: "bg-neutral-100 text-neutral-600 dark:bg-neutral-700 dark:text-neutral-300",
};

const formatSize = (bytes: number) =>
  bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;

interface ArenaSkillImportProps {
  // The skill read so far; null until the admin imports one, and again
  // whenever they change the link.
  skill: SkillPreview | null;
  onChange: (skill: SkillPreview | null) => void;
}

// Import an Arena Prompt from a skill on GitHub instead of writing it. The
// admin pastes a link to the skill's folder (or its SKILL.md) and the server
// reads it, pinned to the commit its branch points to now, and shows the
// prompt it makes and what happens to each file. Creating reads that same
// commit again, so later pushes to the repo never change the Arena Challenge.
const ArenaSkillImport = ({ skill, onChange }: ArenaSkillImportProps) => {
  const { t } = useTranslation();
  const previewMutation = useSkillPreview();
  // A skill already imported (e.g. brought over from Try prompt) shows its
  // pinned link, so importing again reads the same commit.
  const [url, setUrl] = useState(skill?.url ?? "");
  const [showPrompt, setShowPrompt] = useState(false);

  const canImport = url.trim() !== "" && !previewMutation.isPending;

  const runImport = () => {
    if (!canImport) return;
    previewMutation.mutate(url.trim(), {
      onSuccess: (preview) => {
        setShowPrompt(false);
        onChange(preview);
      },
    });
  };

  const changeUrl = (value: string) => {
    setUrl(value);
    previewMutation.reset();
    if (skill) onChange(null);
  };

  const scripts = skill?.files.filter((file) => file.role === "script") ?? [];
  const where = skill
    ? [skill.pin.owner, skill.pin.repo, skill.pin.path].filter(Boolean).join("/")
    : "";

  return (
    <div className="space-y-3">
      <div>
        <label htmlFor="arena-skill-url" className={labelClass}>
          {t("arenaAdmin.skill.link")}
        </label>
        <div className="flex gap-2">
          <input
            id="arena-skill-url"
            type="url"
            value={url}
            onChange={(e) => changeUrl(e.target.value)}
            onKeyDown={(e) => {
              // Enter imports the skill instead of submitting the form.
              if (e.key === "Enter") {
                e.preventDefault();
                runImport();
              }
            }}
            placeholder="https://github.com/owner/repo/tree/main/skills/my-skill"
            className={inputClass}
          />
          <button
            type="button"
            onClick={runImport}
            disabled={!canImport}
            className="inline-flex items-center shrink-0 px-4 py-2 rounded-lg border border-blue-600 text-blue-700 dark:text-blue-300 text-sm font-medium hover:bg-blue-50 dark:hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Download className="w-4 h-4 mr-2" />
            {previewMutation.isPending ? t("arenaAdmin.skill.importing") : t("arenaAdmin.skill.import")}
          </button>
        </div>
        <p className={`${hintClass} mt-1`}>{t("arenaAdmin.skill.linkHint")}</p>
      </div>

      {previewMutation.isError && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {previewMutation.error.message}
        </p>
      )}

      {skill && (
        <section
          aria-label={t("arenaAdmin.skill.previewTitle")}
          className="space-y-3 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-900 p-4"
        >
          <div>
            <p className="font-semibold text-neutral-800 dark:text-neutral-100">
              {skill.name ?? where}
            </p>
            {skill.description && (
              <p className="text-sm text-neutral-600 dark:text-neutral-400 mt-1">{skill.description}</p>
            )}
            <p className={`${hintClass} mt-2 flex flex-wrap items-center gap-x-2`}>
              <a
                href={skill.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-blue-700 dark:text-blue-300 hover:underline"
              >
                {where}
                <ExternalLink className="w-3 h-3" />
              </a>
              <span>
                {t("arenaAdmin.skill.pinned", {
                  ref: skill.pin.ref ?? t("arenaAdmin.skill.defaultBranch"),
                  sha: skill.pin.commit_sha.slice(0, 7),
                })}
              </span>
              {skill.license && <span>· {t("arenaAdmin.skill.license", { license: skill.license })}</span>}
            </p>
          </div>

          <div>
            <p className={labelClass}>{t("arenaAdmin.skill.files")}</p>
            <ul className="space-y-1 text-sm">
              {skill.files.map((file) => (
                <li key={file.path} className="flex flex-wrap items-center gap-2">
                  <span
                    className={`px-2 py-0.5 rounded text-xs font-medium ${ROLE_CLASS[file.role]}`}
                  >
                    {t(`arenaAdmin.skill.roles.${file.role}`)}
                  </span>
                  <span className="font-mono text-xs text-neutral-800 dark:text-neutral-200">
                    {file.path}
                  </span>
                  <span className={hintClass}>{formatSize(file.size)}</span>
                  {file.note && <span className={hintClass}>· {file.note}</span>}
                </li>
              ))}
            </ul>
          </div>

          {scripts.length > 0 && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              {t("arenaAdmin.skill.scriptsNotRun", { count: scripts.length })}
            </p>
          )}

          <div>
            <button
              type="button"
              onClick={() => setShowPrompt((shown) => !shown)}
              className="text-xs font-medium text-blue-700 dark:text-blue-300 hover:underline"
            >
              {showPrompt
                ? t("arenaAdmin.skill.hidePrompt")
                : t("arenaAdmin.skill.showPrompt", { count: skill.prompt.length })}
            </button>
            {showPrompt && (
              <pre className="mt-2 max-h-96 overflow-auto p-3 rounded-lg bg-white dark:bg-neutral-800 text-xs text-neutral-700 dark:text-neutral-200 whitespace-pre-wrap font-mono">
                {skill.prompt}
              </pre>
            )}
          </div>
        </section>
      )}
    </div>
  );
};

export default ArenaSkillImport;
