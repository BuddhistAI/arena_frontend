import { useState } from "react";
import { Play } from "lucide-react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import { useArenaModelPool } from "../hooks/useArenaModels";
import { useTryArenaPrompt } from "../hooks/useArenaChallenges";

const inputClass =
  "w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const labelClass =
  "block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2";
const hintClass = "text-xs text-neutral-500 dark:text-neutral-400";

interface ArenaTryPromptProps {
  // The draft Arena Prompt from the create form.
  prompt: string;
}

// Try prompt: runs the draft Arena Prompt once on an Arena Model from the
// pool with sample text, and shows the output and what it cost. Nothing is
// stored, so the admin can try as often as they like before Create.
const ArenaTryPrompt = ({ prompt }: ArenaTryPromptProps) => {
  const { t } = useTranslation();
  const pool = useArenaModelPool();
  const tryMutation = useTryArenaPrompt();
  const [modelId, setModelId] = useState("");
  const [text, setText] = useState("");

  const canRun =
    modelId !== "" &&
    prompt.trim() !== "" &&
    text.trim() !== "" &&
    !tryMutation.isPending;

  const run = () => {
    if (!canRun) return;
    tryMutation.mutate({ model_id: modelId, prompt, text });
  };

  const models = pool.data ?? [];
  const result = tryMutation.data;
  const promptChanged =
    result !== undefined && tryMutation.variables?.prompt !== prompt;

  return (
    <section
      aria-labelledby="arena-try-prompt-title"
      className="space-y-3 rounded-lg border border-dashed border-neutral-300 dark:border-neutral-600 p-4"
    >
      <div>
        <h3
          id="arena-try-prompt-title"
          className="text-sm font-semibold text-neutral-800 dark:text-neutral-100"
        >
          {t("arenaAdmin.tryPrompt.title")}
        </h3>
        <p className={`${hintClass} mt-1`}>{t("arenaAdmin.tryPrompt.hint")}</p>
      </div>

      <div>
        <label htmlFor="arena-try-prompt-model" className={labelClass}>
          {t("arenaAdmin.tryPrompt.model")}
        </label>
        {pool.isLoading ? (
          <p className={hintClass}>{t("arenaAdmin.tryPrompt.loadingModels")}</p>
        ) : pool.isError ? (
          <p role="alert" className="text-sm text-red-600 dark:text-red-400">
            {pool.error.message}
          </p>
        ) : models.length === 0 ? (
          <p className={hintClass}>
            {t("arenaAdmin.tryPrompt.noModels")}{" "}
            <Link
              to="/admin/arena-models"
              className="text-blue-600 dark:text-blue-400 hover:underline"
            >
              {t("arenaAdmin.tryPrompt.addModels")}
            </Link>
          </p>
        ) : (
          <select
            id="arena-try-prompt-model"
            value={modelId}
            onChange={(e) => setModelId(e.target.value)}
            className={inputClass}
          >
            <option value="">{t("arenaAdmin.tryPrompt.chooseModel")}</option>
            {models.map((model) => (
              <option key={model.id} value={model.id}>
                {model.display_name} ({model.id})
                {model.enabled ? "" : ` (${t("arenaAdmin.tryPrompt.disabled")})`}
              </option>
            ))}
          </select>
        )}
      </div>

      <div>
        <label htmlFor="arena-try-prompt-text" className={labelClass}>
          {t("arenaAdmin.tryPrompt.text")}
        </label>
        <textarea
          id="arena-try-prompt-text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder={t("arenaAdmin.tryPrompt.textPlaceholder")}
          className={inputClass}
        />
      </div>

      <button
        type="button"
        onClick={run}
        disabled={!canRun}
        className="inline-flex items-center px-4 py-2 rounded-lg border border-blue-600 text-blue-700 dark:text-blue-300 text-sm font-medium hover:bg-blue-50 dark:hover:bg-neutral-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Play className="w-4 h-4 mr-2" />
        {tryMutation.isPending
          ? t("arenaAdmin.tryPrompt.running")
          : t("arenaAdmin.tryPrompt.run")}
      </button>

      {tryMutation.isError && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {tryMutation.error.message}
        </p>
      )}

      {result && (
        <div className="space-y-2" aria-live="polite">
          <p className={labelClass}>{t("arenaAdmin.tryPrompt.output")}</p>
          <div className="whitespace-pre-wrap rounded-lg bg-neutral-50 dark:bg-neutral-900 p-3 text-sm text-neutral-800 dark:text-neutral-100">
            {result.output}
          </div>
          <p className={hintClass}>
            {t("arenaAdmin.tryPrompt.tokens", {
              prompt: result.usage.prompt_tokens,
              completion: result.usage.completion_tokens,
            })}
            {" · "}
            {t("arenaAdmin.tryPrompt.cost", { cost: result.usage.cost_usd })}
            {" · "}
            {t("arenaAdmin.tryPrompt.servedBy", {
              model: result.usage.served_model,
              provider: result.usage.provider,
            })}
          </p>
          {promptChanged && (
            <p className="text-xs text-amber-700 dark:text-amber-400">
              {t("arenaAdmin.tryPrompt.promptChanged")}
            </p>
          )}
        </div>
      )}
    </section>
  );
};

export default ArenaTryPrompt;
