// Create a paper at /tests/new (design: docs/designs/2026-12-22-papers-and-tests.md, 2):
// one page, no steps, and nothing about AIs, grading or cost.
import { useId, useState, type FormEvent } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Trans, useTranslation } from "react-i18next";
import { ArrowLeft, Bot } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { papersApi } from "../api/papers";
import { platformApi } from "../api/platform";
import { useAuth } from "../auth/use-auth-hook";
import { SmartLink } from "../components/about/AboutUI";
import { ChoiceCards } from "../components/papers/ChoiceCards";
import { OTHER_TASKS, PAPER_KINDS, isPaperKind, paperPath } from "../components/papers/kinds";
import { QuestionInputs, noQuestions, questionsFile, useQuestionsProblem, type QuestionsValue } from "../components/papers/QuestionInputs";
import { SharingFields, sharingFields, sharingOf } from "../components/papers/SharingFields";
import { PageHeading, PlatformPage } from "../components/platform/PlatformUI";
import { languageChoices, taskChoices, taskLabel } from "../components/platform/platformUtils";
import { FormFeedback, SignInNotice, SubmitButton } from "../components/studio/FormUI";
import { formStyles as s, safeExternalUrl } from "../components/studio/formUtils";
import { TEST_SETS } from "../data/testSets";
import { usePlatformOptions } from "../hooks/usePlatform";
import type { PaperKind } from "../types/papers";

const NEW_TASK = "new";

function PaperForm() {
  const { t, i18n } = useTranslation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const options = usePlatformOptions();
  const id = useId();
  const presetKind = params.get("kind");
  const [kind, setKind] = useState<PaperKind>(isPaperKind(presetKind) ? presetKind : "written");
  const [otherTask, setOtherTask] = useState(params.get("task") || OTHER_TASKS[0]);
  const [taskName, setTaskName] = useState("");
  const [questions, setQuestions] = useState<QuestionsValue>(noQuestions);
  const [name, setName] = useState(params.get("name")?.slice(0, 180) ?? "");
  const [input, setInput] = useState(params.get("input_language") || "bo");
  const [output, setOutput] = useState(params.get("output_language") || "en");
  const [sharing, setSharing] = useState(sharingOf);
  const [tried, setTried] = useState(false);

  const task = kind === "other" ? otherTask : PAPER_KINDS.find((entry) => entry.id === kind)?.task ?? "";
  // The tasks of the other kinds have a card of their own.
  const tasks = [...new Set([...OTHER_TASKS, ...taskChoices(options.data?.tasks).map((item) => item.id), ...(otherTask === NEW_TASK ? [] : [otherTask])])]
    .filter((item) => !PAPER_KINDS.some((entry) => entry.task === item));
  const languages = languageChoices(options.data?.languages, [input, output]);
  const problem = useQuestionsProblem(questions, kind, task);
  const missingName = kind === "other" && otherTask === NEW_TASK && !taskName.trim();
  const refusal = tried ? (missingName ? t("papers.create.problems.taskName") : problem) : null;

  // A set whose files are on another site: the link the visitor came with.
  const from = params.get("from");
  const source = from ? safeExternalUrl(TEST_SETS.find((set) => set.name === from)?.url) : undefined;

  const save = useMutation({
    mutationFn: async () => {
      const chosen = kind !== "other" ? undefined : otherTask === NEW_TASK
        ? (await platformApi.createTerm("task", { [i18n.language]: taskName.trim() }, i18n.language)).key : otherTask;
      return papersApi.create({
        name: name.trim(), kind, input_language: input, rights_confirmed: false,
        output_language: kind === "translations" ? output : input,
        ...(chosen && { task: chosen }),
        ...sharingFields(sharing),
      }, questionsFile(questions), questions.media);
    },
    onSuccess: (paper) => {
      void queryClient.invalidateQueries({ queryKey: ["platform"] });
      navigate(`${paperPath(paper.id)}?saved=1`, { replace: true });
    },
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!problem && !missingName && !save.isPending) save.mutate();
  };
  const language = (label: string, field: string, value: string, change: (value: string) => void) => (
    <div>
      <label htmlFor={`${id}-${field}`} className={s.label}>{label}</label>
      <select id={`${id}-${field}`} className={s.input} value={value} onChange={(event) => change(event.target.value)}>
        {languages.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
      </select>
    </div>
  );

  return (
    <form onSubmit={submit} className="max-w-3xl space-y-8">
      {source && (
        <p className="rounded-xl bg-primary-50 px-4 py-3 text-sm leading-6 dark:bg-primary-950/40">
          <Trans i18nKey="papers.create.fromSite" components={{ link: <SmartLink to={source}>{null}</SmartLink> }} />
        </p>
      )}
      <fieldset disabled={save.isPending} className="min-w-0 space-y-8">
        <div className="space-y-3">
          <ChoiceCards name={`${id}-kind`} legend={t("papers.create.kind")} value={kind}
            choices={PAPER_KINDS.map((entry) => ({ id: entry.id, icon: entry.icon, label: t(`papers.kinds.${entry.id}`) }))}
            onChange={(next) => {
              setKind(next);
              // A file is read differently for each kind.
              setQuestions((current) => ({ ...noQuestions, text: current.text, withKey: current.withKey }));
            }} />
          {kind === "other" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label htmlFor={`${id}-task`} className={s.label}>{t("papers.create.task")}</label>
                <select id={`${id}-task`} className={s.input} value={otherTask} onChange={(event) => setOtherTask(event.target.value)}>
                  {tasks.map((item) => <option key={item} value={item}>{taskLabel(item, options.data?.tasks.find((option) => option.id === item)?.label)}</option>)}
                  <option value={NEW_TASK}>{t("papers.create.taskNew")}</option>
                </select>
              </div>
              {otherTask === NEW_TASK && (
                <div>
                  <label htmlFor={`${id}-task-name`} className={s.label}>{t("papers.create.taskName")}</label>
                  <input id={`${id}-task-name`} className={s.input} maxLength={100} value={taskName} onChange={(event) => setTaskName(event.target.value)} />
                </div>
              )}
            </div>
          )}
        </div>

        <section aria-labelledby={`${id}-questions`}>
          <h2 id={`${id}-questions`} className="mb-2 text-lg font-semibold">{t(`papers.create.headings.${kind}`)}</h2>
          {/* A new tab: what is typed here stays. */}
          <a href="/docs#create-a-benchmark" target="_blank" rel="noopener" className={`${s.quiet} mb-2 -ml-3`}><Bot size={17} aria-hidden="true" />{t("papers.create.withAi")}</a>
          <QuestionInputs kind={kind} task={task} value={questions} onChange={setQuestions} />
        </section>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor={`${id}-name`} className={s.label}>{t("papers.create.name")}</label>
            <input id={`${id}-name`} className={s.input} required maxLength={180} value={name} onChange={(event) => setName(event.target.value)} />
          </div>
          {language(t(kind === "translations" ? "papers.create.from" : "papers.create.language"), "from", input, setInput)}
          {kind === "translations" && language(t("papers.create.to"), "to", output, setOutput)}
        </div>

        <div className="space-y-3">
          <SharingFields kind={kind} value={sharing} onChange={setSharing} />
          <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">{t("papers.create.whoGets")}</p>
        </div>
      </fieldset>

      <div className="space-y-3">
        <FormFeedback error={refusal ?? save.error} />
        <SubmitButton pending={save.isPending}>{t(save.isPending ? "papers.create.saving" : "papers.create.save")}</SubmitButton>
      </div>
    </form>
  );
}

export default function CreatePaper() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  return (
    <PlatformPage>
      <Link to="/tests" className={`${s.quiet} -ml-3`}><ArrowLeft size={17} aria-hidden="true" />{t("papers.page.back")}</Link>
      <PageHeading title={t("papers.create.title")} description={isAuthenticated ? undefined : t("papers.create.signedOut")} />
      {isAuthenticated ? <PaperForm /> : <SignInNotice title={t("papers.create.signIn")} />}
    </PlatformPage>
  );
}
