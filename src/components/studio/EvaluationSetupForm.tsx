import CreationInputs, { type InitialInputs } from "./CreationInputs";
import PassageInputs from "./PassageInputs";
import PlanEstimate from "./PlanEstimate";
import { isBuiltInTask, isSegmentation, languageChoices, taskChoices, taskLabel } from "../platform/platformUtils";
import { filledNames, knownNames, matchTerms, tagLabel, termName, type TermCandidate } from "../platform/termNames";
import { TermNamesEditor, TermNamesFields } from "./TermNamesFields";
import { platformApi } from "../../api/platform";
import { findUiLanguage, UI_LANGUAGE_CODES } from "../../i18n/languages";
import { supportsAiVoting } from "../../utils/openRouterModels";
import { baseline, participantName } from "./baseline";
import Configurations from "./Configurations";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { BookOpen, Code2, Cpu, ExternalLink, Save, Users } from "lucide-react";
import { useTranslation } from "react-i18next";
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
import { caseKind, formStyles } from "./formUtils";
import ModelPicker from "./ModelPicker";
import ReferenceModePicker from "./ReferenceModePicker";
import ScorerPicker from "./ScorerPicker";
import SourceDetailsFields from "./SourceDetailsFields";
import { compactSourceDetails } from "./questionSource";
import type { SourceDetails, TermNames } from "../../types/platform";

// Labels: studioSetup.setup.methods.<id>.
const METHODS = [
  { id: "human", icon: Users },
  { id: "ai", icon: Cpu },
  { id: "script", icon: Code2 },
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
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const options = usePlatformOptions();
  const [name, setName] = useState(evaluation?.name || "");
  const [description, setDescription] = useState(evaluation?.description || "");
  const [sourceDetails, setSourceDetails] = useState<SourceDetails>(evaluation?.source_details ?? {});
  const [selectedTask, setSelectedTask] = useState(
    evaluation?.task || preset?.get("task") || "",
  );
  // A new task's names, by UI language; null while choosing an existing task.
  const [customTask, setCustomTask] = useState<TermNames | null>(
    !evaluation && preset?.get("new_task") === "1" ? {} : null,
  );
  const [editingTaskNames, setEditingTaskNames] = useState(false);
  // Every task, the app's own ones by their names in the UI language.
  const tasks = taskChoices(options.data?.tasks);
  if (selectedTask && !tasks.some((item) => item.id === selectedTask))
    tasks.push({ id: selectedTask, label: taskLabel(selectedTask, selectedTask) });
  const defaultTask = tasks.some((item) => item.id === "translation") ? "translation" : "";
  const existingTask = selectedTask || defaultTask;
  const typedNames = filledNames(customTask ?? {});
  const newName = termName(typedNames, "");
  // A typed name that a task already has, in any language, picks that task
  // rather than making a new one; names that look alike are offered.
  const candidates: TermCandidate[] = (options.data?.tasks ?? []).map((item) => ({
    key: item.id,
    label: taskLabel(item.id, item.names ?? item.label),
    names: [item.id, item.label, taskLabel(item.id, item.names ?? item.label), ...Object.values(item.names ?? {}).filter((name): name is string => Boolean(name))],
  }));
  const { exact: match, similar } = customTask === null ? { exact: undefined, similar: [] } : matchTerms(typedNames, candidates);
  const task = customTask === null ? existingTask : match?.key ?? newName;
  const taskOption = (options.data?.tasks ?? []).find((item) => item.id === existingTask);
  const taskNames = taskOption?.names ?? evaluation?.task_names ?? knownNames("task", existingTask) ?? {};
  const missingTaskNames = UI_LANGUAGE_CODES.filter((code) => !taskNames[code]);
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
  // Tags typed in this form: their names until saved.
  const [newTags, setNewTags] = useState<Record<string, TermNames>>({});
  const [editingTag, setEditingTag] = useState<string | null>(null);
  const tagTerms = options.data?.tag_terms ?? {};
  const changeTags = (next: string[]) => {
    const known = new Set(options.data?.tags ?? []);
    setNewTags((previous) =>
      Object.fromEntries(next.filter((tag) => !known.has(tag)).map((tag) => [tag, previous[tag] ?? { [i18n.language]: tag }])),
    );
    setTags(next);
  };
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
  const kind = caseKind(task);
  // Passages and one-line examples are read differently, so inputs added for
  // one kind of task are not carried over to the other.
  const taskChanges = (next: string) => {
    if (isSegmentation(next)) setOutputLanguage("same");
    if (script || !hasInputs || isSegmentation(next) === isSegmentation(task)) return;
    setInputs({});
    setLocalError(t("studioSetup.setup.errors.inputsCleared"));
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
    source_details: compactSourceDetails(sourceDetails),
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
  const draftKey = JSON.stringify({ ...draft, task: customTask === null ? selectedTask : task, newTags });
  const [savedDraftKey, setSavedDraftKey] = useState(draftKey);
  useEffect(() => {
    onDirtyChange?.(draftKey !== savedDraftKey);
  }, [draftKey, savedDraftKey, onDirtyChange]);
  useEffect(() => () => onDirtyChange?.(false), [onDirtyChange]);
  // The draft with each new task and tag added first, under their keys.
  const resolved = useRef<EvaluationDraft | null>(null);
  async function addTerms(draft: EvaluationDraft): Promise<EvaluationDraft> {
    let next = draft;
    if (!locked && customTask !== null && !match && Object.keys(typedNames).length) {
      const term = await platformApi.createTerm("task", typedNames, i18n.language);
      next = { ...next, task: term.key };
    }
    const tagKeys = await Promise.all(next.tags.map(async (tag) => {
      const names = newTags[tag] && filledNames(newTags[tag]);
      if (!names || !Object.keys(names).length) return tag;
      return (await platformApi.createTerm("tag", names, names[i18n.language] ? i18n.language : Object.keys(names)[0])).key;
    }));
    return { ...next, tags: [...new Set(tagKeys)] };
  }
  const mutation = useMutation({
    mutationFn: async (submitted: EvaluationDraft) => {
      const draft = await addTerms(submitted);
      resolved.current = draft;
      return evaluation
        ? contributionsApi.updateEvaluation(
            evaluation.id,
            locked
              ? {
                  name: draft.name,
                  description: draft.description,
                  source_details: draft.source_details,
                  tags: draft.tags,
                  participant_access: draft.participant_access,
                  result_visibility: draft.result_visibility,
                }
              : draft,
          )
        : hasInputs ? contributionsApi.createWithInputs(draft, inputFiles(inputs))
        : contributionsApi.createEvaluation(draft);
    },
    onSuccess: (data, submitted) => {
      const submittedDraft = resolved.current ?? submitted;
      // New tasks and tags are now ones to choose, under their keys.
      if (customTask !== null) {
        setCustomTask(null);
        setSelectedTask(submittedDraft.task);
      }
      setTags(submittedDraft.tags);
      setNewTags({});
      setSavedDraftKey(JSON.stringify({ ...submittedDraft, task: customTask === null && !selectedTask && submittedDraft.task === defaultTask ? "" : submittedDraft.task, newTags: {} }));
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
      setLocalError(t("studioSetup.setup.errors.noTask"));
      return;
    }
    if (!locked && methods.length !== 1) {
      setLocalError(t("studioSetup.setup.errors.noMethod"));
      return;
    }
    if (!evaluation && hasInputs) {
      if (inputs.busy || inputs.error) {
        setLocalError(inputs.error || t("studioSetup.setup.errors.validating"));
        return;
      }
      if (script && (!inputs.category || !scorer || !inputs.file || !inputs.references)) {
        setLocalError(t("studioSetup.setup.errors.scoringInputs"));
        return;
      }
      if (!script && referenceMode === "reference" && methods.includes("ai") &&
          inputs.preview?.references !== inputs.preview?.count) {
        setLocalError(t("studioSetup.setup.errors.references"));
        return;
      }
    }
    if (tags.length > 30) {
      setLocalError(t("studioSetup.setup.errors.tooManyTags", { max: 30 }));
      return;
    }
    if (
      !locked &&
      methods.includes("ai") &&
      judges.some((judge) => models.includes(judge))
    ) {
      setLocalError(t("studioSetup.judging.distinctJudges"));
      return;
    }
    if (configured && !locked) {
      const identities = selected.map(c => JSON.stringify([c.model_id, c.harness, c.package_id, c.prompt?.trim() || '', c.max_tokens, c.temperature]));
      if (selected.length === 1) {
        setLocalError(t("studioSetup.setup.errors.oneParticipant"));
        return;
      }
      if (new Set(identities).size !== selected.length) {
        setLocalError(t("studioSetup.setup.errors.duplicateParticipants"));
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
          {t("studioSetup.setup.details")}
        </h2>
        <div className="space-y-4">
          <div className="grid items-start gap-3 sm:grid-cols-2">
            <DictationField label={t("studioSetup.setup.name")} htmlFor="evaluation-name" onChange={setName} maxLength={180} disabled={mutation.isPending}>
              <input
                id="evaluation-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                required
                maxLength={180}
                className={formStyles.input}
                placeholder={t("studioSetup.setup.namePlaceholder")}
              />
            </DictationField>
            <div className="min-w-0">
              <div className="mb-1.5 flex items-center justify-between gap-2">
                {customTask === null
                  ? <label className="text-sm font-medium" htmlFor="evaluation-task">{t("studioSetup.setup.task")}</label>
                  : <span className="text-sm font-medium" id="evaluation-task-heading">{t("studioSetup.setup.task")}</span>}
                {!locked && (
                  <button
                    type="button"
                    className="text-sm font-medium text-primary-700 hover:underline dark:text-primary-300"
                    onClick={() => {
                      setCustomTask(customTask === null ? {} : null);
                      setEditingTaskNames(false);
                      taskChanges(customTask === null ? "" : existingTask);
                    }}
                  >
                    {customTask === null ? t("studioSetup.setup.newTask") : t("studioSetup.setup.existingTask")}
                  </button>
                )}
              </div>
              {customTask !== null ? (
                <div role="group" aria-labelledby="evaluation-task-heading">
                  <TermNamesFields
                    value={customTask}
                    onChange={(names) => {
                      setCustomTask(names);
                      const typed = filledNames(names);
                      taskChanges(matchTerms(typed, candidates).exact?.key ?? termName(typed, ""));
                    }}
                    primary={i18n.language}
                    label={t("studioSetup.terms.nameIn", { language: findUiLanguage(i18n.language)?.nativeName })}
                    required
                    autoFocus
                    placeholder={t("studioSetup.setup.taskPlaceholder")}
                    describedBy="task-help"
                  />
                  <div id="task-help" aria-live="polite" className="mt-1 text-xs text-neutral-600 dark:text-neutral-400">
                    {match ? (
                      t("studioSetup.setup.usingTask", { task: match.label })
                    ) : similar.length ? (
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span>{t("studioSetup.terms.similarTasks")}</span>
                        {similar.map((item) => (
                          <button
                            key={item.key}
                            type="button"
                            onClick={() => {
                              setCustomTask(null);
                              setSelectedTask(item.key);
                              taskChanges(item.key);
                            }}
                            className="rounded-full border border-primary-300 px-2.5 py-1 font-medium text-primary-700 hover:bg-primary-50 dark:border-primary-700 dark:text-primary-300 dark:hover:bg-neutral-800"
                          >
                            {t("studioSetup.terms.useTask", { task: item.label })}
                          </button>
                        ))}
                      </div>
                    ) : (
                      t("studioSetup.setup.saveToReuse")
                    )}
                  </div>
                </div>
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
                  {!existingTask && <option value="" disabled>{tasks.length ? t("studioSetup.setup.chooseTask") : t("studioSetup.setup.createTaskAbove")}</option>}
                  {tasks.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
                </select>
              )}
              {customTask === null && taskOption?.can_edit && !isBuiltInTask(existingTask) && (
                <div className="mt-1.5">
                  <button
                    type="button"
                    aria-expanded={editingTaskNames}
                    onClick={() => setEditingTaskNames(!editingTaskNames)}
                    className="text-xs font-medium text-primary-700 hover:underline dark:text-primary-300"
                  >
                    {missingTaskNames.length
                      ? t("studioSetup.terms.addNames", { count: missingTaskNames.length })
                      : t("studioSetup.terms.editNames")}
                  </button>
                  {editingTaskNames && (
                    <div className="mt-2 rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
                      <TermNamesEditor kind="task" termKey={existingTask} names={taskNames} onDone={() => setEditingTaskNames(false)} />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
          <div className="grid gap-3 min-[365px]:grid-cols-2">
            <Field label={t("studioSetup.setup.inputLanguage")} htmlFor="evaluation-input-language">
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
            <Field label={t("studioSetup.setup.outputLanguage")} htmlFor="evaluation-output-language">
              <select
                id="evaluation-output-language"
                value={outputLanguage}
                disabled={locked}
                onChange={(event) => setOutputLanguage(event.target.value)}
                className={formStyles.input}
              >
                <option value="same">{t("studioSetup.setup.sameAsInput")}</option>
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
              {t("studioSetup.setup.languagesFailed")}
            </p>
          )}
          <details className="group" open={evaluation?.description || evaluation?.tags.length || preset?.getAll("tag").length ? true : undefined}>
            <summary className="cursor-pointer py-1 text-sm font-medium text-primary-700 dark:text-primary-300">{t("studioSetup.setup.descriptionAndContext")}</summary>
            <div className="mt-3 space-y-3">
              <DictationField label={t("studioSetup.setup.description")} htmlFor="evaluation-description" onChange={setDescription} maxLength={5000} disabled={mutation.isPending}>
                <textarea
                  id="evaluation-description"
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  maxLength={5000}
                  rows={3}
                  className={formStyles.input}
                  placeholder={t("studioSetup.setup.descriptionPlaceholder")}
                />
              </DictationField>
                <ContextTagPicker
                  label={t("studioSetup.setup.context")}
                  value={tags}
                  options={options.data?.tags || []}
                  onChange={changeTags}
                  allowCustom
                  names={newTags}
                />
                {Object.keys(newTags).length > 0 && (
                  <div className="space-y-3 rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
                    <p className="text-sm font-medium">{t("studioSetup.terms.newTags")}</p>
                    <p className="text-xs text-neutral-600 dark:text-neutral-400">{t("studioSetup.terms.newTagsHint")}</p>
                    {Object.entries(newTags).map(([tag, names]) => (
                      <TermNamesFields
                        key={tag}
                        value={names}
                        onChange={(next) => setNewTags((previous) => ({ ...previous, [tag]: next }))}
                        primary={names[i18n.language] !== undefined ? i18n.language : Object.keys(names)[0] ?? i18n.language}
                        label={t("studioSetup.terms.tagIn", { tag, language: findUiLanguage(i18n.language)?.nativeName })}
                      />
                    ))}
                  </div>
                )}
                {tags.filter((tag) => tagTerms[tag]?.can_edit && !newTags[tag] && UI_LANGUAGE_CODES.some((code) => !tagTerms[tag].names[code])).map((tag) => (
                  <div key={tag} className="text-xs">
                    <button
                      type="button"
                      aria-expanded={editingTag === tag}
                      onClick={() => setEditingTag(editingTag === tag ? null : tag)}
                      className="font-medium text-primary-700 hover:underline dark:text-primary-300"
                    >
                      {t("studioSetup.terms.addTagNames", { tag: tagLabel(tag, tagTerms[tag].names) })}
                    </button>
                    {editingTag === tag && (
                      <div className="mt-2 rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
                        <TermNamesEditor kind="tag" termKey={tag} names={tagTerms[tag].names} onDone={() => setEditingTag(null)} />
                      </div>
                    )}
                  </div>
                ))}
            </div>
          </details>
          <details className="group" open={evaluation?.source_details ? true : undefined}>
            <summary className="cursor-pointer py-1 text-sm font-medium text-primary-700 dark:text-primary-300">{t("studioSetup.setup.source.title")}</summary>
            <div className="mt-3">
              <SourceDetailsFields value={sourceDetails} onChange={setSourceDetails} disabled={mutation.isPending} />
            </div>
          </details>
          {locked && (
            <p className={formStyles.hint}>
              {t("studioSetup.setup.lockedHint")}
            </p>
          )}
        </div>
      </section>

      <section
        className={formStyles.card}
        aria-labelledby="evaluation-methods-title"
      >
        <h2 id="evaluation-methods-title" className="text-lg font-semibold">
          {t("studioSetup.setup.method")}
        </h2>
        <div
          className="mt-3 grid gap-2 sm:grid-cols-3"
          role={locked ? "group" : "radiogroup"}
          aria-label={t("studioSetup.setup.methodsLabel")}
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
                      if (hasInputs && !window.confirm(t("studioSetup.setup.confirmSwitch"))) return;
                      setInputs({});
                    }
                    setMethods([method.id]);
                  }}
                />
              )}
              {locked && methods.includes(method.id) && <span className="sr-only">{t("studioSetup.setup.selected")}</span>}
              <method.icon
                className={`row-span-2 size-5 sm:mb-3 ${methods.includes(method.id) ? "text-primary-600 dark:text-primary-300" : "text-neutral-400"}`}
                aria-hidden
              />
              <span className="block text-sm font-semibold">
                {t(`studioSetup.setup.methods.${method.id}.label`)}
              </span>
              <span className="mt-1 block text-sm leading-5 text-neutral-500 dark:text-neutral-400">
                {t(`studioSetup.setup.methods.${method.id}.description`)}
              </span>
            </label>
          ))}
        </div>
        {needsModels && (
          <div className="mt-6 space-y-5 border-t border-neutral-200 pt-5 dark:border-neutral-700">
            {configured ? <>
              <Configurations cards={cards} setCards={setCards} locked={locked} models={modelCatalog.data?.models} loading={modelCatalog.isLoading} />
              {modelCatalog.isError && <p role="alert">{t("studioSetup.setup.catalogueUnavailable")}</p>}
            </> : <ModelPicker
              id="evaluation-models"
              label={t("studioSetup.setup.models")}
              value={models}
              onChange={setModels}
              models={methods.includes("ai") ? modelCatalog.data?.models.filter(supportsAiVoting) : modelCatalog.data?.models}
              loading={modelCatalog.isLoading}
              error={modelCatalog.error}
              disabled={locked}
              hint={t("studioSetup.setup.modelsHint")}
            />}
            <fieldset>
              <legend className={formStyles.label}>
                {t("studioSetup.setup.instructions")}
              </legend>
              {!configured && <div
                className="mb-4 flex flex-wrap gap-2"
                role="group"
                aria-label={t("studioSetup.setup.instructionsSource")}
              >
                {(
                  [
                    ["prompt", t("studioSetup.setup.writeInstructions")],
                    ["skill", t("studioSetup.setup.importSkill")],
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
                  label={t("studioSetup.setup.prompt")}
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
                    placeholder={t("studioSetup.setup.promptPlaceholder")}
                  />
                </DictationField>
              ) : (
                <Field
                  label={t("studioSetup.setup.skillFolder")}
                  htmlFor="evaluation-skill"
                  hint={t("studioSetup.setup.skillFolderHint")}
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
              label={t("studioSetup.judging.models")}
              value={judges}
              onChange={setJudges}
              models={modelCatalog.data?.models.filter(
                (model) => supportsAiVoting(model) && !models.includes(model.id),
              )}
              loading={modelCatalog.isLoading}
              error={modelCatalog.error}
              max={3}
              disabled={locked}
              hint={t("studioSetup.setup.judgesHint")}
            />
            <Field label={t("studioSetup.judging.criteria")} htmlFor="evaluation-rubric">
              <textarea
                id="evaluation-rubric"
                value={rubric}
                disabled={locked}
                onChange={(event) => setRubric(event.target.value)}
                maxLength={8000}
                rows={5}
                className={formStyles.input}
                placeholder={t("studioSetup.setup.criteriaPlaceholder")}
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
                {t("studioSetup.setup.scriptHint")}
              </p>
            )}
          </div>
        )}
      </section>

      {(!evaluation || (!locked && !script && evaluation.question_preview)) && <section className={formStyles.card + " space-y-5"}>
        {!evaluation && (isSegmentation(task) && !script
          ? <PassageInputs reference={methods.includes("ai") && referenceMode === "reference"}
              value={inputs} change={next => { setLocalError(null); setInputs(next); }} />
          : <CreationInputs key={script ? "script" : "voting"} kind={kind} script={script}
              reference={methods.includes("ai") && referenceMode === "reference"}
              value={inputs} change={next => { setLocalError(null); setInputs(next); }} />)}
        {!script && <PlanEstimate draft={draft} preview={evaluation?.question_preview ?? inputs.preview} kind={kind}
          models={modelCatalog.data?.models ?? []} count={evaluation?.question_preview?.count ?? inputs.preview?.count ?? 0} />}
      </section>}

      <section
        className={formStyles.card}
        aria-labelledby="evaluation-access-title"
      >
        <h2 id="evaluation-access-title" className="text-lg font-semibold">
          {methods.includes("human") ? t("studioSetup.setup.access.whoVotes") : t("studioSetup.setup.access.whoContributes")}
        </h2>
        <div className="mt-5 max-w-xl">
          <Field
            label={methods.includes("human") ? t("studioSetup.setup.access.voting") : t("studioSetup.setup.access.participation")}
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
              <option value="public">{methods.includes("human") ? t("studioSetup.setup.access.openVoting") : t("studioSetup.setup.access.openParticipation")}</option>
              <option value="team">{t("studioSetup.setup.access.team")}</option>
            </select>
          </Field>
        </div>
        <p className="mt-4 text-sm leading-6 text-neutral-700 dark:text-neutral-300">
          {t("studioSetup.setup.access.public")}
        </p>
        {participantAccess === "team" && (
          <p className={formStyles.hint}>{t("studioSetup.setup.access.teamHint")}</p>
        )}
        {methods.includes("ai") && <p className={formStyles.hint}>{t("studioSetup.setup.access.aiHint")}</p>}
      </section>
      <FormFeedback
        error={localError || mutation.error}
        success={mutation.isSuccess ? t("studioSetup.setup.saved") : undefined}
      />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap gap-2">
          <SubmitButton pending={mutation.isPending}>
            <Save className="size-4" aria-hidden />
            {evaluation ? t("studioSetup.setup.saveChanges") : t("studioSetup.setup.saveDraft")}
          </SubmitButton>
          {onCancel && (!evaluation || draftKey !== savedDraftKey) && (
            <button
              type="button"
              className={formStyles.secondary}
              disabled={mutation.isPending}
              onClick={() => {
                if ((draftKey === savedDraftKey && !hasInputs) || window.confirm(t("studioSetup.setup.confirmDiscard"))) {
                  onCancel();
                }
              }}
            >
              {t("common.cancel")}
            </button>
          )}
        </div>
        <Link to="/resources?type=guides&q=GEPA" className={formStyles.quiet}>
          <BookOpen className="size-4" aria-hidden />
          {t("studioSetup.setup.gepa")}
          <ExternalLink className="size-3.5" aria-hidden />
        </Link>
      </div>
      </fieldset>
    </form>
  );
}
