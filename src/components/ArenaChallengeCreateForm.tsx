import { useState } from "react";
import { Check, FlaskConical, Plus, X } from "lucide-react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useCreateArenaChallenge } from "../hooks/useArenaChallenges";
import { useOpenRouterModels } from "../hooks/useArenaModels";
import ArenaPromptInput from "./ArenaPromptInput";
import OpenRouterModelList from "./OpenRouterModelList";
import {
  DESCRIPTION_MAX_CHARACTERS,
  type ArenaChallengeAccess,
  type ArenaChallengeCreateRequest,
  type ArenaChallengeType,
  type PromptSource,
  type SkillPreview,
} from "../types/arenaChallenge";
import { promptOf } from "../utils/arena";
import { LANGUAGES } from "../utils/const";

const inputClass =
  "w-full px-3 py-2 border border-neutral-300 dark:border-neutral-600 rounded-lg bg-white dark:bg-neutral-700 text-neutral-700 dark:text-neutral-100 focus:ring-2 focus:ring-blue-500 focus:border-transparent";
const labelClass =
  "block text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2";
const hintClass = "text-xs text-neutral-500 dark:text-neutral-400 mt-1";
const pickClass =
  "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors";

// A Battle needs two different Arena Models.
const MIN_STARTING_MODELS = 2;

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

interface StartingModelsProps {
  modelIds: string[];
  onChange: (modelIds: string[]) => void;
}

// The new Arena Challenge's starting Arena Model Pool, picked from
// OpenRouter's live list. More can be added (or removed) later.
const StartingModels = ({ modelIds, onChange }: StartingModelsProps) => {
  const { t } = useTranslation();
  const openRouter = useOpenRouterModels(true);
  const names = new Map((openRouter.data?.models ?? []).map((model) => [model.id, model.name]));
  const toggle = (id: string) =>
    onChange(modelIds.includes(id) ? modelIds.filter((m) => m !== id) : [...modelIds, id]);

  return (
    <div>
      <p className={labelClass}>{t("arenaAdmin.startingModels")}</p>
      <p className={`${hintClass} mb-2`}>
        {t("arenaAdmin.startingModelsHint", { count: MIN_STARTING_MODELS })}
      </p>
      {modelIds.length > 0 && (
        <ul className="flex flex-wrap gap-2 mb-3" aria-label={t("arenaAdmin.startingModelsChosen")}>
          {modelIds.map((id) => (
            <li
              key={id}
              className="inline-flex items-center gap-1 pl-3 pr-1 py-1 rounded-full bg-blue-50 dark:bg-blue-900/30 text-xs text-blue-800 dark:text-blue-200"
            >
              {names.get(id) ?? id}
              <button
                type="button"
                onClick={() => toggle(id)}
                className="p-0.5 rounded-full hover:bg-blue-100 dark:hover:bg-blue-800"
                aria-label={t("arenaAdmin.unselectModel", { name: names.get(id) ?? id })}
              >
                <X className="w-3 h-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <OpenRouterModelList
        models={openRouter.data?.models}
        isLoading={openRouter.isLoading}
        error={openRouter.error}
        renderAction={(model) => {
          const selected = modelIds.includes(model.id);
          return (
            <button
              type="button"
              onClick={() => toggle(model.id)}
              aria-pressed={selected}
              className={
                selected
                  ? `${pickClass} border-blue-600 bg-blue-600 text-white hover:bg-blue-700`
                  : `${pickClass} border-neutral-300 dark:border-neutral-600 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700`
              }
            >
              {selected ? <Check className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
              {selected ? t("arenaAdmin.selectedModel") : t("arenaAdmin.selectModel")}
            </button>
          );
        }}
      />
    </div>
  );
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
  const [promptSource, setPromptSource] = useState<PromptSource>(initial?.source ?? "write");
  const [skill, setSkill] = useState<SkillPreview | null>(initial?.skill ?? null);

  const set = (change: Partial<CreateFields>) =>
    setFields((current) => ({ ...current, ...change }));

  // A newly imported skill fills in the name and the card description from
  // its SKILL.md, where the admin has not written them yet.
  const changeSkill = (preview: SkillPreview | null) => {
    setSkill(preview);
    if (!preview) return;
    setFields((current) => ({
      ...current,
      name: current.name.trim() || preview.name || "",
      description:
        current.description?.trim() ||
        (preview.description ?? "").slice(0, DESCRIPTION_MAX_CHARACTERS),
    }));
  };

  // The Arena Prompt the models would get: the one written here, or the one
  // the imported skill makes.
  const prompt = promptOf(promptSource, fields.prompt, skill);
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
    fields.model_ids.length >= MIN_STARTING_MODELS &&
    !createMutation.isPending;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit) return;
    const { prompt: writtenPrompt, ...rest } = fields;
    createMutation.mutate(
      {
        ...rest,
        ...(promptSource === "skill" && skill ? { skill: skill.pin } : { prompt: writtenPrompt }),
        name: fields.name.trim(),
        description: fields.description?.trim() || undefined,
      },
      {
        onSuccess: () => {
          setFields(EMPTY);
          setSkill(null);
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
          onChange={(code) => set({ source_language: code })}
        />
        <LanguageSelect
          id="arena-challenge-target"
          label={t("arenaAdmin.targetLanguage", { context })}
          value={fields.target_language}
          onChange={(code) => set({ target_language: code })}
        />
      </div>

      <div>
        <p className={labelClass}>{t("arenaAdmin.prompt")}</p>
        <ArenaPromptInput
          id="arena-challenge-prompt"
          source={promptSource}
          onSourceChange={setPromptSource}
          written={fields.prompt}
          onWrittenChange={(value) => set({ prompt: value })}
          skill={skill}
          onSkillChange={changeSkill}
          context={context}
        />
        <p className={hintClass}>{t("arenaAdmin.promptHint")}</p>
        <Link
          to="/admin/arena-challenges/try-prompt"
          state={{ source: promptSource, prompt: fields.prompt, skill } satisfies PromptHandoff}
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

      <StartingModels
        modelIds={fields.model_ids}
        onChange={(modelIds) => set({ model_ids: modelIds })}
      />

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
