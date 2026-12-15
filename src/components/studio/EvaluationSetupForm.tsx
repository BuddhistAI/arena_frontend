import { supportsAiVoting } from "../../utils/openRouterModels";
import { baseline } from "./baseline";
import Configurations from "./Configurations";
import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Code2, Cpu, ExternalLink, Save, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { contributionsApi } from "../../api/contributions";
import { useAuth } from "../../auth/use-auth-hook";
import { usePlatformOptions } from "../../hooks/usePlatform";
import type {
  EvaluationDraft,
  EvaluationMethod,
  ManagedEvaluation,
  ReferenceMode,
} from "../../types/contributions";
import { ContextTagPicker } from "../platform/PlatformUI";
import { Field, FormFeedback, SubmitButton } from "./FormUI";
import { formStyles } from "./formUtils";
import ModelPicker from "./ModelPicker";
import ReferenceModePicker from "./ReferenceModePicker";
import ScorerPicker from "./ScorerPicker";

const DEFAULT_LANGUAGES = [
  { code: "en", label: "English" },
  { code: "bo", label: "Tibetan" },
  { code: "pi", label: "Pāli" },
  { code: "sa", label: "Sanskrit" },
  { code: "zh", label: "Chinese" },
  { code: "ja", label: "Japanese" },
  { code: "th", label: "Thai" },
  { code: "vi", label: "Vietnamese" },
  { code: "si", label: "Sinhala" },
  { code: "my", label: "Burmese" },
  { code: "hi", label: "Hindi" },
  { code: "fr", label: "French" },
  { code: "de", label: "German" },
  { code: "es", label: "Spanish" },
  { code: "it", label: "Italian" },
  { code: "ko", label: "Korean" },
];
const DEFAULT_TASKS = [
  { id: "translation", label: "Translate a text" },
  { id: "question_answer", label: "Answer a Buddhist question" },
  { id: "ocr", label: "Read a scanned text" },
  { id: "transcription", label: "Transcribe audio" },
  { id: "summarization", label: "Summarize a text" },
  { id: "extraction", label: "Extract structured information" },
];
const METHODS = [
  {
    id: "human",
    label: "Human voting",
    description: "People compare two responses.",
    icon: Users,
  },
  {
    id: "ai",
    label: "AI voting",
    description: "AI judges apply your criteria.",
    icon: Cpu,
  },
  {
    id: "script",
    label: "Script scoring",
    description: "A scorer checks reference answers.",
    icon: Code2,
  },
] as const;

interface SetupProps {
  evaluation?: ManagedEvaluation;
  preset?: URLSearchParams;
  onSaved: (evaluation: ManagedEvaluation) => void;
  onCancel?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onSavingChange?: (saving: boolean) => void;
}

export default function EvaluationSetupForm({
  evaluation,
  preset,
  onSaved,
  onCancel,
  onDirtyChange,
  onSavingChange,
}: SetupProps) {
  const { currentUser } = useAuth();
  const queryClient = useQueryClient();
  const options = usePlatformOptions();
  const [name, setName] = useState(evaluation?.name || "");
  const [description, setDescription] = useState(evaluation?.description || "");
  const [task, setTask] = useState(
    evaluation?.task || preset?.get("task") || "translation",
  );
  const [inputLanguage, setInputLanguage] = useState(
    evaluation?.input_language || preset?.get("input_language") || "bo",
  );
  const [outputLanguage, setOutputLanguage] = useState(
    evaluation?.output_language ||
      preset?.get("output_language") ||
      (task === "question_answer" ? "same" : "en"),
  );
  const [tags, setTags] = useState(
    evaluation?.tags || preset?.getAll("tag") || [],
  );
  const [methods, setMethods] = useState<EvaluationMethod[]>(
    evaluation ? (evaluation.status === "draft" && evaluation.methods.length !== 1 ? [] : evaluation.methods) : [
      preset?.get("method") === "ai"
        ? "ai"
        : preset?.get("method") === "script"
          ? "script"
          : "human",
    ],
  );
  const [participantAccess, setParticipantAccess] = useState(
    evaluation?.participant_access || "public",
  );
  const [source, setSource] = useState<"prompt" | "skill">(
    evaluation?.skill_url || preset?.get("source") === "skill"
      ? "skill"
      : "prompt",
  );
  const [prompt, setPrompt] = useState(evaluation?.prompt || "");
  const [skillUrl, setSkillUrl] = useState(evaluation?.skill_url || "");
  const [legacyModels, setModels] = useState(evaluation?.model_ids || []);
  const [judges, setJudges] = useState(evaluation?.judge_model_ids || []);
  const [rubric, setRubric] = useState(evaluation?.rubric || "");
  const [referenceMode, setReferenceMode] = useState<ReferenceMode>(
    evaluation?.reference_mode || "blind",
  );
  const [scorer, setScorer] = useState(evaluation?.scorer ?? null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [customTask, setCustomTask] = useState(false);
  const locked = Boolean(evaluation && evaluation.status !== "draft");
  const needsModels = methods.includes("human") || methods.includes("ai");
  const [cards, setCards] = useState(() =>
    evaluation?.configurations ?? (evaluation?.model_ids?.length ? evaluation.model_ids.map(baseline) : [baseline(), baseline()]),
  );
  const configured = methods.includes("human") && !evaluation?.skill_url && (!locked || !!evaluation?.configurations);
  const selected = cards.filter(c => c.model_id.trim()).map(c => ({
    ...c, model_id: c.model_id.trim(), name: c.name.trim() || c.model_id.trim(),
  }));
  const models = configured ? [...new Set(selected.map(c => c.model_id))] : legacyModels;
  const modelCatalog = useQuery({
    queryKey: ["platform", "availableModels", currentUser?.id],
    queryFn: contributionsApi.availableModels,
    enabled: needsModels && !locked,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const languages = [...DEFAULT_LANGUAGES];
  options.data?.languages.forEach((language) => {
    const index = languages.findIndex((item) => item.code === language.code);
    if (index < 0) languages.push(language);
    else languages[index] = language;
  });
  for (const language of [inputLanguage, outputLanguage])
    if (
      language &&
      language !== "same" &&
      !languages.some((item) => item.code === language)
    )
      languages.push({ code: language, label: language });
  languages.sort((a, b) => a.label.localeCompare(b.label));
  const tasks = [...DEFAULT_TASKS];
  options.data?.tasks.forEach((item) => {
    if (!tasks.some((existing) => existing.id === item.id)) tasks.push(item);
  });
  if (task && !tasks.some((item) => item.id === task))
    tasks.push({ id: task, label: task });
  const draft: EvaluationDraft = {
    name: name.trim(),
    description: description.trim(),
    task: task.trim(),
    input_language: inputLanguage.trim(),
    output_language:
      outputLanguage === "same" ? inputLanguage.trim() : outputLanguage.trim(),
    tags,
    methods,
    participant_access: participantAccess,
    result_visibility: "public",
    reference_mode: referenceMode,
    configurations: configured && selected.length ? selected : null,
    model_ids: needsModels ? models : [],
    judge_model_ids: methods.includes("ai") ? judges : [],
    prompt: needsModels && (configured || source === "prompt") ? prompt.trim() || null : null,
    skill_url:
      needsModels && !configured && source === "skill" ? skillUrl.trim() || null : null,
    rubric: methods.includes("ai") ? rubric.trim() || null : null,
    ...(methods.includes("script") && {
      scorer: scorer && {
        name: scorer.name,
        params: Object.fromEntries(
          Object.entries(scorer.params).filter(([, value]) => value !== ""),
        ),
      },
    }),
  };
  const draftKey = JSON.stringify(draft);
  const [savedDraftKey, setSavedDraftKey] = useState(draftKey);
  useEffect(() => {
    onDirtyChange?.(draftKey !== savedDraftKey);
  }, [draftKey, savedDraftKey, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);
  const mutation = useMutation({
    mutationFn: (draft: EvaluationDraft) =>
      evaluation
        ? contributionsApi.updateEvaluation(
            evaluation.id,
            locked
              ? {
                  name: draft.name,
                  description: draft.description,
                  tags: draft.tags,
                  participant_access: draft.participant_access,
                  result_visibility: draft.result_visibility,
                }
              : draft,
          )
        : contributionsApi.createEvaluation(draft),
    onSuccess: (data, submittedDraft) => {
      setSavedDraftKey(JSON.stringify(submittedDraft));
      void queryClient.invalidateQueries({ queryKey: ["platform"] });
      onSaved(data);
    },
  });
  useEffect(() => {
    onSavingChange?.(mutation.isPending);
    return () => onSavingChange?.(false);
  }, [mutation.isPending, onSavingChange]);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending) return;
    setLocalError(null);
    if (!locked && methods.length !== 1) {
      setLocalError("Choose one evaluation method.");
      return;
    }
    if (tags.length > 30) {
      setLocalError("Choose no more than 30 context tags.");
      return;
    }
    if (
      !locked &&
      methods.includes("ai") &&
      judges.some((judge) => models.includes(judge))
    ) {
      setLocalError(
        "Choose AI judges that are different from the models being compared.",
      );
      return;
    }
    if (configured && !locked) {
      const identities = selected.map(c => JSON.stringify([c.model_id, c.harness, c.package_id, c.prompt?.trim() || '', c.max_tokens, c.temperature]));
      if ((selected.length && selected.length !== cards.length) || new Set(identities).size !== selected.length ||
        cards.some(c => !c.model_id.trim() && (c.package_id || c.name || c.harness !== "direct-v1" || c.temperature || c.max_tokens !== 4096))) {
        setLocalError("Enter an exact model ID for each card and choose at least two distinct configurations.");
        return;
      }
    }
    mutation.mutate(draft);
  };

  return (
    <form id="evaluation-setup-form" onSubmit={submit} className="space-y-6">
      <section
        className={formStyles.card}
        aria-labelledby="evaluation-details-title"
      >
        <h2
          id="evaluation-details-title"
          className="mb-5 text-lg font-semibold"
        >
          What would you like to evaluate?
        </h2>
        <div className="space-y-5">
          <Field label="Evaluation name" htmlFor="evaluation-name">
            <input
              id="evaluation-name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              required
              maxLength={180}
              className={formStyles.input}
              placeholder="For example, Madhyamaka translation"
            />
          </Field>
          <Field label="Short description" htmlFor="evaluation-description">
            <textarea
              id="evaluation-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              maxLength={5000}
              rows={3}
              className={formStyles.input}
              placeholder="What are you testing, and what does a good result look like?"
            />
          </Field>
          <div className="grid items-start gap-5 sm:grid-cols-2">
            <Field label="Task" htmlFor="evaluation-task">
              {customTask ? (
                <input
                  id="evaluation-task"
                  value={task}
                  onChange={(event) => setTask(event.target.value)}
                  required
                  maxLength={80}
                  placeholder="Name your task"
                  className={formStyles.input}
                />
              ) : (
                <select
                  id="evaluation-task"
                  value={task}
                  disabled={locked}
                  onChange={(event) => {
                    if (event.target.value === "__custom") {
                      setCustomTask(true);
                      setTask("");
                    } else {
                      setTask(event.target.value);
                      if (event.target.value === "question_answer")
                        setOutputLanguage("same");
                    }
                  }}
                  className={formStyles.input}
                >
                  {tasks.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                  <option value="__custom">Create a new task…</option>
                </select>
              )}
            </Field>
            <ContextTagPicker
              label="Context"
              value={tags}
              options={options.data?.tags || []}
              onChange={setTags}
              allowCustom
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Input language" htmlFor="evaluation-input-language">
              <select
                id="evaluation-input-language"
                value={inputLanguage}
                disabled={locked}
                onChange={(event) => setInputLanguage(event.target.value)}
                className={formStyles.input}
              >
                {languages.map((language) => (
                  <option key={language.code} value={language.code}>
                    {language.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Output language" htmlFor="evaluation-output-language">
              <select
                id="evaluation-output-language"
                value={outputLanguage}
                disabled={locked}
                onChange={(event) => setOutputLanguage(event.target.value)}
                className={formStyles.input}
              >
                <option value="same">Same as input</option>
                {languages.map((language) => (
                  <option key={language.code} value={language.code}>
                    {language.label}
                  </option>
                ))}
              </select>
            </Field>
          </div>
          {locked && (
            <p className={formStyles.hint}>
              The task, languages, evaluation method, and model setup stay fixed after
              publication, so existing results keep their meaning.
            </p>
          )}
        </div>
      </section>

      <section
        className={formStyles.card}
        aria-labelledby="evaluation-methods-title"
      >
        <h2 id="evaluation-methods-title" className="text-lg font-semibold">
          How should responses be evaluated?
        </h2>
        <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
          {locked ? "Evaluation methods are fixed after publication." : "Choose one method."}
        </p>
        <div
          className="mt-5 grid gap-3 sm:grid-cols-3"
          role={locked ? "group" : "radiogroup"}
          aria-label="Evaluation methods"
        >
          {METHODS.map((method) => (
            <label
              key={method.id}
              className={`relative rounded-xl border p-4 text-left transition-colors focus-within:ring-2 focus-within:ring-primary-500 focus-within:ring-offset-2 ${locked ? "" : "cursor-pointer"} ${methods.includes(method.id) ? "border-primary-600 bg-primary-50 ring-1 ring-inset ring-primary-600 dark:border-primary-400 dark:bg-primary-950/60 dark:ring-primary-400" : "border-neutral-200 dark:border-neutral-700 " + (locked ? "" : "hover:border-primary-300")}`}
            >
              {!locked && (
                <input
                  className="sr-only"
                  type="radio"
                  name="evaluation-method"
                  value={method.id}
                  checked={methods.includes(method.id)}
                  onChange={() => setMethods([method.id])}
                />
              )}
              {locked && methods.includes(method.id) && <span className="sr-only">Selected</span>}
              <method.icon
                className={`mb-3 size-5 ${methods.includes(method.id) ? "text-primary-600 dark:text-primary-300" : "text-neutral-400"}`}
                aria-hidden
              />
              <span className="block text-sm font-semibold">
                {method.label}
              </span>
              <span className="mt-1 block text-sm leading-5 text-neutral-500 dark:text-neutral-400">
                {method.description}
              </span>
            </label>
          ))}
        </div>
        {needsModels && (
          <div className="mt-6 space-y-5 border-t border-neutral-200 pt-5 dark:border-neutral-700">
            {configured ? <>
              <Configurations cards={cards} setCards={setCards} locked={locked} models={methods.includes("ai") ? modelCatalog.data?.models.filter(supportsAiVoting) : modelCatalog.data?.models} />
              {modelCatalog.isError && <p role="alert">Model catalogue unavailable. Refresh to retry.</p>}
              {methods.includes("ai") && <p className={formStyles.hint}>AI voting uses the shared prompt and distinct models only. Packages and per-card settings apply to human battles.</p>}
            </> : <ModelPicker
              id="evaluation-models"
              label="Models to compare"
              value={models}
              onChange={setModels}
              models={methods.includes("ai") ? modelCatalog.data?.models.filter(supportsAiVoting) : modelCatalog.data?.models}
              loading={modelCatalog.isLoading}
              error={modelCatalog.error}
              disabled={locked}
              hint="Choose at least two models before publishing. You can save the draft first."
            />}
            <fieldset>
              <legend className={formStyles.label}>
                Instructions for the models
              </legend>
              {!configured && <div
                className="mb-4 flex flex-wrap gap-2"
                role="group"
                aria-label="Instructions source"
              >
                {(
                  [
                    ["prompt", "Write instructions"],
                    ["skill", "Import a skill"],
                  ] as const
                ).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    disabled={locked}
                    aria-pressed={source === value}
                    onClick={() => setSource(value)}
                    className={
                      source === value
                        ? formStyles.primary
                        : formStyles.secondary
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>}
              {configured || source === "prompt" ? (
                <Field
                  label="Prompt"
                  htmlFor="evaluation-prompt"
                  hint="These instructions are used consistently for the models being compared."
                >
                  <textarea
                    id="evaluation-prompt"
                    value={prompt}
                    disabled={locked}
                    onChange={(event) => setPrompt(event.target.value)}
                    maxLength={16000}
                    rows={6}
                    className={formStyles.input}
                    placeholder="Describe the task, expected response, and any important conventions."
                  />
                </Field>
              ) : (
                <Field
                  label="Skill folder on GitHub"
                  htmlFor="evaluation-skill"
                  hint="A folder containing SKILL.md. Publication saves the exact skill version used by this evaluation."
                >
                  <input
                    id="evaluation-skill"
                    type="url"
                    value={skillUrl}
                    disabled={locked}
                    onChange={(event) => setSkillUrl(event.target.value)}
                    maxLength={2000}
                    className={formStyles.input}
                    placeholder="https://github.com/organization/repository/tree/main/skills/your-skill"
                  />
                </Field>
              )}
            </fieldset>
          </div>
        )}
        {methods.includes("ai") && (
          <div className="mt-6 space-y-5 border-t border-neutral-200 pt-5 dark:border-neutral-700">
            <ReferenceModePicker
              value={referenceMode}
              onChange={setReferenceMode}
              disabled={locked}
            />
            <ModelPicker
              id="evaluation-judges"
              label="Judge models for AI voting"
              value={judges}
              onChange={setJudges}
              models={modelCatalog.data?.models.filter(
                (model) => supportsAiVoting(model) && !models.includes(model.id),
              )}
              loading={modelCatalog.isLoading}
              error={modelCatalog.error}
              max={3}
              disabled={locked}
              hint="Choose up to three independent voters. Choose a priced OpenRouter or configured provider model. Add the matching keys in Studio."
            />
            <Field label="Judging criteria" htmlFor="evaluation-rubric">
              <textarea
                id="evaluation-rubric"
                value={rubric}
                disabled={locked}
                onChange={(event) => setRubric(event.target.value)}
                maxLength={8000}
                rows={5}
                className={formStyles.input}
                placeholder="For example, accuracy of Buddhist terminology, fidelity to the source, and clarity. Explain how to resolve a tie."
              />
            </Field>
          </div>
        )}
        {methods.includes("script") && (
          <div className="mt-6 space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-700">
            <ScorerPicker
              value={scorer}
              onChange={setScorer}
              disabled={locked || Boolean(evaluation?.benchmark_id)}
            />
            {!evaluation?.benchmark_id && (
              <p className={formStyles.hint}>
                After saving, attach the test inputs and private reference
                answers. Submissions are then scored with this method.
              </p>
            )}
          </div>
        )}
      </section>

      <section
        className={formStyles.card}
        aria-labelledby="evaluation-access-title"
      >
        <h2 id="evaluation-access-title" className="text-lg font-semibold">
          {methods.includes("human") ? "Who can vote?" : "Who can contribute?"}
        </h2>
        <div className="mt-5 max-w-xl">
          <Field
            label={methods.includes("human") ? "Voting access" : "Participation"}
            htmlFor="evaluation-participant-access"
          >
            <select
              id="evaluation-participant-access"
              value={participantAccess}
              onChange={(event) =>
                setParticipantAccess(event.target.value as "public" | "team")
              }
              className={formStyles.input}
            >
              <option value="public">{methods.includes("human") ? "Open voting — anyone signed in" : "Open participation — anyone signed in"}</option>
              <option value="team">Assigned reviewers only</option>
            </select>
          </Field>
        </div>
        <p className="mt-4 text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          Once published, everyone can see this evaluation, its progress, and its results.
        </p>
        <p className={formStyles.hint}>
          {participantAccess === "team"
            ? `You and the reviewers you assign can ${methods.includes("human") ? "vote and contribute" : "contribute test cases and outputs"}. After saving, add people by username or email in Reviewers.`
            : `Anyone signed in can ${methods.includes("human") ? "vote and contribute" : "contribute test cases and outputs"}. People can browse the evaluation and results without signing in.`}
        </p>
        {methods.includes("ai") && <p className={formStyles.hint}>Only you and administrators can start AI voting runs and approve inference spending.</p>}
        {!evaluation && (
          <p className={`${formStyles.hint} mt-3`}>
            Next, upload your questions or test cases, assign reviewers if needed, and publish when ready.
          </p>
        )}
      </section>
      <FormFeedback
        error={localError || mutation.error}
        success={mutation.isSuccess ? "Evaluation saved." : undefined}
      />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <SubmitButton pending={mutation.isPending}>
            <Save className="size-4" aria-hidden />
            {evaluation ? "Save changes" : methods.includes("script") ? "Save & set up scoring" : "Save & add questions"}
          </SubmitButton>
          {onCancel && (!evaluation || draftKey !== savedDraftKey) && (
            <button
              type="button"
              className={formStyles.secondary}
              disabled={mutation.isPending}
              onClick={() => {
                if (draftKey === savedDraftKey || window.confirm("Discard unsaved evaluation changes?")) {
                  onCancel();
                }
              }}
            >
              Cancel
            </button>
          )}
        </div>
        <Link to="/resources?type=guides&q=GEPA" className={formStyles.quiet}>
          <BookOpen className="size-4" aria-hidden />
          Improve a prompt or skill with GEPA
          <ExternalLink className="size-3.5" aria-hidden />
        </Link>
      </div>
    </form>
  );
}
