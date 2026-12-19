import { BenchmarkDatasetDownload } from "./BenchmarkDatasetDownload";
import { caseKind, caseLabel, isSegmentation } from "./platformUtils";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import i18n from "i18next";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, LockKeyhole } from "lucide-react";
import { useAuth } from "../../auth/use-auth-hook";
import { arenaRequest } from "../../api/arenaRequest";
import type { Evaluation, EvaluationMethod } from "../../types/platform";
import { QueryState } from "./PlatformUI";
import { BilingualQuestion, TranslationStatus, VotedAnswers, type Translation, type VotedBattle } from "./BilingualCase";
import { QueryErrorBoundary } from "../QueryErrorBoundary";
import { platformStyles as s } from "./platformStyles";
import { evaluationLink } from "./platformUtils";
import { scriptLang } from "../../lib/script";

type Case = {
  id: string; input: unknown; topic?: string | null; source_title?: string | null;
  source_page_start?: number | null; source_page_end?: number | null;
  translation_reviewed?: boolean | null;
  // A human voting question in both languages, once it is translated.
  input_en?: string | null; input_bo?: string | null; translation?: Translation;
};
type Detail = Case & {
  // The answers people voted on, for the evaluation's owner and admins only.
  battles?: VotedBattle[]; battle_count?: number; translation_error?: string | null;
  reference?: string | null;
  answers: { model_id: string; output: string; finish_reason?: string | null }[];
  comparisons: { id: string; model_a: string; model_b: string; result: string;
    judgements: { judge_model_id: string; verdict: string; reason: string }[] }[];
};
type Evidence = {
  items: Case[]; total: number; case_count: number; topics: string[];
  full_access: boolean; sample_count: number; dataset_version?: number;
  untranslated_count?: number; translating?: boolean;
  run_id?: string; reference_mode?: string; references_available: boolean;
  methodology?: { status: string; completed_at?: string; model_ids: string[];
    judge_model_ids: string[]; prompt: string; judge_instructions: string;
    generation_settings: unknown; pairing_protocol: string; judging_protocol: string;
    rubric: string; total_pairs: number; completed_pairs: number } | null;
};
function useEvidence<T>(id: string, method: EvaluationMethod, runId: string | null | undefined, extra: Record<string,string>, enabled = true) {
  const auth = useAuth();
  const viewer = auth.isAuthenticated ? auth.currentUser?.id : "public";
  return useQuery({
    queryKey: ["platform", viewer, "evidence", id, method, runId ?? null, extra],
    queryFn: async ({signal}) => {
      if (auth.isAuthenticated && !(await auth.getToken())) throw new Error(i18n.t("platform.state.signInAgain"));
      const params = new URLSearchParams({method, ...(runId ? {run_id:runId} : {}), ...extra});
      return arenaRequest<T>(`/platform/evaluations/${encodeURIComponent(id)}/evidence?${params}`, {signal, cache:"no-store"}, {signedIn:auth.isAuthenticated});
    },
    enabled: enabled && !auth.isLoading && Boolean(viewer),
    gcTime: 0, staleTime: 0, retry: false,
    // Questions show up in their other language as they are translated.
    refetchInterval: query => (query.state.data as Evidence | undefined)?.translating ? 3000 : false,
  });
}
function exampleText(input: unknown): string {
  if (typeof input === "string") return input;
  if (input == null) return i18n.t("platform.evidence.noPreviewText");
  if (Array.isArray(input)) return input.map(exampleText).join("\n");
  if (typeof input !== "object") return String(input);
  const fields = Object.entries(input);
  const domain = fields.find(([key]) => key === "domain")?.[1];
  return fields.filter(([key, value]) =>
    key !== "subset" || typeof value !== "string" || typeof domain !== "string" ||
    value.replace(/_/g, " ").toLowerCase() !== domain.toLowerCase()
  ).map(([key, value]) => {
    if (key === "audio_len" && typeof value === "number") return i18n.t("platform.evidence.audioLength", { seconds: value });
    const label = key.replace(/_/g, " ").replace(/^./, c => c.toUpperCase());
    return `${label} · ${exampleText(value)}`;
  }).join("\n");
}

function AnswerComparison({ answers }: { answers: Detail["answers"] }) {
  const { t } = useTranslation();
  const [left, setLeft] = useState(0);
  const [right, setRight] = useState(1);
  return <details className="mt-4">
    <summary className="cursor-pointer font-medium">{answers.length === 1 ? t("platform.evidence.modelAnswer") : t("platform.evidence.compareAnswers", { count: answers.length })}</summary>
    <div className="mt-3 grid gap-3 md:grid-cols-2">
      {[left, right].map((index, side) => answers[index] && <section key={side} className="min-w-0 rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
        {answers.length > 2 ? <select className={s.input} aria-label={t("platform.evidence.modelNumber", { number: side + 1 })} value={index}
          onChange={event => (side ? setRight : setLeft)(Number(event.target.value))}>
          {answers.map((answer, i) => <option key={i} value={i} disabled={i === (side ? left : right)}>{answer.model_id}</option>)}
        </select> : <h4 className="break-all text-sm font-medium">{answers[index].model_id}</h4>}
        <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{answers[index].output || t("platform.shared.noVisibleAnswer")}</p>
      </section>)}
    </div>
  </details>;
}

function CaseCard({item, evaluation, method, runId}: {item:Case; evaluation:Evaluation; method:EvaluationMethod; runId?:string|null}) {
  const { t } = useTranslation();
  // Its owner and admins see the answers of human voting at once.
  const answersVisible = method === "human" && evaluation.can_manage;
  const [expanded,setExpanded] = useState(answersVisible);
  const detail = useEvidence<Detail>(evaluation.id,method,runId,{case_id:item.id},expanded);
  const text = exampleText(item.input);
  const long = text.length > 320 || text.split("\n").length > 6;
  const [showAll, setShowAll] = useState(false);
  return <article className={`${s.card} min-w-0 p-3 sm:p-4`}>
    {item.topic && <span className={s.pill}>{item.topic}</span>}
    {item.input_en && item.input_bo ? <BilingualQuestion uploaded={text} english={item.input_en} tibetan={item.input_bo} /> : <>
    <p className="whitespace-pre-wrap [overflow-wrap:anywhere] font-medium">
      {long && !showAll ? text.split("\n").slice(0,6).join("\n").slice(0,320) + "…" : text}
    </p>
    {long && <button type="button" className={`${s.textButton} !px-0`} aria-expanded={showAll} onClick={() => setShowAll(!showAll)}>
      {showAll ? t("platform.evidence.showLess") : t("platform.evidence.readFullInput")}
    </button>}
    <TranslationStatus translation={item.translation} error={detail.data?.translation_error} />
    </>}
    <div className="flex flex-wrap items-center justify-between gap-2">
      {(method === "ai" || answersVisible || item.source_title) && <button type="button" className={`${s.textButton} !px-0`} aria-expanded={expanded} onClick={()=>setExpanded(!expanded)}>
        {expanded
          ? t(answersVisible ? "platform.evidence.hideAnswers" : "platform.evidence.hideDetails")
          : t(method === "ai" ? "platform.evidence.answersAndJudging" : answersVisible ? "platform.evidence.answers" : "platform.evidence.viewSource")}
      </button>}
      <details className="mt-2 min-w-0 text-xs text-neutral-600 dark:text-neutral-300">
        <summary className="cursor-pointer">{t("platform.evidence.inputId")}</summary>
        <code className="break-all">{item.id}</code>
      </details>
    </div>
    {expanded && <div className="mt-4 border-t border-neutral-200 pt-4 dark:border-neutral-700">
      <QueryState loading={detail.isLoading} error={detail.error} onRetry={()=>void detail.refetch()}>
        {detail.data && <>
          {detail.data.reference && <section className="rounded-lg bg-neutral-100 p-4 dark:bg-neutral-800">
            <h3 className="font-semibold">{t("platform.evidence.referenceAnswer")}</h3>
            <p className="mt-2 whitespace-pre-wrap break-words text-sm leading-6">{detail.data.reference}</p>
            {detail.data.translation_reviewed===false && <p className="mt-2 text-xs text-neutral-500">{t("platform.evidence.aiAssisted")}</p>}
          </section>}
          {detail.data.source_title && <p className="mt-3 break-words text-xs text-neutral-500">{
            detail.data.source_page_start == null
              ? t("platform.evidence.source", { title: detail.data.source_title })
              : detail.data.source_page_end && detail.data.source_page_end !== detail.data.source_page_start
                ? t("platform.evidence.sourcePages", { title: detail.data.source_title, start: detail.data.source_page_start, end: detail.data.source_page_end })
                : t("platform.evidence.sourcePage", { title: detail.data.source_title, page: detail.data.source_page_start })
          }</p>}
          {detail.data.battles && <div className="mt-3"><VotedAnswers battles={detail.data.battles} count={detail.data.battle_count ?? 0} segmented={isSegmentation(evaluation.task)} /></div>}
          {detail.data.answers.length > 0 && <AnswerComparison answers={detail.data.answers} />}
          {detail.data.comparisons.length>0 && <details className="mt-4">
            <summary className="cursor-pointer font-medium">{t("platform.evidence.aiJudgments", { count: detail.data.comparisons.length })}</summary>
            <div className="mt-3 space-y-3">{detail.data.comparisons.map(c=><section key={c.id} className="rounded-lg border border-neutral-200 p-3 dark:border-neutral-700">
              <p className="break-words text-sm font-semibold">{t("platform.shared.vs", { a: c.model_a, b: c.model_b })}</p>
              <p className="mt-1 text-sm">{t("platform.shared.result", { outcome: c.result==="a" ? c.model_a : c.result==="b" ? c.model_b : c.result==="draw" ? t("platform.shared.tie") : c.result==="both_worst" ? t("platform.shared.bothPoor") : t("platform.shared.notRecorded") })}</p>
              {c.judgements.map((j,i)=><div key={i} className="mt-2 text-sm"><p className="break-all text-xs text-neutral-500">{j.judge_model_id}</p><p className="whitespace-pre-wrap break-words leading-6">{j.reason}</p></div>)}
            </section>)}</div>
          </details>}
        </>}
      </QueryState>
    </div>}
  </article>;
}
const batchSize = 3;

function ExampleReader({ evaluation, method, runId, initial }: {
  evaluation: Evaluation;
  method: EvaluationMethod;
  runId?: string | null;
  initial: Evidence;
}) {
  const { t } = useTranslation();
  const kind = caseKind(evaluation);
  const [index, setIndex] = useState(0);
  const [q, setQ] = useState("");
  const [topic, setTopic] = useState("");
  const offset = index - index % batchSize;
  const filtered = Boolean(q || topic);
  const useInitial = !filtered && offset === 0;
  const query = useEvidence<Evidence>(evaluation.id, method, runId,
    {limit: String(batchSize), offset: String(offset), q, topic}, !useInitial);
  const data = useInitial ? initial : query.data;
  const item = data?.items[index - offset];
  const total = data?.total ?? 0;
  return <>
    {initial.total > batchSize && <details className="text-sm">
      <summary className="cursor-pointer py-1 font-medium">{t("platform.evidence.search", { context: kind })}{filtered && ` · ${t("platform.evidence.filtered")}`}</summary>
      <form className="mt-2 flex flex-wrap gap-2" onSubmit={event => {
        event.preventDefault();
        const fields = new FormData(event.currentTarget);
        setQ(String(fields.get("q") ?? "").trim());
        setTopic(String(fields.get("topic") ?? ""));
        setIndex(0);
      }} onReset={() => { setQ(""); setTopic(""); setIndex(0); }}>
        <input name="q" type="search" maxLength={300} aria-label={t("platform.evidence.search", { context: kind })} className={`${s.input} flex-1 basis-48`} placeholder={t("platform.evidence.search", { context: kind })} />
        {initial.topics.length > 0 && <select name="topic" className={`${s.input} !w-auto max-w-full`} aria-label={t("platform.evidence.topic")}>
          <option value="">{t("platform.evidence.allTopics")}</option>{initial.topics.map(topic => <option key={topic}>{topic}</option>)}
        </select>}
        <button className={s.primaryButton}>{t("platform.shared.search")}</button>
        {filtered && <button type="reset" className={s.textButton}>{t("platform.shared.clear")}</button>}
      </form>
    </details>}
    <div className="flex items-center justify-between gap-1">
      <span role="status" className="text-sm font-medium">
        {item ? t("platform.evidence.position", { context: kind, index: index + 1, total }) : data ? t("platform.evidence.noMatches") : ""}
      </span>
      {initial.total > 1 && <div className="flex gap-1">
        <button type="button" className={`${s.secondaryButton} size-11 !p-0`} aria-label={t("platform.evidence.previous", { context: kind })} disabled={!index || query.isLoading} onClick={() => setIndex(index-1)}><ChevronLeft size={18}/></button>
        <button type="button" className={`${s.secondaryButton} size-11 !p-0`} aria-label={t("platform.evidence.next", { context: kind })} disabled={index+1 >= total} onClick={() => setIndex(index+1)}><ChevronRight size={18}/></button>
      </div>}
    </div>
    <QueryState loading={!useInitial && query.isLoading} error={useInitial ? null : query.error} onRetry={() => void query.refetch()}>
      {item && <CaseCard key={item.id} item={item} evaluation={evaluation} method={method} runId={data?.run_id ?? runId}/>}
      {total > 10 && <form className="flex flex-wrap items-center gap-2 text-sm" onSubmit={event => {
        event.preventDefault();
        const position = Number(new FormData(event.currentTarget).get("position"));
        setIndex(position - 1);
        event.currentTarget.reset();
      }}>
        <label>{t("platform.evidence.jumpTo", { context: kind })} <input name="position" className={`${s.input} !w-24`} type="number" required min={1} max={total}/></label>
        <button className={s.secondaryButton}>{t("platform.evidence.show", { context: kind })}</button>
      </form>}
    </QueryState>
  </>;
}

/** For the owner of a challenge with questions in one language only: an older
 *  one, or one whose translation failed. */
function TranslateQuestions({ evaluation, count }: { evaluation: Evaluation; count: number }) {
  const { t } = useTranslation();
  const client = useQueryClient();
  const translate = useMutation({
    mutationFn: () => arenaRequest<{ translating: number }>(
      `/platform/evaluations/${encodeURIComponent(evaluation.id)}/translate-questions`, { method: "POST" }),
    onSuccess: () => client.invalidateQueries({
      predicate: ({ queryKey }) => queryKey[0] === "platform" && queryKey[2] === "evidence" && queryKey[3] === evaluation.id }),
  });
  return <div className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm dark:border-amber-800 dark:bg-amber-950/40">
    <p>{t("platform.evidence.untranslated", { count })}</p>
    <button type="button" className={`${s.secondaryButton} mt-2`} disabled={translate.isPending} onClick={() => translate.mutate()}>
      {translate.isPending ? t("platform.evidence.starting") : t("platform.evidence.translate", { count })}
    </button>
    {translate.isError && <p role="alert" className="mt-2 text-red-700 dark:text-red-300">{translate.error.message}</p>}
  </div>;
}

export default function EvaluationEvidence({evaluation,method,runId,tab}: {evaluation:Evaluation;method:EvaluationMethod;runId?:string|null;tab:"questions"|"methodology"}) {
  const { t, i18n: { language } } = useTranslation();
  const auth=useAuth();
  const label=caseLabel(evaluation);
  const kind=caseKind(evaluation);
  const query=useEvidence<Evidence>(evaluation.id,method,runId,{limit:String(batchSize),offset:"0"});
  const data=query.data;
  const download = method === "script" && evaluation.benchmark_id && evaluation.participant_access === "public"
    ? <BenchmarkDatasetDownload evaluation={evaluation} /> : null;
  if (tab === "questions" && data && !data.case_count) {
    return <section className="space-y-3">
      <h2 className="text-xl font-semibold">{label}</h2>
      <p className={s.muted}>{t("platform.evidence.noneToPreview", { context: kind })}</p>
      {download}
    </section>;
  }
  return <QueryState loading={query.isLoading || auth.isLoading} error={query.error} onRetry={()=>void query.refetch()}>
    <QueryErrorBoundary resetKey={tab}>{data && (tab==="questions" ? <section className="space-y-4">
      <h2 className="sr-only">{label} ({data.case_count})</h2>
      {evaluation.can_manage && evaluation.status === "published" && Boolean(data.untranslated_count) &&
        <TranslateQuestions evaluation={evaluation} count={data.untranslated_count!} />}
      {data.items.length > 0 ? <ExampleReader key={`${evaluation.id}:${method}:${data.run_id}:${auth.currentUser?.id}`}
        evaluation={evaluation} method={method} runId={data.run_id ?? runId} initial={data} />
        : <p className={s.muted}>{t("platform.evidence.noPublicPreview")}</p>}
      {!data.full_access && data.case_count > data.sample_count && <div className="text-sm">
        {data.sample_count > 0 && <p>{t("platform.evidence.publicSamples", { count: data.sample_count, total: data.case_count })}</p>}
        {!auth.isAuthenticated && evaluation.status === "published" && evaluation.participant_access === "public"
          ? <button type="button" className={`${s.primaryButton} mt-2`} onClick={()=>auth.login()}><LockKeyhole size={16}/>{t("platform.evidence.signInToViewAll", { context: kind, total: data.case_count })}</button>
          : <p>{t("platform.evidence.fullAccessRestricted")}</p>}
      </div>}
      {download}
      {evaluation.status === "published" && <Link className={s.textButton} to={evaluationLink("/studio",evaluation.id,{action:"contribute"})}>{t("platform.evidence.suggestCorrection")}</Link>}
    </section> : <section className={`${s.card} space-y-4 p-5`}>
      <h2 className="text-xl font-semibold">{t("platform.evidence.methodology")}</h2>
      <p lang={scriptLang(evaluation.description)} className="text-sm">{evaluation.description}</p>
      <dl className="grid gap-4 text-sm sm:grid-cols-2">
        <div><dt className={s.muted}>{t("platform.shared.datasetVersion")}</dt><dd>{data.dataset_version ?? t("platform.shared.notRecorded")}</dd></div>
        <div><dt className={s.muted}>{label}</dt><dd>{data.case_count}</dd></div>
        {data.methodology && <>
          <div><dt className={s.muted}>{t("platform.evidence.completed")}</dt><dd>{data.methodology.completed_at ? new Date(data.methodology.completed_at.endsWith("Z") ? data.methodology.completed_at : data.methodology.completed_at+"Z").toLocaleString(language) : t("platform.shared.notRecorded")}</dd></div>
          <div><dt className={s.muted}>{t("platform.evidence.comparisons")}</dt><dd>{data.methodology.completed_pairs}/{data.methodology.total_pairs}</dd></div>
          <div><dt className={s.muted}>{t("platform.evidence.referenceMode")}</dt><dd>{data.reference_mode==="reference" ? t("platform.evidence.withReferences") : t("platform.evidence.blindJudging")}</dd></div>
          <div><dt className={s.muted}>{t("platform.shared.aiJudges")}</dt><dd className="break-all">{data.methodology.judge_model_ids.join(", ")}</dd></div>
          <div className="sm:col-span-2"><dt className={s.muted}>{t("platform.evidence.candidateModels")}</dt><dd className="break-words">{data.methodology.model_ids.join(", ")}</dd></div>
          <div><dt className={s.muted}>{t("platform.evidence.pairingProtocol")}</dt><dd className="break-all">{data.methodology.pairing_protocol}</dd></div>
          <div><dt className={s.muted}>{t("platform.evidence.judgingProtocol")}</dt><dd className="break-all">{data.methodology.judging_protocol}</dd></div>
        </>}
      </dl>
      {data.methodology && [[t("platform.evidence.candidatePrompt"),data.methodology.prompt],[t("platform.evidence.judgingCriteria"),data.methodology.rubric],[t("platform.evidence.judgeInstructions"),data.methodology.judge_instructions],[t("platform.evidence.generationSettings"),JSON.stringify(data.methodology.generation_settings,null,2)]].map(([name,value])=><details key={name} className="border-t border-neutral-200 pt-3 dark:border-neutral-700"><summary className="cursor-pointer font-medium">{name}</summary><p className="mt-3 whitespace-pre-wrap break-words text-sm leading-6">{value}</p></details>)}
      {!data.methodology && <p className={s.muted}>{method === "script"
        ? t("platform.evidence.scriptMethod")
        : method === "human" ? t("platform.evidence.humanMethod") : t("platform.evidence.aiUnavailable")}</p>}
      <details className="text-sm">
        <summary className="cursor-pointer font-medium">{t("platform.evidence.integrity")}</summary>
        {t("platform.evidence.integrityText")}
      </details>
    </section>)}</QueryErrorBoundary>
  </QueryState>;
}
