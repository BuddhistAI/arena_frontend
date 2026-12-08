import { useState } from "react";
import { Plus } from "lucide-react";
import { useTranslation } from "react-i18next";
import { useCreateArenaChallenge } from "../hooks/useArenaChallenges";
import ArenaTryPrompt from "./ArenaTryPrompt";
import type { ArenaChallengeCreateRequest } from "../types/arenaChallenge";
import { LANGUAGES } from "../utils/const";

const inputClass =
  "w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const labelClass =
  "block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2";
const hintClass = "text-xs text-neutral-500 dark:text-neutral-400 mt-1";

const EMPTY: ArenaChallengeCreateRequest = {
  name: "",
  source_language: "bo",
  target_language: "en",
  prompt: "",
};

interface LanguageSelectProps {
  id: string;
  label: string;
  value: string;
  onChange: (code: string) => void;
}

const LanguageSelect = ({ id, label, value, onChange }: LanguageSelectProps) => (
  <div>
    <label htmlFor={id} className={labelClass}>
      {label}
    </label>
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={inputClass}
    >
      {LANGUAGES.map((language) => (
        <option key={language.code} value={language.code}>
          {language.name} ({language.code})
        </option>
      ))}
    </select>
  </div>
);

// Creates an Arena Challenge, Live at once. The languages and the Arena
// Prompt are fixed from then on (ADR 0002), so the admin tests the prompt
// here first.
const ArenaChallengeCreateForm = () => {
  const { t } = useTranslation();
  const createMutation = useCreateArenaChallenge();
  const [fields, setFields] = useState<ArenaChallengeCreateRequest>(EMPTY);

  const set = (change: Partial<ArenaChallengeCreateRequest>) =>
    setFields((current) => ({ ...current, ...change }));

  const canSubmit =
    fields.name.trim() !== "" &&
    fields.prompt.trim() !== "" &&
    !createMutation.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    createMutation.mutate(
      { ...fields, name: fields.name.trim() },
      { onSuccess: () => setFields(EMPTY) }
    );
  };

  return (
    <form onSubmit={submit} className="space-y-4">
      <div>
        <label htmlFor="arena-challenge-name" className={labelClass}>
          {t("arenaAdmin.name")}
        </label>
        <input
          id="arena-challenge-name"
          type="text"
          value={fields.name}
          onChange={(e) => set({ name: e.target.value })}
          placeholder={t("arenaAdmin.namePlaceholder")}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <LanguageSelect
          id="arena-challenge-source"
          label={t("arenaAdmin.sourceLanguage")}
          value={fields.source_language}
          onChange={(code) => set({ source_language: code })}
        />
        <LanguageSelect
          id="arena-challenge-target"
          label={t("arenaAdmin.targetLanguage")}
          value={fields.target_language}
          onChange={(code) => set({ target_language: code })}
        />
      </div>

      <div>
        <label htmlFor="arena-challenge-prompt" className={labelClass}>
          {t("arenaAdmin.prompt")}
        </label>
        <textarea
          id="arena-challenge-prompt"
          value={fields.prompt}
          onChange={(e) => set({ prompt: e.target.value })}
          rows={6}
          placeholder={t("arenaAdmin.promptPlaceholder")}
          className={`${inputClass} font-mono text-sm`}
        />
        <p className={hintClass}>{t("arenaAdmin.promptHint")}</p>
      </div>

      <ArenaTryPrompt prompt={fields.prompt} />

      {createMutation.isError && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {createMutation.error.message}
        </p>
      )}

      <button
        type="submit"
        disabled={!canSubmit}
        className="inline-flex items-center px-4 py-2 rounded-lg bg-blue-600 text-white text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
      >
        <Plus className="w-4 h-4 mr-2" />
        {createMutation.isPending
          ? t("arenaAdmin.creating")
          : t("arenaAdmin.create")}
      </button>
    </form>
  );
};

export default ArenaChallengeCreateForm;
