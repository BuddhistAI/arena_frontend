import CreationInputs, { type InitialInputs } from "./CreationInputs";
import PassageInputs from "./PassageInputs";
import PlanEstimate from "./PlanEstimate";
import { caseLabel, isSegmentation, languageChoices } from "../platform/platformUtils";
import { supportsAiVoting } from "../../utils/openRouterModels";
import { baseline, participantName } from "./baseline";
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
import DictationField from "./DictationField";
import { Field, FormFeedback, SubmitButton } from "./FormUI";
import { formStyles } from "./formUtils";
import ModelPicker from "./ModelPicker";
import ReferenceModePicker from "./ReferenceModePicker";
import ScorerPicker from "./ScorerPicker";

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

function inputFiles(inputs: InitialInputs) {
  const files = new FormData();
  if (inputs.file) files.set("inputs_file", inputs.file);
  else files.set("inputs_file", new Blob([inputs.text ?? ""], { type: "text/plain" }), "questions.txt");
  if (inputs.category) files.set("category_id", inputs.category);
  if (inputs.references) files.set("ground_truth_file", inputs.references);
  if (inputs.media) files.set("media_archive_file", inputs.media);
  return files;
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
  const [selectedTask, setSelectedTask] = useState(
    evaluation?.task || preset?.get("task") || "",
  );
  const [customTask, setCustomTask] = useState<string | null>(
    !evaluation && preset?.get("new_task") === "1" ? "" : null,
  );
  const tasks = [...(options.data?.tasks ?? [])];
  if (selectedTask && !tasks.some((item) => item.id === selectedTask))
    tasks.push({ id: selectedTask, label: selectedTask });
  const defaultTask = tasks.some((item) => item.id === "translation") ? "translation" : "";
  const existingTask = selectedTask || defaultTask;
  const newName = customTask?.trim().replace(/\s+/g, " ") ?? "";
  const match = tasks.find(({ id, label }) =>
    [id, label].some((value) => value.toLowerCase() === newName.toLowerCase()),
  );
  const task = customTask === null ? existingTask : match?.id ?? newName;
  const [inputLanguage, setInputLanguage] = useState(
    evaluation?.input_language || preset?.get("input_language") || "bo",
  );
  const [outputLanguage, setOutputLanguage] = useState(
    evaluation?.output_language ||
      preset?.get("output_language") ||
      (task === "question_answer" || isSegmentation(task) ? "same" : "en"),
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
  const [inputs, setInputs] = useState<InitialInputs>({});
  const script = methods.includes("script");
  const hasInputs = Boolean(inputs.file || inputs.text?.trim() || inputs.references || inputs.media ||
    inputs.busy || inputs.error);
  const inputLabel = caseLabel({task});
  // Passages and one-line examples are read differently, so inputs added for
  // one kind of task are not carried over to the other.
  const taskChanges = (next: string) => {
    if (isSegmentation(next)) setOutputLanguage("same");
    if (script || !hasInputs || isSegmentation(next) === isSegmentation(task)) return;
    setInputs({});
    setLocalError("The inputs were cleared because this task reads them differently. Add them again.");
  };
  const locked = Boolean(evaluation && evaluation.status !== "draft");
  const needsModels = methods.includes("human") || methods.includes("ai");
  const [cards, setCards] = useState(() =>
    evaluation?.configurations ?? evaluation?.model_ids?.map(baseline) ?? [],
  );
  const configured = methods.includes("human") && !evaluation?.skill_url && (!locked || !!evaluation?.configurations);
  const modelCatalog = useQuery({
    queryKey: ["platform", "availableModels", currentUser?.id],
    queryFn: contributionsApi.availableModels,
    enabled: needsModels && !locked,
    staleTime: 5 * 60_000,
    retry: false,
  });
  const selected = cards.map(card => ({
    ...card,
    name: card.name || participantName(card.model_id),
  }));
  const models = configured ? [...new Set(selected.map(c => c.model_id))] : legacyModels;
  const languages = languageChoices(options.data?.languages, [
    inputLanguage,
    outputLanguage,
  ]);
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
    reference_mode: methods.includes("ai") ? referenceMode : "blind",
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
  // Loading the default task from the catalogue is not a user edit.
  const draftKey = JSON.stringify({ ...draft, task: customTask === null ? selectedTask : task });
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
        : hasInputs ? contributionsApi.createWithInputs(draft, inputFiles(inputs))
        : contributionsApi.createEvaluation(draft),
    onSuccess: (data, submittedDraft) => {
      setSavedDraftKey(JSON.stringify({ ...submittedDraft, task: customTask === null && !selectedTask && submittedDraft.task === defaultTask ? "" : submittedDraft.task }));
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
    if (!locked && !task) {
      setLocalError("Choose a task or enter a new task name.");
      return;
    }
    if (!locked && methods.length !== 1) {
      setLocalError("Choose one evaluation method.");
      return;
    }
    if (!evaluation && hasInputs) {
      if (inputs.busy || inputs.error) {
        setLocalError(inputs.error || "Wait for file validation.");
        return;
      }
      if (script && (!inputs.category || !scorer || !inputs.file || !inputs.references)) {
        setLocalError("Choose a scoring method and category, and add both JSONL files.");
        return;
      }
      if (!script && referenceMode === "reference" && methods.includes("ai") &&
          inputs.preview?.references !== inputs.preview?.count) {
        setLocalError("Include a reference answer for every question.");
        return;
      }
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
      if (selected.length === 1) {
        setLocalError("Add a second participant or remove the model to save an empty draft.");
        return;
      }
      if (new Set(identities).size !== selected.length) {
        setLocalError("Each participant needs a different model or skill.");
        return;
      }
    }
    mutation.mutate(draft);
  };

  return (
    <form id="evaluation-setup-form" onSubmit={submit} className="space-y-6">
      <fieldset disabled={mutation.isPending} className="min-w-0 space-y-6">
      <section
        className={formStyles.card}
        aria-labelledby="evaluation-details-title"
      >
        <h2
          id="evaluation-details-title"
          className="mb-5 text-lg font-semibold"
        >
          Evaluation details
        </h2>
        <div className="space-y-4">
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <DictationField label="Evaluation name" htmlFor="evaluation-name" onChange={setName} maxLength={180} disabled={mutation.isPending}>
              <input
                id="evaluation-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={180}
                className={formStyles.input}
                placeholder="For example, Madhyamaka translation"
              />
            </DictationField>
            <div className="min-w-0">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                <label className="text-sm font-medium" htmlFor="evaluation-task">Task</label>
                {!locked && (
                  <button
                    type="button"
                    className="text-sm font-medium text-primary-700 hover:underline dark:text-primary-300"
                    onClick={() => {
                      setCustomTask(customTask === null ? "" : null);
                      taskChanges(customTask === null ? "" : existingTask);
                    }}
                  >
                    {customTask === null ? "+ New task" : "Choose existing"}
                  </button>
                )}
              </div>
              {customTask !== null ? (
                <>
                  <input
                    id="evaluation-task"
                    autoFocus
                    value={customTask}
                    onChange={(event) => {
                      setCustomTask(event.target.value);
                      taskChanges(event.target.value);
                    }}
                    required
                    maxLength={80}
                    placeholder="e.g. Align parallel passages"
                    className={formStyles.input}
                    aria-describedby="task-help"
                  />
                  <p id="task-help" className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                    {match ? `Using the existing task “${match.label}”.` : "Save this evaluation to reuse the task."}
                  </p>
                </>
              ) : (
                <select
                  id="evaluation-task"
                  value={existingTask}
                  disabled={locked}
                  required
                  onChange={(event) => {
                    setSelectedTask(event.target.value);
                    taskChanges(event.target.value);
                    if (event.target.value === "question_answer")
                      setOutputLanguage("same");
                  }}
                  className={formStyles.input}
                >
                  {!existingTask && <option value="" disabled>{tasks.length ? "Choose a task" : "Create a new task above"}</option>}
                  {tasks.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              )}
            </div>
          </div>
          <div className="grid gap-3 min-[365px]:grid-cols-2">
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
          {options.isError && !options.data && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              Could not load the language list.
            </p>
          )}
          <details className="group" open={evaluation?.description || evaluation?.tags.length || preset?.getAll("tag").length ? true : undefined}>
            <summary className="cursor-pointer py-1 text-sm font-medium text-primary-700 dark:text-primary-300">Description and context (optional)</summary>
            <div className="mt-3 space-y-3">
              <DictationField label="Short description" htmlFor="evaluation-description" onChange={setDescription} maxLength={5000} disabled={mutation.isPending}>
                <textarea
                  id="evaluation-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={5000}
                  rows={3}
                  className={formStyles.input}
                  placeholder="What are you testing, and what does a good result look like?"
                />
              </DictationField>
                <ContextTagPicker
                  label="Context"
                  value={tags}
                  options={options.data?.tags || []}
                  onChange={setTags}
                  allowCustom
                />
            </div>
          </details>
          {locked && (
            <p className={formStyles.hint}>
              Publishing locks the task, languages, method and models.
            </p>
          )}
        </div>
      </section>

      <section
        className={formStyles.card}
        aria-labelledby="evaluation-methods-title"
      >
        <h2 id="evaluation-methods-title" className="text-lg font-semibold">
          Evaluation method
        </h2>
        <div
          className="mt-3 grid gap-2 sm:grid-cols-3"
          role={locked ? "group" : "radiogroup"}
          aria-label="Evaluation methods"
        >
          {METHODS.map((method) => (
            <label
              key={method.id}
              className={`relative grid grid-cols-[auto_1fr] items-center gap-x-3 rounded-xl border p-3 text-left sm:block sm:p-4 transition-colors focus-within:ring-2 focus-within:ring-primary-500 focus-within:ring-offset-2 ${locked ? "" : "cursor-pointer"} ${methods.includes(method.id) ? "border-primary-600 bg-primary-50 ring-1 ring-inset ring-primary-600 dark:border-primary-400 dark:bg-primary-950/60 dark:ring-primary-400" : "border-neutral-200 dark:border-neutral-700 " + (locked ? "" : "hover:border-primary-300")}`}
            >
              {!locked && (
                <input
                  className="sr-only"
                  type="radio"
                  name="evaluation-method"
                  value={method.id}
                  checked={methods.includes(method.id)}
                  onChange={() => {
                    setLocalError(null);
                    if (script !== (method.id === "script")) {
                      if (hasInputs && !window.confirm("Switching scoring formats will clear the selected inputs. Continue?")) return;
                      setInputs({});
                    }
                    setMethods([method.id]);
                  }}
                />
              )}
              {locked && methods.includes(method.id) && <span className="sr-only">Selected</span>}
              <method.icon
                className={`row-span-2 size-5 sm:mb-3 ${methods.includes(method.id) ? "text-primary-600 dark:text-primary-300" : "text-neutral-400"}`}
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
              <Configurations cards={cards} setCards={setCards} locked={locked} models={modelCatalog.data?.models} loading={modelCatalog.isLoading} />
              {modelCatalog.isError && <p role="alert">Model catalogue unavailable. Refresh to retry.</p>}
            </> : <ModelPicker
              id="evaluation-models"
              label="Models to compare"
              value={models}
              onChange={setModels}
              models={methods.includes("ai") ? modelCatalog.data?.models.filter(supportsAiVoting) : modelCatalog.data?.models}
              loading={modelCatalog.isLoading}
              error={modelCatalog.error}
              disabled={locked}
              hint="Select at least two models to publish."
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
                <DictationField
                  label="Prompt"
                  htmlFor="evaluation-prompt"
                  onChange={setPrompt}
                  maxLength={16000}
                  disabled={locked || mutation.isPending}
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
                </DictationField>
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
              hint="Choose up to three judges from OpenRouter or your linked providers. Participants are excluded."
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
            {evaluation && !evaluation.benchmark_id && (
              <p className={formStyles.hint}>
                After saving, attach the test inputs and private reference
                answers. Submissions are then scored with this method.
              </p>
            )}
          </div>
        )}
      </section>

      {(!evaluation || (!locked && !script && evaluation.question_preview)) && <section className={formStyles.card + " space-y-5"}>
        {!evaluation && (isSegmentation(task) && !script
          ? <PassageInputs reference={methods.includes("ai") && referenceMode === "reference"}
              value={inputs} change={next => { setLocalError(null); setInputs(next); }} />
          : <CreationInputs key={script ? "script" : "voting"} label={inputLabel} script={script}
              reference={methods.includes("ai") && referenceMode === "reference"}
              value={inputs} change={next => { setLocalError(null); setInputs(next); }} />)}
        {!script && <PlanEstimate draft={draft} preview={evaluation?.question_preview ?? inputs.preview} label={inputLabel}
          models={modelCatalog.data?.models ?? []} count={evaluation?.question_preview?.count ?? inputs.preview?.count ?? 0} />}
      </section>}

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
        {participantAccess === "team" && (
          <p className={formStyles.hint}>After saving, add people by username or email in Reviewers.</p>
        )}
        {methods.includes("ai") && <p className={formStyles.hint}>Only you and administrators can start AI voting runs and approve inference spending.</p>}
      </section>
      <FormFeedback
        error={localError || mutation.error}
        success={mutation.isSuccess ? "Evaluation saved." : undefined}
      />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <SubmitButton pending={mutation.isPending}>
            <Save className="size-4" aria-hidden />
            {evaluation ? "Save changes" : "Save draft"}
          </SubmitButton>
          {onCancel && (!evaluation || draftKey !== savedDraftKey) && (
            <button
              type="button"
              className={formStyles.secondary}
              disabled={mutation.isPending}
              onClick={() => {
                if ((draftKey === savedDraftKey && !hasInputs) || window.confirm("Discard unsaved evaluation changes?")) {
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
      </fieldset>
    </form>
  );
}
