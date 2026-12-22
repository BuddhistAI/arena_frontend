// Start a test at /evaluations/new (design: docs/designs/2026-12-22-papers-and-tests.md, 3 and 4):
// one page that takes a paper and never asks for questions. Nothing is
// spent by saving: the test's page opens and shows what comes next.
import { useId, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Bot, ChevronDown, FileText, Globe2, KeyRound, LockKeyhole, Plus, Users, X } from "lucide-react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { contributionsApi } from "../api/contributions";
import { useAuth } from "../auth/use-auth-hook";
import ModelCombobox from "../components/ModelCombobox";
import { CheckCard, ChoiceCards, type Choice } from "../components/papers/ChoiceCards";
import { canTest, kindIcon, paperLanguages } from "../components/papers/kinds";
import {
  FIRST_AIS, MAX_ANSWERS, OWN_LIMIT_USD, SITE_LIMIT_USD, defaultCriteria, defaultPrompt, testCost,
} from "../components/papers/testDefaults";
import { WithModelLogo } from "../components/platform/ModelName";
import { EmptyState, PageHeading, PlatformPage, QueryState } from "../components/platform/PlatformUI";
import { FormFeedback, SignInNotice, SubmitButton } from "../components/studio/FormUI";
import { formStyles as s, money } from "../components/studio/formUtils";
import { InfoTip } from "../components/ui/InfoTip";
import { usePaper, usePapers } from "../hooks/usePapers";
import type { EvaluationDraft, EvaluationMethod, ParticipantAccess } from "../types/contributions";
import type { Paper } from "../types/papers";
import { supportsAiVoting } from "../utils/openRouterModels";

/** A program or GEMBA grades alone; people and an AI judge can grade together. */
type Alone = "program" | "gemba" | null;

function TestForm({ paper }: { paper: Paper }) {
  const { t } = useTranslation();
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const id = useId();
  const { grading } = paper;
  const [people, setPeople] = useState(grading.human);
  const [ai, setAi] = useState(false);
  const [alone, setAlone] = useState<Alone>(grading.human ? null : "program");
  const [picked, setPicked] = useState<string[] | null>(null);
  const [pickedJudge, setPickedJudge] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const [criteria, setCriteria] = useState(() => defaultCriteria(paper));
  const [prompt, setPrompt] = useState(() => defaultPrompt(paper));
  const [name, setName] = useState(paper.name);
  const [access, setAccess] = useState<ParticipantAccess>("team");
  const [showKey, setShowKey] = useState(false);
  const [tried, setTried] = useState(false);
  const withAis = !alone;

  const catalogue = useQuery({
    queryKey: ["platform", "availableModels", currentUser?.id],
    queryFn: contributionsApi.availableModels, enabled: withAis, staleTime: 5 * 60_000, retry: 1,
  });
  // The same request for people and for an AI judge, so the AIs do not
  // change when a person turns the judge on.
  const suggestions = useQuery({
    queryKey: ["platform", "testSuggestions", currentUser?.id, paper.id],
    queryFn: () => contributionsApi.modelSuggestions({
      task: paper.task, input_language: paper.input_language, output_language: paper.output_language,
      methods: ["ai"], needs_tools: false, source_details: null,
    }, FIRST_AIS),
    enabled: withAis, staleTime: 5 * 60_000, retry: 1,
  });
  const keys = useQuery({
    queryKey: ["platform", "ownKeys", currentUser?.id], queryFn: contributionsApi.ownKeys, enabled: withAis, staleTime: 60_000, retry: false,
  });
  const ownAccount = Boolean(keys.data?.key || keys.data?.providers?.some((provider) => provider.key));

  const models = catalogue.data?.models ?? [];
  const usable = models.filter(supportsAiVoting);
  const chosen = picked ?? suggestions.data?.contestants.map((model) => model.model_id) ?? [];
  const judges = suggestions.data?.judges.map((model) => model.model_id) ?? [];
  const judge = pickedJudge && !chosen.includes(pickedJudge) ? pickedJudge
    : judges.find((model) => !chosen.includes(model)) ?? null;
  const nameOf = (model: string) => models.find((item) => item.id === model)?.name
    ?? [...suggestions.data?.contestants ?? [], ...suggestions.data?.judges ?? []].find((item) => item.model_id === model)?.name ?? model;

  const cost = testCost({ models, chosen, judge: ai ? judge : null, questions: paper.question_count, instructions: prompt, criteria });
  const limit = ownAccount ? OWN_LIMIT_USD : SITE_LIMIT_USD;
  const priced = catalogue.isSuccess;
  // What can never run is refused here, with the way out in the sentence.
  const blocked = !withAis ? null
    : cost.answers > MAX_ANSWERS ? t("papers.start.tooMany", { count: cost.answers })
    : ai && priced && cost.unpriced.length ? t("papers.start.noPrice", { model: nameOf(cost.unpriced[0]) })
    : ai && priced && cost.answersUsd > limit ? t("papers.start.tooCostly", { cost: money(cost.answersUsd), limit: money(limit) })
    : null;
  const missing = !withAis ? null
    : !people && !ai ? t("papers.start.needWho")
    : chosen.length < 2 ? t("papers.start.needAis")
    : ai && !judge ? t("papers.start.needJudge")
    : ai && !criteria.trim() ? t("papers.start.needCriteria")
    : !prompt.trim() ? t("papers.start.needPrompt")
    : null;

  const save = useMutation({
    mutationFn: () => {
      const methods: EvaluationMethod[] = alone ? ["script"] : [...(people ? ["human" as const] : []), ...(ai ? ["ai" as const] : [])];
      const draft: EvaluationDraft = {
        paper_id: paper.id, name: name.trim(), description: "", task: paper.task,
        input_language: paper.input_language, output_language: paper.output_language,
        tags: [], methods, participant_access: access, result_visibility: "public",
        prompt: alone ? null : prompt.trim(), model_ids: alone ? [] : chosen,
        judge_model_ids: ai && judge && !alone ? [judge] : [], rubric: ai && !alone ? criteria.trim() : null,
        reference_mode: ai && !alone && showKey ? "reference" : "blind",
        ...(alone === "gemba" && { scorer: { name: "gemba_da", params: {} } }),
      };
      return contributionsApi.createEvaluation(draft);
    },
    onSuccess: (test) => {
      void queryClient.invalidateQueries({ queryKey: ["platform"] });
      navigate(`/studio?${new URLSearchParams({ evaluation: test.id, created: "1" })}`);
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (!missing && !blocked && !save.isPending) save.mutate();
  };

  const single: Choice<"program" | "gemba">[] = [
    ...(grading.program ? [{ id: "program" as const, label: t("papers.start.program"), text: t("papers.start.programText"), icon: KeyRound }] : []),
    ...(grading.gemba ? [{ id: "gemba" as const, label: t("papers.start.gemba"), text: t("papers.start.gembaText"), icon: KeyRound }] : []),
  ];
  const everyone = access === "public";
  const publicLine = everyone
    ? t(alone ? "papers.start.publicSend" : people && ai ? "papers.start.publicBoth" : "papers.start.publicEveryone")
    : t(alone ? "papers.start.publicProgram" : "papers.start.public");
  // Correcting a text and cutting it into parts can be graded by a program once the paper has its key.
  const keyWouldHelp = paper.can_manage && !paper.has_key && ["text_correction", "segmentation"].includes(paper.task);

  return (
    <form onSubmit={submit} className="space-y-8">
      <fieldset disabled={save.isPending} className="min-w-0 space-y-8">
        {withAis && (
          <section aria-labelledby={`${id}-ais`}>
            <div className="mb-2 flex flex-wrap items-center">
              <h2 id={`${id}-ais`} className="text-lg font-semibold">{t("papers.start.ais")}</h2>
              <InfoTip about={t("papers.start.ais")}>{t("papers.start.aisInfo")}</InfoTip>
            </div>
            {suggestions.isPending && !picked && <p role="status" className="text-sm">{t("papers.start.suggesting")}</p>}
            {(suggestions.isError || (suggestions.isSuccess && !chosen.length)) && <p className="mb-2 text-sm">{t("papers.start.suggestFailed")}</p>}
            {chosen.length > 0 && (
              <ul className="grid gap-2 sm:grid-cols-2">
                {chosen.map((model) => (
                  <li key={model} className="flex items-center justify-between gap-2 rounded-xl border border-neutral-200 bg-white pl-3 text-sm font-medium dark:border-neutral-700 dark:bg-neutral-900">
                    <WithModelLogo name={nameOf(model)} modelId={model} method="ai"><span className="[overflow-wrap:anywhere]">{nameOf(model)}</span></WithModelLogo>
                    <button type="button" aria-label={t("studioSetup.models.remove", { model: nameOf(model) })} onClick={() => setPicked(chosen.filter((item) => item !== model))}
                      className="inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-neutral-500 hover:bg-neutral-100 dark:text-neutral-400 dark:hover:bg-neutral-800"><X size={18} aria-hidden="true" /></button>
                  </li>
                ))}
              </ul>
            )}
            <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-2">
              {!adding && chosen.length < 20 && <button type="button" className={s.secondary} onClick={() => setAdding(true)}><Plus size={17} aria-hidden="true" />{t("papers.start.add")}</button>}
              <Link to="/studio?action=create&source=skill" className={s.quiet}>{t("papers.start.skill")}</Link>
            </div>
            {adding && (
              <div className="mt-2">
                <label htmlFor={`${id}-add`} className={s.label}>{t("papers.start.add")}</label>
                <ModelCombobox id={`${id}-add`} value="" models={(catalogue.data ? usable : []).filter((model) => !chosen.includes(model.id))}
                  onChange={(model) => { if (model) setPicked([...chosen, model].slice(0, 20)); setAdding(false); }} />
                {catalogue.isError && <p role="alert" className={s.hint}>{t("studioSetup.models.loadFailed")}</p>}
              </div>
            )}
          </section>
        )}

        <fieldset>
          <legend className="mb-2 text-lg font-semibold">{t("papers.start.who")}</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {grading.human && <CheckCard type="checkbox" name="people" checked={people && !alone}
              choice={{ id: "people", label: t("papers.start.people"), text: t("papers.start.peopleText"), icon: Users }}
              onChange={(on) => { setPeople(on); if (alone) setAi(false); setAlone(null); }} />}
            {grading.ai && <CheckCard type="checkbox" name="ai" checked={ai && !alone}
              choice={{ id: "ai", label: t("papers.start.ai"), text: t("papers.start.aiText"), icon: Bot }}
              onChange={(on) => { setAi(on); if (alone) setPeople(false); setAlone(null); }} />}
            {grading.human
              ? single.map((choice) => <CheckCard key={choice.id} type="checkbox" name={choice.id} choice={choice} checked={alone === choice.id} onChange={(on) => setAlone(on ? choice.id : null)} />)
              : single.map((choice) => (
                <p key={choice.id} className="flex items-start gap-3 text-sm leading-6 sm:col-span-2">
                  <KeyRound size={20} aria-hidden="true" className="mt-0.5 shrink-0 text-primary-700 dark:text-primary-300" />
                  <span><b className="font-semibold">{choice.label}.</b> {choice.text}</span>
                </p>
              ))}
          </div>
          {people && ai && !alone && <p className="mt-2 text-sm font-medium">{t("papers.start.both")}</p>}
          {alone === "gemba" && <p className="mt-2 text-sm leading-6">{t("papers.start.gembaCost")}</p>}
          {keyWouldHelp && <p className={s.hint}>{t("papers.start.keyHint")}</p>}
        </fieldset>

        {ai && !alone && (
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor={`${id}-judge`} className={s.label}>{t("papers.start.judge")}</label>
              <ModelCombobox id={`${id}-judge`} value={judge ?? ""} placeholder={judge ? nameOf(judge) : undefined}
                models={usable.filter((model) => !chosen.includes(model.id))} onChange={(model) => setPickedJudge(model || null)} />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor={`${id}-criteria`} className={s.label}>{t("papers.start.criteria")}</label>
              <textarea id={`${id}-criteria`} rows={3} maxLength={8000} className={s.input} value={criteria} onChange={(event) => setCriteria(event.target.value)} />
            </div>
          </div>
        )}

        <div>
          <ChoiceCards name={`${id}-access`} legend={t(alone ? "papers.start.send" : "papers.start.part")} value={access} onChange={setAccess} columns="grid-cols-2"
            choices={[{ id: "team", label: t("papers.start.invited"), icon: LockKeyhole }, { id: "public", label: t("papers.start.everyone"), icon: Globe2 }]} />
          {everyone && (
            <p className={`mt-2 text-sm leading-6 ${paper.access === "private" ? "rounded-lg bg-saffron-50 px-3 py-2 text-saffron-900 dark:bg-saffron-900/30 dark:text-saffron-100" : ""}`}>
              {paper.access === "private" && <b>{t("papers.start.privatePaper")} </b>}{t(alone ? "papers.start.everyoneSend" : "papers.start.everyoneText")}
            </p>
          )}
        </div>

        {withAis && chosen.length > 1 && priced && (
          <section aria-labelledby={`${id}-cost`} className="rounded-xl bg-neutral-100 px-4 py-3 text-sm leading-6 dark:bg-neutral-800">
            <h2 id={`${id}-cost`} className="font-semibold">{t("papers.start.cost")}</h2>
            <p>{cost.unpriced.length ? t(ai ? "papers.start.noPrice" : "papers.start.costUnknown", { model: nameOf(cost.unpriced[0]) })
              : t(ai ? "papers.start.costAi" : "papers.start.costPeople", { answers: money(cost.answersUsd), judge: money(cost.judgeUsd) })} {!cost.unpriced.length && t("papers.start.costBasis")}</p>
            <p>{t(ownAccount ? "papers.start.youPay" : "papers.start.sitePays")}</p>
          </section>
        )}

        <details className="group">
          <summary className="inline-flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold">
            {t("papers.start.more")}<ChevronDown size={17} aria-hidden="true" className="group-open:rotate-180" />
          </summary>
          <div className="mt-2 space-y-4">
            <div>
              <label htmlFor={`${id}-name`} className={s.label}>{t("papers.start.name")}</label>
              <input id={`${id}-name`} className={s.input} required maxLength={180} value={name} onChange={(event) => setName(event.target.value)} />
            </div>
            {withAis && (
              <div>
                <label htmlFor={`${id}-prompt`} className={s.label}>{t("papers.start.prompt")}</label>
                <textarea id={`${id}-prompt`} rows={3} maxLength={16000} className={s.input} value={prompt} onChange={(event) => setPrompt(event.target.value)} />
              </div>
            )}
            {ai && !alone && grading.key_for_judge && (
              <div>
                <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-medium">
                  <input type="checkbox" checked={showKey} onChange={(event) => setShowKey(event.target.checked)} className="size-5 shrink-0 accent-primary-600" />
                  {t("papers.start.keyForJudge")}
                </label>
                <p className="text-sm leading-6">{t("papers.start.keyForJudgeText")}</p>
              </div>
            )}
            {ai && !alone && <p className="text-sm leading-6">{t("papers.start.noSkills")}</p>}
          </div>
        </details>
      </fieldset>

      <div className="space-y-3">
        <p className="text-sm font-medium leading-6">{publicLine}</p>
        <FormFeedback error={blocked ?? (tried ? missing : null) ?? save.error} />
        <SubmitButton pending={save.isPending} disabled={Boolean(blocked)}>{t(save.isPending ? "papers.start.saving" : "papers.start.save")}</SubmitButton>
      </div>
    </form>
  );
}

function ChoosePaper() {
  const { t } = useTranslation();
  const id = useId();
  const [params, setParams] = useSearchParams();
  const requested = params.get("paper");
  const papers = usePapers();
  const listed = papers.data?.find((paper) => paper.id === requested);
  // A paper someone sent a link to need not be in this person's list.
  const linked = usePaper(requested && papers.isSuccess && !listed ? requested : null);
  const paper: Paper | undefined = listed ?? linked.data;
  const usable = (papers.data ?? []).filter(canTest);
  const groups = [
    { label: t("papers.start.yours"), items: usable.filter((item) => item.owned) },
    { label: t("papers.start.ready"), items: usable.filter((item) => !item.owned) },
  ].filter((group) => group.items.length);
  const Icon = paper ? kindIcon(paper.kind) : FileText;
  const refused = paper && !canTest(paper);

  return (
    <QueryState loading={papers.isPending || (Boolean(requested) && linked.isLoading)} error={papers.error} onRetry={() => void papers.refetch()}>
      <div className="max-w-3xl space-y-8">
        {!usable.length && !paper ? (
          <EmptyState icon={<FileText size={23} aria-hidden="true" />} title={t("papers.start.none")}
            action={<Link to="/tests/new" className={s.primary}><Plus size={17} aria-hidden="true" />{t("papers.start.create")}</Link>} />
        ) : (
          <section>
            <label htmlFor={`${id}-paper`} className="mb-2 block text-lg font-semibold">{t("papers.start.paper")}</label>
            <select id={`${id}-paper`} className={s.input} value={paper?.id ?? ""}
              onChange={(event) => setParams(event.target.value ? { paper: event.target.value } : {}, { replace: true })}>
              <option value="">{t("papers.start.choose")}</option>
              {paper && !usable.includes(paper) && <option value={paper.id}>{paper.name}</option>}
              {groups.map((group) => (
                <optgroup key={group.label} label={group.label}>
                  {group.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                </optgroup>
              ))}
            </select>
            {paper && (
              <p className="mt-2 flex flex-wrap items-center gap-x-3 text-sm leading-6 text-neutral-700 dark:text-neutral-300">
                <span className="inline-flex items-center gap-1.5"><Icon size={16} aria-hidden="true" />{t(`papers.short.${paper.kind}`)}</span>
                <span>{paperLanguages(paper)}</span>
                <span>{t("papers.questions", { count: paper.question_count })}</span>
              </p>
            )}
            {requested && linked.isError && <p role="alert" className="mt-2 text-sm font-medium">{t("papers.start.unavailable")}</p>}
            {refused && <p role="alert" className="mt-2 text-sm font-medium">{t("papers.onlyMaker")}</p>}
            <Link to="/tests/new" className={`${s.quiet} -ml-3 mt-1`}><Plus size={17} aria-hidden="true" />{t("papers.start.create")}</Link>
          </section>
        )}
        {paper && !refused && <TestForm key={paper.id} paper={paper} />}
      </div>
    </QueryState>
  );
}

export default function StartTest() {
  const { t } = useTranslation();
  const { isAuthenticated } = useAuth();
  return (
    <PlatformPage>
      <PageHeading title={t("papers.start.title")} description={isAuthenticated ? undefined : t("papers.start.signedOut")} />
      {isAuthenticated ? <ChoosePaper /> : <SignInNotice title={t("papers.start.signIn")} />}
    </PlatformPage>
  );
}
