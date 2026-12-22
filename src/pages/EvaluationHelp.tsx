import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Check, ChevronRight, ClipboardCopy, LogIn } from "lucide-react";
import { useAuth } from "../auth/use-auth-hook";
import { communityApi, type HelpAnswers, type HelpRequestItem } from "../api/community";
import { usePlatformOptions } from "../hooks/usePlatform";
import { PlatformPage, PageHeading, QueryState } from "../components/platform/PlatformUI";
import { Field, FormFeedback, SubmitButton } from "../components/studio/FormUI";
import { formStyles, formatDate, money } from "../components/studio/formUtils";
import { languageChoices, platformLanguageName, taskChoices, taskLabel } from "../components/platform/platformUtils";
import { taskGuide } from "../components/studio/taskGuide";
import { proposePlan, studioLink, type Plan } from "../components/help/planRules";
import { sendError } from "../components/formErrors";

const STORAGE_KEY = "buddhistai.help-answers.v1";

const EMPTY: HelpAnswers = {
  goal: "",
  task: "",
  input_language: "",
  output_language: "",
  material_kind: "own",
  material: "",
  has_answers: "no",
  graders: "unsure",
  requirements: "",
};

interface Saved {
  answers: HelpAnswers;
  limit: string;
  planShown: boolean;
}

function load(): Saved | null {
  try {
    const value = JSON.parse(window.sessionStorage.getItem(STORAGE_KEY) ?? "null");
    return value && typeof value === "object" && value.answers ? value : null;
  } catch {
    return null;
  }
}

function save(value: Saved | null) {
  try {
    if (value) window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(value));
    else window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    // Without storage the answers are lost at sign-in; the form still works.
  }
}

/** Work that no task of the list names; the team reads the person's own words. */
const OTHER_TASK = "other";

/** The rows of "Who can read your material" for an approach. */
const READ_ROWS: Record<Plan["approach"], string[]> = {
  human_own: ["humanOwn"],
  human_open: ["humanOpen"],
  ai_reference: ["aiTeam", "aiOpen"],
  script: ["script"],
  none: [],
};

function Choice<T extends string>({ name, legend, value, options, onChange }: {
  name: string;
  legend: string;
  value: T;
  options: { id: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className={formStyles.label}>{legend}</legend>
      <div className="grid gap-2 sm:grid-cols-3">
        {options.map((option) => (
          <label key={option.id} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-neutral-300 px-3 py-2 text-sm has-[:checked]:border-primary-600 has-[:checked]:bg-primary-50 dark:border-neutral-600 dark:has-[:checked]:border-primary-400 dark:has-[:checked]:bg-primary-900/30">
            <input type="radio" name={name} value={option.id} checked={value === option.id}
              onChange={() => onChange(option.id)} className="size-4 accent-primary-600" />
            {option.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Details that not everyone needs, folded until the person opens them. */
function Fold({ title, children, className = "" }: { title: string; children: ReactNode; className?: string }) {
  return (
    <details className={`group rounded-xl border border-neutral-200 bg-neutral-50 text-sm leading-6 dark:border-neutral-700 dark:bg-neutral-900 ${className}`}>
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 font-semibold [&::-webkit-details-marker]:hidden">
        <ChevronRight className="size-4 shrink-0 transition-transform group-open:rotate-90" aria-hidden="true" />
        {title}
      </summary>
      <div className="space-y-2 px-4 pb-4 text-neutral-700 dark:text-neutral-300">{children}</div>
    </details>
  );
}

function PlanSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-t border-neutral-200 pt-4 first:border-t-0 first:pt-0 dark:border-neutral-700">
      <h3 className="font-semibold">{title}</h3>
      <div className="mt-1 space-y-2 text-sm leading-6 text-neutral-700 dark:text-neutral-300">{children}</div>
    </section>
  );
}

function MyRequests() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const requests = useQuery({ queryKey: ["platform", "my-help-requests"], queryFn: communityApi.myHelpRequests, retry: 1 });
  const withdraw = useMutation({
    mutationFn: communityApi.withdrawHelpRequest,
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ["platform", "my-help-requests"] }),
  });
  const items = requests.data?.items ?? [];
  return (
    <section aria-labelledby="my-requests" className="mt-10">
      <h2 id="my-requests" className="text-lg font-semibold">{t("site.help.mine.title")}</h2>
      <QueryState loading={requests.isLoading} error={requests.error} onRetry={() => void requests.refetch()}>
        {items.length === 0 ? (
          <p className="mt-2 text-sm text-neutral-600 dark:text-neutral-400">{t("site.help.mine.none")}</p>
        ) : (
          <ul className="mt-3 divide-y divide-neutral-200 dark:divide-neutral-700">
            {items.map((item: HelpRequestItem) => (
              <li key={item.reference} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                  <p className="text-sm font-medium">{item.reference} · {formatDate(item.created_at)} · {t(`site.help.status.${item.status}`)}</p>
                  {item.goal && <p className="mt-1 line-clamp-3 whitespace-pre-line break-words text-sm text-neutral-700 dark:text-neutral-300">{item.goal}</p>}
                  {item.team_note && <p className="mt-1 whitespace-pre-line break-words text-sm text-neutral-700 dark:text-neutral-300"><strong>{t("site.help.mine.note")}</strong> {item.team_note}</p>}
                  {item.evaluation_id && (
                    <Link to={`/evaluations?evaluation=${encodeURIComponent(item.evaluation_id)}`} className="text-sm font-medium text-primary-700 underline dark:text-primary-300">
                      {t("site.help.mine.evaluation")}
                    </Link>
                  )}
                </div>
                {item.status !== "closed" && (
                  <button type="button" className={formStyles.secondary} disabled={withdraw.isPending}
                    onClick={() => withdraw.mutate(item.reference)}>
                    {t("site.help.mine.withdraw")}
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </QueryState>
      <FormFeedback error={withdraw.error} />
    </section>
  );
}

/** Get help with an evaluation: a few questions, then a proposed plan that
 *  follows fixed rules. Nothing runs before the person starts it. */
export default function EvaluationHelp() {
  const { t, i18n } = useTranslation();
  const { isAuthenticated, currentUser, login } = useAuth();
  const options = usePlatformOptions();
  const saved = useMemo(load, []);
  const [answers, setAnswers] = useState<HelpAnswers>(saved?.answers ?? EMPTY);
  const [limit, setLimit] = useState(saved?.limit ?? "");
  const [planShown, setPlanShown] = useState(saved?.planShown ?? false);
  const [copied, setCopied] = useState(false);
  const queryClient = useQueryClient();
  const send = useMutation({
    mutationFn: communityApi.requestHelp,
    onSuccess: () => {
      save(null);
      void queryClient.invalidateQueries({ queryKey: ["platform", "my-help-requests"] });
    },
  });
  // Keep the answers while the person signs in and comes back.
  useEffect(() => { if (!send.isSuccess) save({ answers, limit, planShown }); }, [answers, limit, planShown, send.isSuccess]);

  const set = <K extends keyof HelpAnswers>(key: K, value: HelpAnswers[K]) => {
    setAnswers((current) => ({ ...current, [key]: value }));
    setPlanShown(false);
  };
  const tasks = taskChoices(options.data?.tasks);
  const task = answers.task;
  const guide = taskGuide(task);
  const languages = languageChoices(options.data?.languages, [answers.input_language ?? "", answers.output_language ?? ""]);
  const current: HelpAnswers = {
    ...answers,
    task,
    output_language: guide.outputLanguage ? answers.output_language : "",
    limit_usd: limit !== "" && Number.isFinite(Number(limit)) ? Number(limit) : undefined,
  };
  const plan = proposePlan(current);
  const studio = studioLink({ ...current, task: task === OTHER_TASK ? "" : task }, plan);
  const taskName = task === OTHER_TASK ? t("site.help.otherTask") : taskLabel(task);

  const planText = () => {
    const lines = [
      t("site.help.copy.heading"),
      `${t("site.help.goal")}: ${current.goal}`,
      `${t("site.help.task")}: ${taskName}`,
      current.input_language ? `${t("site.help.inputLanguage")}: ${platformLanguageName(current.input_language)}` : "",
      current.output_language ? `${t("site.help.outputLanguage")}: ${platformLanguageName(current.output_language)}` : "",
      `${t("site.help.material")}: ${t(`site.help.materialKind.${current.material_kind}`)}`,
      current.material ? `${t("site.help.describe")}: ${current.material}` : "",
      `${t("site.help.answers")}: ${t(`site.help.hasAnswers.${current.has_answers}`)}`,
      `${t("site.help.graders")}: ${t(`site.help.gradersChoice.${current.graders}`)}`,
      current.limit_usd !== undefined ? `${t("site.help.limit")}: ${current.limit_usd}` : "",
      current.requirements ? `${t("site.help.requirements")}: ${current.requirements}` : "",
      "",
      `${t("site.help.plan.approach")}: ${t(`site.help.approach.${plan.approach}`)}`,
      t(plan.reasonKey),
      ...plan.notes.map((note) => t(note)),
      `${t("site.help.plan.firstStep")}: ${t(plan.firstStepKey)}`,
      `${t("site.help.plan.nextSteps")}: ${t("site.help.plan.steps")}`,
      t("site.help.plan.cost"),
      current.limit_usd !== undefined ? t("site.help.plan.limit", { amount: money(current.limit_usd) }) : "",
      t("site.help.plan.decisions"),
    ];
    return lines.filter((line, index) => line !== "" || lines[index - 1] !== "").join("\n");
  };
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(planText());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 3000);
    } catch {
      setCopied(false);
    }
  };
  const showPlan = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPlanShown(true);
    window.setTimeout(() => document.getElementById("proposed-plan")?.focus(), 0);
  };
  const ask = () => {
    if (!isAuthenticated) { login(false); return; }
    send.mutate({
      ...current,
      input_language: current.input_language || undefined,
      output_language: current.output_language || undefined,
      material: current.material || undefined,
      requirements: current.requirements || undefined,
      plan: planText(),
      ui_language: i18n.resolvedLanguage ?? i18n.language,
    });
  };

  return (
    <PlatformPage>
      <div className="mx-auto max-w-3xl">
        <PageHeading title={t("site.tabs.help")} description={t("site.help.intro")} />
        <Fold title={t("site.help.pays.title")} className="mb-6">
          <p>{t("site.help.pays.text")}</p>
          <p className="text-neutral-600 dark:text-neutral-400">{t("site.help.pays.words")}</p>
        </Fold>

        {send.isSuccess ? (
          <section role="status" className={`${formStyles.card} space-y-3`}>
            <h2 className="text-xl font-semibold">{t("site.help.sent.title", { reference: send.data.reference })}</h2>
            <p className="text-sm leading-6">{t("site.help.sent.next")}</p>
            <ol className="list-decimal space-y-1 pl-5 text-sm leading-6">
              <li>{t("site.help.sent.step1")}</li>
              <li>{t("site.help.sent.step2", { email: send.data.email || currentUser?.email || "" })}</li>
              <li>{t("site.help.sent.step3")}</li>
              <li>{t("site.help.sent.step4")}</li>
              <li>{t("site.help.sent.step5")}</li>
            </ol>
            <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">{t("site.help.sent.wait")}</p>
            <button type="button" className={formStyles.secondary} onClick={() => { send.reset(); setAnswers(EMPTY); setLimit(""); setPlanShown(false); }}>
              {t("site.help.sent.another")}
            </button>
          </section>
        ) : (
          <>
            <form onSubmit={showPlan} className={`${formStyles.card} space-y-5`}>
              <Field label={t("site.help.goal")} htmlFor="help-goal">
                <textarea id="help-goal" required maxLength={2000} rows={4} className={formStyles.input}
                  value={answers.goal} onChange={(event) => set("goal", event.target.value)} />
              </Field>
              <Field label={t("site.help.task")} htmlFor="help-task">
                <select id="help-task" required className={formStyles.input} value={task} onChange={(event) => set("task", event.target.value)}>
                  <option value="" disabled>{t("site.help.chooseTask")}</option>
                  {tasks.filter((option) => option.id !== OTHER_TASK).map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
                  <option value={OTHER_TASK}>{t("site.help.otherTask")}</option>
                </select>
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field label={t("site.help.inputLanguage")} htmlFor="help-input">
                  <select id="help-input" className={formStyles.input} value={answers.input_language ?? ""}
                    onChange={(event) => set("input_language", event.target.value)}>
                    <option value="">{t("site.help.chooseLanguage")}</option>
                    {languages.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
                  </select>
                </Field>
                {guide.outputLanguage && (
                  <Field label={t("site.help.outputLanguage")} htmlFor="help-output">
                    <select id="help-output" className={formStyles.input} value={answers.output_language ?? ""}
                      onChange={(event) => set("output_language", event.target.value)}>
                      <option value="">{t("site.help.chooseLanguage")}</option>
                      {languages.map(({ code, label }) => <option key={code} value={code}>{label}</option>)}
                    </select>
                  </Field>
                )}
              </div>
              <Choice name="material_kind" legend={t("site.help.material")} value={answers.material_kind}
                onChange={(value) => set("material_kind", value)}
                options={(["own", "benchmark", "none"] as const).map((id) => ({ id, label: t(`site.help.materialKind.${id}`) }))} />
              <Field label={t("site.help.describe")} htmlFor="help-material" hint={t("site.help.describeHint")}>
                <textarea id="help-material" maxLength={3000} rows={3} className={formStyles.input}
                  value={answers.material ?? ""} onChange={(event) => set("material", event.target.value)} />
              </Field>
              <Choice name="has_answers" legend={t("site.help.answers")} value={answers.has_answers}
                onChange={(value) => set("has_answers", value)}
                options={(["yes", "some", "no"] as const).map((id) => ({ id, label: t(`site.help.hasAnswers.${id}`) }))} />
              <Choice name="graders" legend={t("site.help.graders")} value={answers.graders}
                onChange={(value) => set("graders", value)}
                options={(["own", "need_help", "unsure"] as const).map((id) => ({ id, label: t(`site.help.gradersChoice.${id}`) }))} />
              <Field label={t("site.help.limit")} htmlFor="help-limit">
                <input id="help-limit" type="number" min="0" max="1000000" step="0.01" inputMode="decimal"
                  className={`${formStyles.input} sm:w-48`} value={limit}
                  onChange={(event) => { setLimit(event.target.value); setPlanShown(false); }} />
              </Field>
              <Field label={t("site.help.requirements")} htmlFor="help-requirements">
                <textarea id="help-requirements" maxLength={3000} rows={3} className={formStyles.input}
                  value={answers.requirements ?? ""} onChange={(event) => set("requirements", event.target.value)} />
              </Field>
              <p className="text-sm leading-6 text-neutral-600 dark:text-neutral-400">{t("site.help.privacy")}</p>
              <SubmitButton pending={false}>{t("site.help.seePlan")}</SubmitButton>
            </form>

            {planShown && (
              <section id="proposed-plan" tabIndex={-1} aria-labelledby="plan-title" className={`${formStyles.card} mt-6 space-y-4 outline-none`}>
                <h2 id="plan-title" className="text-xl font-semibold">{t("site.help.plan.title")}</h2>
                <PlanSection title={`${t("site.help.plan.approach")}: ${t(`site.help.approach.${plan.approach}`)}`}>
                  <p>{t(plan.reasonKey)}</p>
                  {plan.notes.map((note) => <p key={note}>{t(note)}</p>)}
                </PlanSection>
                {READ_ROWS[plan.approach].length > 0 && (
                  <Fold title={t("site.help.read.title")}>
                    <dl className="space-y-2">
                      {READ_ROWS[plan.approach].map((row) => (
                        <div key={row} className="rounded-lg bg-neutral-50 p-3 dark:bg-neutral-800/60">
                          <dt className="font-medium">{t(`site.help.read.${row}.label`)}</dt>
                          <dd>{t(`site.help.read.${row}.questions`)}</dd>
                          <dd className="text-neutral-600 dark:text-neutral-400">{t(`site.help.read.${row}.answers`)}</dd>
                        </div>
                      ))}
                    </dl>
                    <p>{t("site.help.read.always")}</p>
                  </Fold>
                )}
                <PlanSection title={t("site.help.plan.firstStep")}>
                  <p>{t(plan.firstStepKey)}</p>
                </PlanSection>
                {plan.canContinue && (
                  <PlanSection title={t("site.help.plan.nextSteps")}>
                    <p>{t("site.help.plan.steps")}</p>
                  </PlanSection>
                )}
                <PlanSection title={t("site.help.plan.costTitle")}>
                  <p>{t("site.help.plan.cost")}</p>
                  {current.limit_usd !== undefined && <p>{t("site.help.plan.limit", { amount: money(current.limit_usd) })}</p>}
                  <p>{t("site.help.plan.assistant")}</p>
                </PlanSection>
                <PlanSection title={t("site.help.plan.yours")}>
                  <p>{t("site.help.plan.decisions")}</p>
                </PlanSection>
                <div className="space-y-3 border-t border-neutral-200 pt-4 dark:border-neutral-700">
                  <p className="text-sm text-neutral-600 dark:text-neutral-400">{t("site.help.actions.account")}</p>
                  <div className="flex flex-wrap gap-2">
                    {plan.canContinue && <Link to={studio} className={formStyles.primary}>{t("site.help.actions.studio")}</Link>}
                    <button type="button" className={formStyles.secondary} onClick={() => void copy()}>
                      {copied ? <Check className="size-4" aria-hidden /> : <ClipboardCopy className="size-4" aria-hidden />}
                      {copied ? t("site.common.copied") : t("site.help.actions.copy")}
                    </button>
                    <button type="button" className={formStyles.secondary} disabled={send.isPending} onClick={ask}>
                      {!isAuthenticated && <LogIn className="size-4" aria-hidden />}
                      {send.isPending ? t("site.common.sending") : t(isAuthenticated ? "site.help.actions.ask" : "site.help.actions.askSignIn")}
                    </button>
                    <button type="button" className={formStyles.quiet}
                      onClick={() => { setPlanShown(false); document.getElementById("help-goal")?.focus(); }}>
                      {t("site.help.actions.change")}
                    </button>
                  </div>
                  {plan.canContinue && <p className="text-xs leading-5 text-neutral-500 dark:text-neutral-400">{t("site.help.actions.studioNote")}</p>}
                  <span role="status" className="sr-only">{copied ? t("site.common.copied") : ""}</span>
                  <FormFeedback error={send.error && sendError(send.error, t, "site.help.notSent", "site.help.tooMany")} />
                </div>
              </section>
            )}
          </>
        )}
        {isAuthenticated && <MyRequests />}
      </div>
    </PlatformPage>
  );
}
