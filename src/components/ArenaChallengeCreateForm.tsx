import { useState } from "react";
import { FlaskConical, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useCreateArenaChallenge } from "../hooks/useArenaChallenges";
import { useOpenRouterModels } from "../hooks/useArenaModels";
import type { HumanConfiguration } from "../types/contributions";
import Configurations from "./studio/Configurations";

import {
  DESCRIPTION_MAX_CHARACTERS,
  type ArenaChallengeAccess,
  type ArenaChallengeCreateRequest,
  type ArenaChallengeType,
  type PromptSource,
  type SkillPreview,
} from "../types/arenaChallenge";

import { usePlatformOptions } from "../hooks/usePlatform";
import type { LanguageOption } from "../types/platform";
import { languageChoices } from "./platform/platformUtils";

const inputClass =
  "w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const labelClass =
  "block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2";
const hintClass = "text-xs text-neutral-500 dark:text-neutral-400 mt-1";
const pickClass =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors";

const TYPES: ArenaChallengeType[] = ["translation", "question_answer"];

const ACCESSES: ArenaChallengeAccess[] = ["open", "evaluators"];

// A prompt carried between the New Arena Challenge and Try prompt pages (as
// router state), so the admin never has to paste it twice.
export interface PromptHandoff {
  source: PromptSource;
  prompt: string;
  skill: SkillPreview | null;
}

type CreateFields = ArenaChallengeCreateRequest & { prompt: string };

const EMPTY: CreateFields = {
  name: "",
  description: "",
  type: "translation",
  source_language: "bo",
  target_language: "en",
  prompt: "",
  access: "open",
  model_ids: [],
};

interface LanguageSelectProps {
  id: string;
  label: string;
  value: string;
  languages: LanguageOption[];
  onChange: (code: string) => void;
}

const LanguageSelect = ({ id, label, value, languages, onChange }: LanguageSelectProps) => (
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
      {languages.map((language) => (
        <option key={language.code} value={language.code}>
          {language.label} ({language.code})
        </option>
      ))}
    </select>
  </div>
);

// Creates an Arena Challenge, Live at once with at least two starting Arena
// Models, so Battles can start straight away. The type, the languages and the
// Arena Prompt are fixed from then on (ADR 0002), so the admin tests the
// prompt here first. Question answering starts with the answers in the
// question's language; the admin can pick another.
interface ArenaChallengeCreateFormProps {
  // A prompt brought over from the Try prompt page.
  initial?: PromptHandoff | null;
  // Called once the Arena Challenge is created, e.g. to go back to the list.
  onCreated?: () => void;
}

const ArenaChallengeCreateForm = ({ initial, onCreated }: ArenaChallengeCreateFormProps) => {
  const { t } = useTranslation();
  const createMutation = useCreateArenaChallenge();
  const [fields, setFields] = useState<CreateFields>(() => ({
    ...EMPTY,
    prompt: initial?.prompt ?? "",
    name: initial?.skill?.name ?? "",
    description: (initial?.skill?.description ?? "").slice(0, DESCRIPTION_MAX_CHARACTERS),
  }));
  const [cards, setCards] = useState<HumanConfiguration[]>([]);
  const models = useOpenRouterModels(true);
  const options = usePlatformOptions();
  const languages = languageChoices(options.data?.languages, [
    fields.source_language,
    fields.target_language,
  ]);
  const set = (change: Partial<CreateFields>) =>
    setFields((current) => ({ ...current, ...change }));
  const prompt = fields.prompt;
  const context = fields.type;
  const setType = (type: ArenaChallengeType) =>
    set(
      type === "question_answer"
        ? { type, target_language: fields.source_language }
        : { type }
    );

  const canSubmit =
    fields.name.trim() !== "" &&
    prompt.trim() !== "" &&
    cards.length >= 2 &&
    new Set(cards.map(card => JSON.stringify([card.model_id, card.package_id]))).size === cards.length &&
    !createMutation.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    const { prompt: writtenPrompt, ...rest } = fields;
    createMutation.mutate(
      {
        ...rest,
        prompt: writtenPrompt,
        configurations: cards.map(card => ({...card, name: card.name.trim() || card.model_id.trim(), model_id: card.model_id.trim()})),
        name: fields.name.trim(),
        description: fields.description?.trim() || undefined,
      },
      {
        onSuccess: () => {
          setFields(EMPTY);
          setCards([]);
          onCreated?.();
        },
      }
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

      <div>
        <label htmlFor="arena-challenge-description" className={labelClass}>
          {t("arenaAdmin.description")}
        </label>
        <input
          id="arena-challenge-description"
          type="text"
          maxLength={DESCRIPTION_MAX_CHARACTERS}
          value={fields.description ?? ""}
          onChange={(e) => set({ description: e.target.value })}
          placeholder={t("arenaAdmin.descriptionPlaceholder")}
          className={inputClass}
        />
        <p className={hintClass}>{t("arenaAdmin.descriptionHint")}</p>
      </div>

      <fieldset>
        <legend className={labelClass}>{t("arenaAdmin.type")}</legend>
        <div className="flex flex-wrap gap-2">
          {TYPES.map((type) => (
            <label
              key={type}
              className={
                fields.type === type
                  ? `${pickClass} cursor-pointer border-blue-600 bg-blue-600 text-white focus-within:ring-2 focus-within:ring-blue-500`
                  : `${pickClass} cursor-pointer border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 focus-within:ring-2 focus-within:ring-blue-500`
              }
            >
              <input
                type="radio"
                name="arena-challenge-type"
                value={type}
                checked={fields.type === type}
                onChange={() => setType(type)}
                className="sr-only"
              />
              {t(`arenaAdmin.types.${type}`)}
            </label>
          ))}
        </div>
        <p className={hintClass}>{t("arenaAdmin.typeHint")}</p>
      </fieldset>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <LanguageSelect
          id="arena-challenge-source"
          label={t("arenaAdmin.sourceLanguage", { context })}
          value={fields.source_language}
          languages={languages}
          onChange={(code) => set({ source_language: code })}
        />
        <LanguageSelect
          id="arena-challenge-target"
          label={t("arenaAdmin.targetLanguage", { context })}
          value={fields.target_language}
          languages={languages}
          onChange={(code) => set({ target_language: code })}
        />
      </div>
      {options.isError && !options.data && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {t("arenaAdmin.languagesFailed")}
        </p>
      )}

      <div>
        <label className={labelClass}>{t("arenaAdmin.prompt")}
          <textarea className={inputClass} rows={5} value={fields.prompt} onChange={e => set({prompt:e.target.value})} />
        </label>
        <p className={hintClass}>{t("arenaAdmin.promptHint")}</p>
        <Link
          to="/admin/arena-challenges/try-prompt"
          state={{ source: "write", prompt: fields.prompt, skill: null } satisfies PromptHandoff}
          className="mt-2 inline-flex items-center gap-1.5 text-sm font-medium text-blue-700 dark:text-blue-300 hover:underline"
        >
          <FlaskConical className="w-4 h-4" aria-hidden />
          {t("arenaAdmin.tryThisPrompt")}
        </Link>
      </div>

      <fieldset>
        <legend className={labelClass}>{t("arenaEvaluators.whoCanBattle")}</legend>
        <div className="space-y-2">
          {ACCESSES.map((access) => (
            <label key={access} className="flex items-start gap-2 cursor-pointer">
              <input
                type="radio"
                name="arena-challenge-access"
                value={access}
                checked={fields.access === access}
                onChange={() => set({ access })}
                className="mt-1 accent-blue-600"
              />
              <span>
                <span className="block text-sm font-medium text-neutral-700 dark:text-neutral-200">
                  {t(`arenaEvaluators.choice.${access}`)}
                </span>
                <span className="block text-xs text-neutral-500 dark:text-neutral-400">
                  {t(`arenaEvaluators.createHint.${access}`)}
                </span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Configurations cards={cards} setCards={setCards} models={models.data?.models} loading={models.isLoading} locked={false} />
      {models.isError && <p role="alert">{t("ui.arenaForm.catalogueFailed")}</p>}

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
