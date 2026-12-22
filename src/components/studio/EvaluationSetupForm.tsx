import CreationInputs, { type InitialInputs } from "./CreationInputs";
import PassageInputs from "./PassageInputs";
import PlanEstimate from "./PlanEstimate";
import { caseCount, isBuiltInTask, isSegmentation, languageChoices, methodLabel, taskChoices, taskLabel } from "../platform/platformUtils";
import { filledNames, knownNames, matchTerms, tagLabel, termName, type TermCandidate } from "../platform/termNames";
import { TermNamesEditor, TermNamesFields } from "./TermNamesFields";
import { platformApi } from "../../api/platform";
import { findUiLanguage, UI_LANGUAGE_CODES } from "../../i18n/languages";
import { supportsAiVoting } from "../../utils/openRouterModels";
import { baseline, participantName } from "./baseline";
import Configurations from "./Configurations";
import { addModelCards, giveSkill, skillSummary } from "./skillCards";
import ModelSelection from "./ModelSelection";
import SelectedModels from "./SelectedModels";
import type { OpenRouterModel } from "../../types/arenaModel";
import { skillProblem, SCRIPTS } from "./skillScripts";
import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, BookOpen, Check, Code2, Cpu, ExternalLink, LoaderCircle, Pencil, Save, Users } from "lucide-react";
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
import ModelAssistant, { type AssistantChoice } from "./ModelAssistant";
import ModelPicker from "./ModelPicker";
import ReferenceModePicker from "./ReferenceModePicker";
import ReferenceStatus from "./ReferenceStatus";
import { rowsToJsonl } from "./questionRows";
import ScorerPicker from "./ScorerPicker";
import SourceDetailsFields from "./SourceDetailsFields";
import { compactSourceDetails } from "./questionSource";
import { paperPath } from "../papers/kinds";
import { defaultCriteria, defaultPrompt, paperPreview } from "../papers/testDefaults";
import type { Paper } from "../../types/papers";
import { gradedByBoth, oneGrading } from "./nextStep";
import { taskGuide } from "./taskGuide";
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
  /** The exam paper a new test is made from: its questions, kind of work and languages are used. */
  paper?: Paper;
  onSaved: (evaluation: ManagedEvaluation) => void;
  onCancel?: () => void;
  onDirtyChange?: (dirty: boolean) => void;
  onSavingChange?: (saving: boolean) => void;
}

function inputFiles(inputs: InitialInputs) {
  const files = new FormData();
  if (inputs.file) files.set("inputs_file", inputs.file);
  // Questions pasted with their reference answers go as JSONL, one object each.
  else if (inputs.rows) files.set("inputs_file", new Blob([rowsToJsonl(inputs.rows)], { type: "application/jsonl" }), "questions.jsonl");
  else files.set("inputs_file", new Blob([inputs.text ?? ""], { type: "text/plain" }), "questions.txt");
  if (inputs.category) files.set("category_id", inputs.category);
  if (inputs.references) files.set("ground_truth_file", inputs.references);
  if (inputs.media) files.set("media_archive_file", inputs.media);
  return files;
}

export default function EvaluationSetupForm({
  evaluation,
  preset,
  paper,
  onSaved,
  onCancel,
  onDirtyChange,
  onSavingChange,
}: SetupProps) {
  const { currentUser } = useAuth();
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const options = usePlatformOptions();
  // "name" and "rubric" come from an exam paper on the Exam papers for AI page.
  const [name, setName] = useState(evaluation?.name || preset?.get("name")?.slice(0, 180) || paper?.name || "");
  const [description, setDescription] = useState(evaluation?.description || "");
  const [sourceDetails, setSourceDetails] = useState<SourceDetails>(evaluation?.source_details ?? {});
  const [selectedTask, setSelectedTask] = useState(
    evaluation?.task || paper?.task || preset?.get("task") || "",
  );
  // A new task's names, by UI language; null while choosing an existing task.
  const [customTask, setCustomTask] = useState<TermNames | null>(
    !evaluation && !paper && preset?.get("new_task") === "1" ? {} : null,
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
    evaluation?.input_language || paper?.input_language || preset?.get("input_language") || "bo",
  );
  const [outputLanguage, setOutputLanguage] = useState(
    evaluation?.output_language || paper?.output_language ||
      preset?.get("output_language") ||
      (["question_answer", "transcription"].includes(taskGuide(task).key) || !taskGuide(task).outputLanguage ? "same" : "en"),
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
  const guide = taskGuide(task);
  // A new evaluation starts on the method that suits its task, until the
  // person picks one; a method the task cannot use yet is never kept.
  const presetMethod = (["human", "ai", "script"] as const).find((id) => id === preset?.get("method"));
  const [methodChosen, setMethodChosen] = useState(Boolean(presetMethod && !guide.unavailable.includes(presetMethod)));
  const [methods, setMethods] = useState<EvaluationMethod[]>(
    evaluation ? (evaluation.status === "draft" && !oneGrading(evaluation.methods) ? [] : evaluation.methods) : [
      paper ? "human" : presetMethod && !guide.unavailable.includes(presetMethod) ? presetMethod : guide.recommended,
    ],
  );
  // "access" and "reference_mode" come from Get help with an evaluation.
  const presetAccess = preset?.get("access") === "team" ? "team" : preset?.get("access") === "public" ? "public" : undefined;
  const [participantAccess, setParticipantAccess] = useState(
    evaluation?.participant_access || presetAccess || (paper ? "team" : "public"),
  );
  const [source, setSource] = useState<"prompt" | "skill">(
    evaluation?.skill_url || (!paper && preset?.get("source") === "skill")
      ? "skill"
      : "prompt",
  );
  const [prompt, setPrompt] = useState(evaluation?.prompt || (!evaluation && paper ? defaultPrompt(paper) : ""));
  const [skillUrl, setSkillUrl] = useState(evaluation?.skill_url || "");
  const [legacyModels, setModels] = useState(evaluation?.model_ids || []);
  const [judges, setJudges] = useState(evaluation?.judge_model_ids || []);
  const [rubric, setRubric] = useState(evaluation?.rubric || preset?.get("rubric")?.slice(0, 8000) || (!evaluation && paper ? defaultCriteria(paper) : ""));
  const [referenceMode, setReferenceMode] = useState<ReferenceMode>(
    evaluation?.reference_mode || (preset?.get("reference_mode") === "reference" ? "reference" : "blind"),
  );
  const [scorer, setScorer] = useState(evaluation?.scorer ?? (paper?.grading.gemba ? { name: "gemba_da", params: {} } : null));
  const [localError, setLocalError] = useState<string | null>(null);
  const [inputs, setInputs] = useState<InitialInputs>({});
  // A new evaluation is made in five short steps, one question each; its
  // Settings tab shows the same sections as one form. Every step stays
  // mounted, so nothing typed is lost moving between them.
  const guided = !evaluation;
  // An exam paper already says what is tested (1) and holds the questions (4).
  // A program (not GEMBA) has no settings to choose for a paper, so there is no step 3.
  const shownSteps = guided && paper ? (methods.includes("script") && !paper.grading.gemba ? [2, 5] : [2, 3, 5]) : [1, 2, 3, 4, 5];
  const [step, setStep] = useState(shownSteps[0]);
  const [reached, setReached] = useState(shownSteps[0]);
  const position = shownSteps.indexOf(step);
  const lastStep = shownSteps[shownSteps.length - 1];
  const formRef = useRef<HTMLFormElement>(null);
  const hiddenUnless = (n: number) => guided && step !== n;
  const script = methods.includes("script");
  const hasInputs = Boolean(inputs.file || inputs.text?.trim() || inputs.references || inputs.media ||
    inputs.busy || inputs.error);
  const kind = caseKind(task);
  // Passages and one-line examples are read differently, so inputs added for
  // one kind of task are not carried over to the other.
  const taskChanges = (next: string) => {
    const nextGuide = taskGuide(next);
    if (!nextGuide.outputLanguage) setOutputLanguage("same");
    else if (outputLanguage === "same" && nextGuide.key !== "question_answer" && nextGuide.key !== guide.key)
      setOutputLanguage(inputLanguage === "en" ? "bo" : "en");
    let method = methods[0];
    if (!evaluation && (!methodChosen || nextGuide.unavailable.includes(method))) {
      method = nextGuide.recommended;
      if (methodChosen) setMethodChosen(false);
      if (methods[0] !== method) setMethods([method]);
    }
    const nextScript = method === "script";
    if (!hasInputs) return;
    if (nextScript !== script || (!script && isSegmentation(next) !== isSegmentation(task))) {
      setInputs({});
      setLocalError(t("studioSetup.setup.errors.inputsCleared"));
    }
  };
  const locked = Boolean(evaluation && evaluation.status !== "draft");
  // Who grades is chosen on Start a test when people and an AI judge do it together.
  const both = gradedByBoth(methods);
  const methodsLocked = locked || both;
  const needsModels = methods.includes("human") || methods.includes("ai");
  const [cards, setCards] = useState(() =>
    evaluation?.configurations ?? evaluation?.model_ids?.map(baseline) ?? [],
  );
  const configured = methods.includes("human") && !both && !evaluation?.skill_url && (!locked || !!evaluation?.configurations);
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
  // The model assistant adds its choices to what is already picked: models
  // (or, with human grading, a card each) and, for AI grading only, judges.
  const [assistantFilledSource, setAssistantFilledSource] = useState(false);
  const [suggestedIds, setSuggestedIds] = useState<ReadonlySet<string>>(new Set());
  // Step 3 adds models two ways, each in a tab; both fill the same list.
  const [addTab, setAddTab] = useState<"suggest" | "search">("suggest");
  const listCount = configured ? cards.length : models.length;
  const searchable = (modelCatalog.data?.models ?? []).filter(model =>
    configured || (!models.includes(model.id) && (!methods.includes("ai") || supportsAiVoting(model))));
  const addPicked = (picks: OpenRouterModel[]) => {
    if (configured) setCards(current => addModelCards(current, picks));
    else setModels([...models, ...picks.map(model => model.id)].slice(0, 20));
  };
  const tabKeys = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
    const next = addTab === "suggest" ? "search" : "suggest";
    setAddTab(next);
    document.getElementById(`add-tab-${next}`)?.focus();
  };
  const applySuggestion = ({ models: suggested, judges: suggestedJudges }: AssistantChoice) => {
    const chosen = [...new Set([...models, ...suggested])].slice(0, 20);
    setSuggestedIds(current => new Set([...current, ...suggested.filter(id => chosen.includes(id) && !models.includes(id))]));
    if (configured) setCards(current => [
      ...current, ...chosen.filter(id => !current.some(card => card.model_id === id)).map(id => baseline(id)),
    ]);
    else setModels(chosen);
    if (methods.includes("ai")) setJudges(suggestedJudges.filter(id => !chosen.includes(id)).slice(0, 3));
    setLocalError(null);
  };
  // Saved skills the assistant may give the models: with human grading each
  // model can have its own (the same lists as the model cards use).
  const packages = useQuery({
    queryKey: ["packages", currentUser?.id], queryFn: contributionsApi.packages,
    enabled: needsModels && configured && !locked, retry: false,
  });
  const harnesses = useQuery({
    queryKey: ["harnesses", currentUser?.id], queryFn: contributionsApi.harnesses,
    enabled: needsModels && configured && !locked, retry: false,
  });
  const usableSkills = (packages.data ?? []).filter(p => !skillProblem(p, harnesses.data?.includes(SCRIPTS) ?? false));
  const giveModelsSkill = (id: string, keepRaw: boolean) => {
    const skill = usableSkills.find(p => p.id === id);
    if (!skill) return "";
    const catalogue = new Map((modelCatalog.data?.models ?? []).map(model => [model.id, model]));
    const result = giveSkill(cards, skill, keepRaw,
      modelId => catalogue.get(modelId)?.name || modelId, modelId => catalogue.get(modelId)?.supports_tools !== false);
    setCards(result.cards);
    return skillSummary(t, skill.name, result);
  };
  const fillSource = (details: SourceDetails) => {
    setSourceDetails(current => ({ ...current, ...details }));
    setAssistantFilledSource(true);
  };
  const languages = languageChoices(options.data?.languages, [
    inputLanguage,
    outputLanguage,
  ]);
  const draft: EvaluationDraft = {
    ...(paper && { paper_id: paper.id }),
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
      // Null with a paper that a program grades: the server chooses the program.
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
  const goTo = (n: number) => {
    setStep(n);
    setReached((previous) => Math.max(previous, n));
    formRef.current?.scrollIntoView?.({ block: "start" });
  };
  // Says what is wrong and, in the steps, opens the step where it is.
  const fail = (message: string, n: number) => {
    setLocalError(message);
    if (guided) goTo(n);
  };
  /** The first field in these steps the browser finds invalid. */
  const invalidField = (steps?: number[]) =>
    Array.from(formRef.current?.querySelectorAll<HTMLElement>("[data-step]") ?? [])
      .filter((panel) => !steps || steps.includes(Number(panel.dataset.step)))
      .flatMap((panel) => Array.from(panel.querySelectorAll<HTMLInputElement>("input, select, textarea")))
      .find((field) => !field.checkValidity());
  const next = () => {
    const bad = invalidField([step]);
    if (bad) return void bad.reportValidity();
    if (step === 1 && !task) return fail(t("studioSetup.setup.errors.noTask"), 1);
    if (step === 2 && !oneGrading(methods)) return fail(t("studioSetup.setup.errors.noMethod"), 2);
    setLocalError(null);
    goTo(shownSteps[position + 1]);
  };
  // Saving from any step: a required field in a hidden step is opened
  // first, since the browser cannot point at a field it cannot show.
  const save = () => {
    const bad = invalidField();
    if (bad) {
      const n = Number(bad.closest<HTMLElement>("[data-step]")?.dataset.step);
      if (n) setStep(n);
      requestAnimationFrame(() => bad.reportValidity());
      return;
    }
    formRef.current?.requestSubmit();
  };
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (mutation.isPending) return;
    setLocalError(null);
    if (!locked && !task) return fail(t("studioSetup.setup.errors.noTask"), 1);
    if (!locked && !oneGrading(methods)) return fail(t("studioSetup.setup.errors.noMethod"), 2);
    if (!evaluation && hasInputs) {
      if (inputs.busy || inputs.error) return fail(inputs.error || t("studioSetup.setup.errors.validating"), 4);
      if (script && (!inputs.category || !scorer || !inputs.file || !inputs.references))
        return fail(t("studioSetup.setup.errors.scoringInputs"), 4);
      if (!script && referenceMode === "reference" && methods.includes("ai") &&
          inputs.preview?.references !== inputs.preview?.count)
        return fail(t("studioSetup.setup.errors.references"), 4);
    }
    if (tags.length > 30) return fail(t("studioSetup.setup.errors.tooManyTags", { max: 30 }), shownSteps.includes(1) ? 1 : lastStep);
    if (!locked && methods.includes("ai") && judges.some((judge) => models.includes(judge)))
      return fail(t("studioSetup.judging.distinctJudges"), 3);
    if (configured && !locked) {
      const identities = selected.map(c => JSON.stringify([c.model_id, c.harness, c.package_id, c.prompt?.trim() || '', c.max_tokens, c.temperature]));
      if (selected.length === 1) return fail(t("studioSetup.setup.errors.oneParticipant"), 3);
      if (new Set(identities).size !== selected.length) return fail(t("studioSetup.setup.errors.duplicateParticipants"), 3);
    }
    mutation.mutate(draft);
  };
  const STEPS = [
    t("studioSetup.steps.basics"),
    t("studioSetup.steps.judging"),
    needsModels ? t("studioSetup.steps.ais") : t("studioSetup.steps.scoring"),
    t(`studioSetup.taskGuide.${guide.key}.items`),
    methods.includes("human") ? t("studioSetup.steps.voting") : t("studioSetup.steps.access"),
  ];
  // A tick marks a step that is filled in, not merely one passed.
  const complete: Record<number, boolean> = {
    1: Boolean(name.trim() && task),
    2: oneGrading(methods),
  };
  const languageName = (code: string) =>
    code === "same" ? t("studioSetup.setup.sameAsInput") : languages.find((item) => item.code === code)?.label ?? code;
  const participants = configured ? selected.length : models.length;
  const questionCount = paper?.question_count ?? inputs.preview?.count ?? 0;
  // How a program scores the answers of this paper, and why it cannot.
  const paperScoring = paper?.grading.gemba ? "gemba" : paper?.grading.program ? "program" : null;
  const noScoring = !paper || !(paper.kind === "translations" || ["text_correction", "segmentation"].includes(paper.task))
    ? t("studioSetup.taskGuide.unavailable.noScorer")
    : !paper.can_manage ? t("papers.onlyMaker")
    : paper.has_key ? t("studioSetup.taskGuide.unavailable.noScorer") : t("papers.start.keyHint");
  const review: { step: number; text: string; done: boolean }[] = [
    {
      step: 1,
      text: `${name.trim() || t("studioSetup.steps.review.noName")} · ${task ? taskLabel(task, customTask ?? undefined) : "—"} · ${languageName(inputLanguage)} → ${languageName(outputLanguage)}`,
      done: complete[1],
    },
    {
      step: shownSteps.includes(3) ? 3 : 2,
      text: oneGrading(methods)
        ? `${methods.map(methodLabel).join(" · ")} · ${needsModels
          ? t("studioSetup.steps.review.participants", { count: participants })
          : paperScoring ? t(`papers.start.${paperScoring}`) : scorer ? scorer.name : t("studioSetup.steps.review.noScorer")}`
        : t("studioSetup.setup.errors.noMethod"),
      done: oneGrading(methods) && (needsModels ? participants >= 2 : Boolean(scorer || paperScoring)),
    },
    {
      step: 4,
      text: questionCount ? caseCount(task, questionCount) : t("studioSetup.steps.review.noQuestions", { context: kind.replace(/s$/, "") }),
      done: questionCount > 0,
    },
  ];

  const heading = (id: string, title: string, hint?: string) => (
    <div className="mb-5">
      <h2 id={id} className="text-lg font-semibold">{title}</h2>
      {hint && <p className={`${formStyles.hint} mt-1`}>{hint}</p>}
    </div>
  );
  const nameField = (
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
  );
  const sourceSection = (
    <section className={formStyles.card} aria-labelledby="evaluation-source-title">
      {heading("evaluation-source-title", t(`studioSetup.taskGuide.${guide.key}.sourceTitle`), t("studioSetup.setup.source.hint"))}
      {assistantFilledSource && <p role="note" className={`${formStyles.hint} mb-3`}>{t("studioSetup.assistant.filledNote")}</p>}
      <SourceDetailsFields key={guide.source} variant={guide.source} value={sourceDetails} onChange={setSourceDetails} disabled={mutation.isPending} />
    </section>
  );

  return (
    <form ref={formRef} id="evaluation-setup-form" onSubmit={submit} className="scroll-mt-20 space-y-6 lg:scroll-mt-6">
      {guided && (
        <nav aria-label={t("studioSetup.steps.label")}>
          {/* Phones: one line and a bar, so the step itself starts on screen. */}
          <div className="sm:hidden">
            <p className="text-sm">
              <span className="text-neutral-500 dark:text-neutral-400">{t("studioSetup.steps.stepOf", { step: position + 1, count: shownSteps.length })} · </span>
              <span className="font-semibold">{STEPS[step - 1]}</span>
            </p>
            <div aria-hidden className="mt-2 flex gap-1">
              {shownSteps.map((n, index) => (
                <span key={n} className={`h-1.5 flex-1 rounded-full ${index <= position ? "bg-primary-600 dark:bg-primary-400" : "bg-neutral-200 dark:bg-neutral-700"}`} />
              ))}
            </div>
          </div>
          <ol className="hidden flex-wrap gap-2 sm:flex">
            {shownSteps.map((n, index) => {
              const label = STEPS[n - 1];
              return (
                <li key={n} className="shrink-0">
                  <button
                    type="button"
                    aria-current={step === n ? "step" : undefined}
                    onClick={() => goTo(n)}
                    className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-500 ${step === n
                      ? "border-primary-600 bg-primary-600 font-medium text-white dark:border-primary-400 dark:bg-primary-400 dark:text-neutral-950"
                      : "border-neutral-300 bg-white text-neutral-700 hover:border-primary-400 dark:border-neutral-600 dark:bg-neutral-900 dark:text-neutral-200"}`}
                  >
                    <span aria-hidden className={`inline-flex size-5 items-center justify-center rounded-full text-xs ${step === n ? "bg-white/20" : "bg-neutral-100 dark:bg-neutral-800"}`}>
                      {step !== n && n <= reached && complete[n] ? <Check className="size-3.5" /> : index + 1}
                    </span>
                    <span className="sr-only">{t("studioSetup.steps.stepOf", { step: index + 1, count: shownSteps.length })}: </span>
                    {label}
                  </button>
                </li>
              );
            })}
          </ol>
        </nav>
      )}
      <fieldset disabled={mutation.isPending} className="min-w-0 space-y-6">
      {(!guided || !paper) && <div data-step="1" hidden={hiddenUnless(1)}>
      <section
        className={formStyles.card}
        aria-labelledby="evaluation-details-title"
      >
        {heading("evaluation-details-title",
          guided ? t("studioSetup.steps.basicsTitle") : t("studioSetup.setup.details"),
          guided ? t("studioSetup.steps.basicsHint") : undefined)}
        <div className="space-y-4">
          <div className={guided ? "grid gap-4" : "grid items-start gap-3 sm:grid-cols-2"}>
            {nameField}
            {/* In the steps the task comes first: the rest of the form follows it. */}
            <div className={guided ? "order-first min-w-0" : "min-w-0"}>
              <div className="mb-1.5 flex items-center justify-between gap-2">
                {customTask === null
                  ? <label className="text-sm font-medium" htmlFor="evaluation-task">{t("studioSetup.setup.task")}</label>
                  : <span className="text-sm font-medium" id="evaluation-task-heading">{t("studioSetup.setup.task")}</span>}
                {!locked && !paper && (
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
                  disabled={locked || Boolean(paper)}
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
              {guided && customTask === null && existingTask && (
                <p className={`${formStyles.hint} mt-1.5`}>{t(`studioSetup.taskGuide.${guide.key}.description`)}</p>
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
            <Field label={t(`studioSetup.taskGuide.${guide.key}.inputLanguage`)} htmlFor="evaluation-input-language">
              <select
                id="evaluation-input-language"
                value={inputLanguage}
                disabled={locked || Boolean(paper)}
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
            {(!guided || guide.outputLanguage) && <Field label={t(`studioSetup.taskGuide.${guide.key}.outputLanguage`)} htmlFor="evaluation-output-language">
              <select
                id="evaluation-output-language"
                value={outputLanguage}
                disabled={locked || Boolean(paper)}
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
            </Field>}
          </div>
          {options.isError && !options.data && (
            <p role="alert" className="text-sm text-red-600 dark:text-red-400">
              {t("studioSetup.setup.languagesFailed")}
            </p>
          )}
          {/* Shown openly: a folded line was easy to miss. */}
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
          {locked && (
            <p className={formStyles.hint}>
              {t("studioSetup.setup.lockedHint")}
            </p>
          )}
        </div>
      </section>
      </div>}
      {!guided && sourceSection}

      <div data-step="2" hidden={hiddenUnless(2)}>
      <section
        className={formStyles.card}
        aria-labelledby="evaluation-methods-title"
      >
        {heading("evaluation-methods-title",
          guided ? t("studioSetup.steps.judgingTitle") : t("studioSetup.setup.method"),
          guided ? t("studioSetup.steps.judgingHint") : undefined)}
        <div
          className="mt-4 grid gap-2 sm:grid-cols-3"
          role={methodsLocked ? "group" : "radiogroup"}
          aria-label={t("studioSetup.setup.methodsLabel")}
        >
          {METHODS.filter(({ id }) => !paper || (id !== "script" && paper.grading[id])).map((method) => {
            // In the steps, a method this task cannot use yet stays in view, greyed, with the reason.
            const unavailable = guided && (paper && method.id === "script" ? !paperScoring : guide.unavailable.includes(method.id));
            return (
            <label
              key={method.id}
              className={`relative grid grid-cols-[auto_1fr] items-center gap-x-3 rounded-xl border p-3 text-left sm:block sm:p-4 transition-colors focus-within:ring-2 focus-within:ring-primary-500 focus-within:ring-offset-2 ${methodsLocked || unavailable ? "" : "cursor-pointer"} ${unavailable ? "opacity-60 " : ""}${methods.includes(method.id) ? "border-primary-600 bg-primary-50 ring-1 ring-inset ring-primary-600 dark:border-primary-400 dark:bg-primary-950/60 dark:ring-primary-400" : "border-neutral-200 dark:border-neutral-700 " + (methodsLocked ? "" : "hover:border-primary-300")}`}
            >
              {!methodsLocked && (
                <input
                  className="sr-only"
                  type="radio"
                  name="evaluation-method"
                  value={method.id}
                  checked={methods.includes(method.id)}
                  disabled={unavailable}
                  aria-describedby={unavailable ? `method-${method.id}-why` : undefined}
                  onChange={() => {
                    setLocalError(null);
                    setMethodChosen(true);
                    if (script !== (method.id === "script")) {
                      if (hasInputs && !window.confirm(t("studioSetup.setup.confirmSwitch"))) return;
                      setInputs({});
                    }
                    setMethods([method.id]);
                  }}
                />
              )}
              {methodsLocked && methods.includes(method.id) && <span className="sr-only">{t("studioSetup.setup.selected")}</span>}
              <method.icon
                className={`row-span-2 size-5 sm:mb-3 ${methods.includes(method.id) ? "text-primary-600 dark:text-primary-300" : "text-neutral-400"}`}
                aria-hidden
              />
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-semibold">
                {t(`studioSetup.setup.methods.${method.id}.label`)}
                {guided && !unavailable && guide.recommended === method.id && (
                  <span className="rounded-full bg-primary-100 px-2 py-0.5 text-xs font-medium text-primary-800 dark:bg-primary-900 dark:text-primary-100">
                    {t("studioSetup.taskGuide.recommended")}
                  </span>
                )}
                {unavailable && (
                  <span className="rounded-full bg-neutral-100 px-2 py-0.5 text-xs font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                    {t("studioSetup.taskGuide.notAvailable")}
                  </span>
                )}
              </span>
              <span id={`method-${method.id}-why`} className="mt-1 block text-sm leading-5 text-neutral-500 dark:text-neutral-400">
                {unavailable
                  ? method.id === "script" ? noScoring : t("studioSetup.taskGuide.unavailable.media")
                  : t(`studioSetup.setup.methods.${method.id}.description`)}
              </span>
            </label>
            );
          })}
        </div>
        {script && paperScoring && (
          <div className="mt-4 space-y-2 text-sm leading-6">
            <p><b className="font-semibold">{t(`papers.start.${paperScoring}`)}.</b> {t(`papers.start.${paperScoring}Text`)}</p>
            {paperScoring === "gemba" && (
              <p className="rounded-lg bg-saffron-50 px-3 py-2 text-saffron-900 dark:bg-saffron-900/30 dark:text-saffron-100">{t("papers.start.gembaCost")}</p>
            )}
          </div>
        )}
      </section>
      </div>

      {(needsModels || (script && shownSteps.includes(3))) && <div data-step="3" hidden={hiddenUnless(3)}>
      <section className={formStyles.card} aria-labelledby="evaluation-participants-title">
        {heading("evaluation-participants-title", needsModels ? t("studioSetup.steps.aisTitle") : t("studioSetup.steps.scoringTitle"))}
        {needsModels && (
          <div className="@container space-y-6">
            {!locked && <p className="text-sm text-neutral-600 dark:text-neutral-300">{t("studioSetup.setup.add.intro")}</p>}
            <div className={locked ? "" : "grid gap-6 @3xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] @3xl:items-start"}>
              {!locked && <div className="min-w-0 space-y-3">
                <PartHeading n={1}>{t("studioSetup.setup.add.title")}</PartHeading>
                <div role="tablist" aria-label={t("studioSetup.setup.add.how")}
                  className="grid grid-cols-2 gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-neutral-800">
                  {(["suggest", "search"] as const).map(tab => (
                    <button key={tab} id={`add-tab-${tab}`} type="button" role="tab" aria-controls={`add-panel-${tab}`}
                      aria-selected={addTab === tab} tabIndex={addTab === tab ? 0 : -1}
                      onClick={() => setAddTab(tab)} onKeyDown={tabKeys}
                      className={`min-h-14 rounded-lg px-3 py-2 text-left ${addTab === tab
                        ? "bg-white shadow-sm ring-1 ring-primary-200 dark:bg-neutral-900 dark:ring-primary-500/40"
                        : "text-neutral-700 hover:bg-white/60 dark:text-neutral-300 dark:hover:bg-neutral-900/50"}`}>
                      <span className="block text-sm font-semibold">{t(`studioSetup.setup.add.${tab}`)}</span>
                      <span className="block text-xs text-neutral-600 dark:text-neutral-400">{t(`studioSetup.setup.add.${tab}Hint`)}</span>
                    </button>
                  ))}
                </div>
                {/* Both stay mounted, so switching tabs keeps the conversation. */}
                <div role="tabpanel" id="add-panel-suggest" aria-labelledby="add-tab-suggest" hidden={addTab !== "suggest"}>
                  <ModelAssistant
                    context={{
                      task: task.trim(), input_language: inputLanguage.trim(), output_language: draft.output_language,
                      methods, needs_tools: false, source_details: compactSourceDetails(sourceDetails),
                    }}
                    onApply={applySuggestion}
                    onSourceDetails={fillSource}
                    sourceQuestion={t(`studioSetup.taskGuide.${guide.key}.sourceTitle`)}
                    sourceVariant={guide.source}
                    skills={configured ? usableSkills.map(p => ({ id: p.id, name: p.name })) : undefined}
                    onSkill={giveModelsSkill}
                    onSharedSkill={() => setSource("skill")}
                  />
                </div>
                <div role="tabpanel" id="add-panel-search" aria-labelledby="add-tab-search" hidden={addTab !== "search"}
                  className="space-y-2 rounded-xl border border-neutral-200 p-4 dark:border-neutral-700">
                  <label htmlFor="add-model" className={formStyles.label}>{t("studioSetup.setup.add.searchLabel")}</label>
                  {modelCatalog.isLoading ? <p role="status" className={formStyles.hint}>{t("studio.configurations.loading")}</p>
                    : modelCatalog.isError ? <p role="alert">{t("studioSetup.setup.catalogueUnavailable")}</p>
                    : listCount >= 20 ? <p className={formStyles.hint}>{t("studioSetup.models.max", { count: 20 })}</p>
                    : <ModelSelection id="add-model" models={searchable} selected={models} limit={20} add={addPicked}
                      placeholder={t("studioSetup.setup.add.searchPlaceholder")} />}
                  <p className={formStyles.hint}>
                    {t(configured ? "studioSetup.setup.add.searchTipSkills" : "studioSetup.setup.add.searchTip")}
                  </p>
                </div>
              </div>}
              <div className="min-w-0 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <PartHeading n={locked ? undefined : 2}>{t("studioSetup.setup.list.title")}</PartHeading>
                  <span className="text-sm tabular-nums text-neutral-600 dark:text-neutral-300">
                    {t("studioSetup.setup.list.count", { count: listCount })}
                  </span>
                </div>
                <div className="space-y-3 rounded-xl border-2 border-primary-100 p-3 dark:border-primary-500/20">
                  {!locked && <p className={formStyles.hint}>{t("studioSetup.setup.list.hint")}</p>}
                  {listCount === 0 && (
                    <p className="rounded-lg border border-dashed border-neutral-300 px-4 py-6 text-center text-sm text-neutral-600 dark:border-neutral-600 dark:text-neutral-300">
                      {t("studioSetup.setup.list.empty")}
                    </p>
                  )}
                  {configured
                    ? <Configurations cards={cards} setCards={setCards} locked={locked} models={modelCatalog.data?.models} suggested={suggestedIds} />
                    : <SelectedModels value={models} onChange={setModels} models={modelCatalog.data?.models} locked={locked} suggested={suggestedIds} />}
                  {!configured && !locked && methods.includes("ai") && (
                    <p className={formStyles.hint}>{t("studioSetup.setup.sharedSkillNote")}</p>
                  )}
                </div>
              </div>
            </div>
            <fieldset className="space-y-3 border-t border-neutral-200 pt-5 dark:border-neutral-700">
              <legend className="contents">
                <PartHeading n={locked ? undefined : 3}>{t("studioSetup.setup.instructions")}</PartHeading>
              </legend>
              <p className={formStyles.hint}>
                {t(configured ? "studioSetup.setup.instructionsHintSkills" : "studioSetup.setup.instructionsHint")}
              </p>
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
                    placeholder={t(`studioSetup.taskGuide.${guide.key}.prompt`)}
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
            <PartHeading n={locked ? undefined : 4}>{t("studioSetup.setup.graders")}</PartHeading>
            {(!paper || paper.grading.key_for_judge) && <ReferenceModePicker
              value={referenceMode}
              onChange={setReferenceMode}
              disabled={locked}
            />}
            {guided && !paper && !script && referenceMode === "reference" && (
              <ReferenceStatus kind={kind} preview={inputs.preview} busy={inputs.busy} onGo={() => goTo(4)} />
            )}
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
          <div className="space-y-3">
            <ScorerPicker
              value={scorer}
              onChange={setScorer}
              disabled={locked || Boolean(evaluation?.benchmark_id)}
              only={!evaluation && paper ? "gemba_da" : undefined}
              hidden={!evaluation && paper ? ["source_language", "target_language"] : undefined}
            />
            {evaluation && !evaluation.benchmark_id && (
              <p className={formStyles.hint}>
                {t("studioSetup.setup.scriptHint")}
              </p>
            )}
          </div>
        )}
        {guided && needsModels && (
          <Link to="/what-works?type=guides&q=GEPA" className={`${formStyles.quiet} -ml-3 mt-4`}>
            <BookOpen className="size-4" aria-hidden />
            {t("studioSetup.setup.gepa")}
            <ExternalLink className="size-3.5" aria-hidden />
          </Link>
        )}
      </section>
      </div>}

      {(!guided || !paper) && <div data-step="4" hidden={hiddenUnless(4)} className="space-y-6">
      {paper && <section className={formStyles.card} aria-labelledby="evaluation-paper-title">
        {heading("evaluation-paper-title", t(`studioSetup.taskGuide.${guide.key}.items`))}
        <p className="text-sm leading-6">
          <Link to={paperPath(paper.id)} className="font-medium text-primary-700 hover:underline dark:text-primary-300">{t("papers.answers.fromPaper", { name: paper.name })}</Link>
          {` · ${t("papers.questions", { count: paper.question_count })} · ${t("papers.page.version", { version: paper.version })}`}
        </p>
      </section>}
      {!paper && (!evaluation || (!locked && !script && evaluation.question_preview)) && <section className={formStyles.card + " space-y-5"}
        aria-labelledby={guided ? "evaluation-inputs-title" : undefined}>
        {guided && <div className="-mb-2">{heading("evaluation-inputs-title", t(`studioSetup.taskGuide.${guide.key}.items`),
          script ? t(`studioSetup.taskGuide.${guide.key}.scoreHint`)
            : methods.includes("ai") && referenceMode === "reference" && !isSegmentation(task)
            ? t("studioSetup.referenceAnswers.stepHint", { context: kind })
            : t(`studioSetup.taskGuide.${guide.key}.uploadHint`))}</div>}
        {!evaluation && (isSegmentation(task) && !script
          ? <PassageInputs titled={!guided} reference={methods.includes("ai") && referenceMode === "reference"}
              value={inputs} change={next => { setLocalError(null); setInputs(next); }} />
          : <CreationInputs titled={!guided} key={script ? "script" : "voting"} kind={kind} script={script}
              reference={methods.includes("ai") && referenceMode === "reference"}
              value={inputs} change={next => { setLocalError(null); setInputs(next); }} />)}
        {!guided && !script && <PlanEstimate draft={draft} preview={evaluation?.question_preview ?? inputs.preview} kind={kind}
          models={modelCatalog.data?.models ?? []} count={evaluation?.question_preview?.count ?? inputs.preview?.count ?? 0} />}
      </section>}

      {guided && sourceSection}
      </div>}

      <div data-step="5" hidden={hiddenUnless(5)} className="space-y-6">
      {guided && paper && <section className={formStyles.card}>{nameField}</section>}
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
        {paper?.access === "private" && participantAccess === "public" && (
          <p className="mt-3 rounded-lg bg-saffron-50 px-3 py-2 text-sm leading-6 text-saffron-900 dark:bg-saffron-900/30 dark:text-saffron-100">
            <b>{t("papers.start.privatePaper")} </b>{t(script ? "papers.start.everyoneSend" : "papers.start.everyoneText")}
          </p>
        )}
        {participantAccess === "team" && (
          <p className={formStyles.hint}>{t("studioSetup.setup.access.teamHint")}</p>
        )}
        {methods.includes("ai") && <p className={formStyles.hint}>{t("studioSetup.setup.access.aiHint")}</p>}
      </section>
      {guided && (
        <section className={formStyles.card} aria-labelledby="evaluation-review-title">
          {heading("evaluation-review-title", t("studioSetup.steps.review.title"), t("studioSetup.steps.review.hint"))}
          <ul className="space-y-2">
            {review.map((item) => (
              <li key={item.step} className="flex items-start gap-3 text-sm">
                {item.done
                  ? <Check className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden />
                  : <span aria-hidden className="mt-1 size-3.5 shrink-0 rounded-full border-2 border-neutral-300 dark:border-neutral-600" />}
                <span className="min-w-0 flex-1 break-words">{item.text}</span>
                {shownSteps.includes(item.step) && <button type="button" className="shrink-0 text-sm font-medium text-primary-700 hover:underline dark:text-primary-300"
                  onClick={() => goTo(item.step)} aria-label={t("studioSetup.steps.review.edit", { step: STEPS[item.step - 1] })}>
                  <Pencil className="mr-1 inline size-3.5" aria-hidden />
                  {t("studioSetup.steps.review.change")}
                </button>}
              </li>
            ))}
          </ul>
          {!script && <div className="mt-5"><PlanEstimate draft={draft} preview={paper ? paperPreview(paper) : inputs.preview} kind={kind}
            models={modelCatalog.data?.models ?? []} count={questionCount} /></div>}
        </section>
      )}
      </div>
      <FormFeedback
        error={localError || mutation.error}
        success={mutation.isSuccess ? t("studioSetup.setup.saved") : undefined}
      />
      {guided ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            {position > 0 && (
              <button type="button" className={formStyles.secondary} onClick={() => goTo(shownSteps[position - 1])}>
                <ArrowLeft className="size-4" aria-hidden />
                {t("studioSetup.steps.back")}
              </button>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {onCancel && (
              <button
                type="button"
                className={formStyles.quiet}
                onClick={() => {
                  if ((draftKey === savedDraftKey && !hasInputs) || window.confirm(t("studioSetup.setup.confirmDiscard"))) onCancel();
                }}
              >
                {t("common.cancel")}
              </button>
            )}
            <button type="button" onClick={save} disabled={mutation.isPending}
              className={step === lastStep ? formStyles.primary : formStyles.secondary}>
              {mutation.isPending ? <LoaderCircle className="size-4 animate-spin" aria-hidden /> : <Save className="size-4" aria-hidden />}
              {t("studioSetup.setup.saveDraft")}
            </button>
            {step !== lastStep && (
              <button type="button" className={formStyles.primary} onClick={next}>
                {t("studioSetup.steps.next")}
                <ArrowRight className="size-4" aria-hidden />
              </button>
            )}
          </div>
        </div>
      ) : (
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
          <Link to="/what-works?type=guides&q=GEPA" className={formStyles.quiet}>
            <BookOpen className="size-4" aria-hidden />
            {t("studioSetup.setup.gepa")}
            <ExternalLink className="size-3.5" aria-hidden />
          </Link>
        </div>
      )}
      </fieldset>
    </form>
  );
}

// A numbered part of step 3: 1 add, 2 your list, 3 instructions, 4 graders.
function PartHeading({ n, children }: { n?: number; children: ReactNode }) {
  return (
    <h3 className="flex items-center gap-2.5 text-base font-semibold">
      {n !== undefined && (
        <span className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary-600 text-sm text-white dark:bg-primary-400 dark:text-neutral-950">
          {n}
        </span>
      )}
      {children}
    </h3>
  );
}
